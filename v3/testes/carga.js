'use strict';
/*
 * Harness de carga da V2-02 — jogadores simultâneos na mesma sala.
 *
 * Como rodar (em v2/):  node testes/carga.js <N>
 *   DURACAO_MS=30000 node testes/carga.js 20
 * Sobe o servidor como processo filho com LIMITE_JOGADORES=N (o limite
 * publicado continua 6; a env só vale para este processo de teste),
 * conecta N clientes WebSocket simulados na mesma sala, larga e troca
 * posições a ~12 Hz (mesma frequência e payload parecido com o do jogo)
 * por DURACAO_MS. Imprime JSON com as métricas.
 *
 * Critério de "funcionar", definido ANTES de rodar a busca binária
 * (registrado também em doc/v2/V2-02-teste-performance-jogadores.md):
 *   - todos os N entram na sala e recebem a largada (grid = max(6, N));
 *   - zero quedas/desconexões durante a rodada;
 *   - >= 99% das posições entregues (cada posição deve chegar aos
 *     outros N-1 jogadores);
 *   - latência de entrega p95 <= 250 ms. Justificativa: a posição é
 *     enviada a cada ~83 ms (12 Hz); 250 ms são 3 ticks, teto generoso
 *     para rede local simulada — acima disso a interpolação do cliente
 *     já mostraria os rivais atrasados de forma perceptível mesmo sem
 *     contar a rede real dos celulares.
 * Código de saída 0 = passou no critério; 1 = falhou.
 */

const cp = require('child_process');
const http = require('http');
const net = require('net');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const N = parseInt(process.argv[2], 10) || 6;
const DURACAO_MS = parseInt(process.env.DURACAO_MS, 10) || 30000;
const TICK_MS = Math.round(1000 / 12); // ~83ms for 12 Hz

function espera(ms) { return new Promise(r => setTimeout(r, ms)); }

function criarCliente(porta, castIdx, onMsg) {
  return new Promise((resolve, reject) => {
    const socket = net.connect(porta, '127.0.0.1');
    const mensagens = [];
    const esperas = [];
    let buf = Buffer.alloc(0), pronto = false;

    const ws = {
      socket,
      mensagens,
      castIdx,
      disconnected: false,
      enviar(obj) {
        if (ws.disconnected) return;
        const p = Buffer.from(JSON.stringify(obj));
        const m = crypto.randomBytes(4);
        const h = p.length < 126 ? Buffer.from([0x81, 0x80 | p.length]) : (() => {
          const x = Buffer.alloc(4);
          x[0] = 0x81; x[1] = 0xfe;
          x.writeUInt16BE(p.length, 2);
          return x;
        })();
        const b = Buffer.alloc(p.length);
        for (let i = 0; i < p.length; i++) b[i] = p[i] ^ m[i % 4];
        try {
          socket.write(Buffer.concat([h, m, b]));
        } catch (_) {
          ws.disconnected = true;
        }
      },
      proximo(t, timeout = 5000) {
        const achado = mensagens.findIndex(x => x.t === t);
        if (achado >= 0) return Promise.resolve(mensagens.splice(achado, 1)[0]);
        return new Promise((res, rej) => {
          const timer = setTimeout(() => {
            const i = esperas.indexOf(item);
            if (i >= 0) esperas.splice(i, 1);
            rej(new Error(`timeout esperando ${t}`));
          }, timeout);
          const item = { t, resolve: res, timer };
          esperas.push(item);
        });
      },
      fecha() { ws.disconnected = true; socket.destroy(); }
    };

    function processar() {
      while (buf.length >= 2) {
        let n = buf[1] & 127, p = 2;
        if (n === 126) {
          if (buf.length < 4) return;
          n = buf.readUInt16BE(2); p = 4;
        } else if (n === 127) {
          if (buf.length < 10) return;
          n = Number(buf.readBigUInt64BE(2)); p = 10;
        }
        if (buf.length < p + n) return;
        const op = buf[0] & 15;
        const corpo = buf.subarray(p, p + n);
        buf = buf.subarray(p + n);
        if (op === 1) {
          try {
            const obj = JSON.parse(corpo.toString());
            if (onMsg) onMsg(ws, obj);
            if (obj.t !== 'states' && obj.t !== 'lobby') {
              const i = esperas.findIndex(x => x.t === obj.t);
              if (i >= 0) {
                const e = esperas.splice(i, 1)[0];
                clearTimeout(e.timer);
                e.resolve(obj);
              } else {
                mensagens.push(obj);
              }
            }
          } catch (_) {}
        } else if (op === 8) {
          ws.disconnected = true;
          socket.destroy();
        }
      }
    }

    socket.on('data', d => {
      buf = Buffer.concat([buf, d]);
      if (!pronto && buf.includes(Buffer.from('\r\n\r\n'))) {
        const i = buf.indexOf(Buffer.from('\r\n\r\n')) + 4;
        buf = buf.subarray(i);
        pronto = true;
      }
      processar();
    });
    socket.on('error', () => { ws.disconnected = true; });
    socket.on('close', () => { ws.disconnected = true; });

    const chave = crypto.randomBytes(16).toString('base64');
    socket.write(`GET /ws HTTP/1.1\r\nHost: localhost\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${chave}\r\nSec-WebSocket-Version: 13\r\n\r\n`);
    socket.once('data', () => resolve(ws));
  });
}

function percentil(arr, p) {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const idx = Math.floor((p / 100) * sorted.length);
  return sorted[Math.min(idx, sorted.length - 1)];
}

function median(arr) {
  return percentil(arr, 50);
}

function getProcStats(pid) {
  try {
    const status = fs.readFileSync(`/proc/${pid}/status`, 'utf8');
    const match = status.match(/VmRSS:\s+(\d+)\s+kB/);
    const rssKb = match ? parseInt(match[1], 10) : 0;
    const stat = fs.readFileSync(`/proc/${pid}/stat`, 'utf8');
    const parts = stat.split(' ');
    const utime = parseInt(parts[13], 10) || 0;
    const stime = parseInt(parts[14], 10) || 0;
    return { rssKb, cpuTicks: utime + stime };
  } catch (_) {
    return { rssKb: 0, cpuTicks: 0 };
  }
}

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faria-carga-'));
  fs.writeFileSync(path.join(tmp, 'index.html'), '<!doctype html><title>carga</title>');

  const child = cp.spawn('node', [path.join(__dirname, '../server.js')], {
    env: {
      ...process.env,
      PORT: '0',
      LIMITE_JOGADORES: String(N)
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let porta = null;
  let serverOutput = '';
  child.stdout.on('data', d => {
    serverOutput += d.toString();
    const match = serverOutput.match(/ouvindo em 0\.0\.0\.0:(\d+)/);
    if (match) porta = parseInt(match[1], 10);
  });

  // Wait for server to start
  for (let i = 0; i < 40 && !porta; i++) await espera(50);
  if (!porta) {
    console.error('Falha ao iniciar servidor filho:', serverOutput);
    child.kill();
    fs.rmSync(tmp, { recursive: true, force: true });
    process.exit(1);
  }

  let entradasOk = 0;
  let largadasRecebidas = 0;
  let quedas = 0;
  let entregasEsperadas = 0;
  let estadosEnviados = 0;
  let tamanhoGrid = 0;
  let entregasRecebidas = 0;
  const latencias = [];

  const latenciasLock = [];
  function onMsg(ws, obj) {
    if (obj.t === 'states' && Array.isArray(obj.list)) {
      const agora = Date.now();
      for (const s of obj.list) {
        entregasRecebidas++;
        if (typeof s.ts === 'number') {
          const lat = agora - s.ts;
          if (lat >= 0 && lat < 60000) latenciasLock.push(lat);
        }
      }
    }
  }

  const clientes = [];
  let code = null;

  try {
    // 1. Conectar clientes
    for (let i = 0; i < N; i++) {
      const cli = await criarCliente(porta, i, onMsg);
      clientes.push(cli);
      if (i === 0) {
        cli.enviar({ t: 'create', castIdx: 0 });
        const w = await cli.proximo('welcome', 3000);
        code = w.code;
      } else {
        cli.enviar({ t: 'join', code, castIdx: i });
        await cli.proximo('welcome', 3000);
      }
      entradasOk++;
    }

    // Aguardar lobby atualizar
    await espera(100);

    // 2. Anfitrião larga
    clientes[0].enviar({ t: 'start' });

    // Todos aguardam start
    await Promise.all(clientes.map(async (cli) => {
      const st = await cli.proximo('start', 3000);
      tamanhoGrid = st.grid.length;
      largadasRecebidas++;
    }));

    // 3. Envio de estados a 12 Hz por DURACAO_MS

    const statsAntes = getProcStats(child.pid);
    const startTime = Date.now();

    const intervals = clientes.map((cli, idx) => {
      let seq = 0;
      return setInterval(() => {
        if (cli.disconnected) return;
        seq++;
        estadosEnviados++;
        const estado = {
          d: Math.round(seq * 8.33) / 100,
          x: Math.round((idx - N / 2) * 500) / 1000,
          v: 12.5, jy: 0, lean: 0.1, b: 0,
          ts: Date.now(),
          seq
        };
        // Como no jogo: anfitrião manda 'states' (lista), convidados 'state'.
        if (idx === 0) cli.enviar({ t: 'states', list: [estado] });
        else cli.enviar({ t: 'state', s: estado });
      }, TICK_MS);
    });

    await espera(DURACAO_MS);
    for (const iv of intervals) clearInterval(iv);
    await espera(500); // drenagem: posições em voo chegam antes da contagem

    entregasEsperadas = estadosEnviados * (N - 1);
    const statsDepois = getProcStats(child.pid);
    const cpuDelta = statsDepois.cpuTicks - statsAntes.cpuTicks;

    // Verificar quedas
    quedas = clientes.filter(c => c.disconnected).length;

    const latMediana = median(latenciasLock);
    const latP95 = percentil(latenciasLock, 95);
    const taxaEntrega = entregasEsperadas > 0 ? (entregasRecebidas / entregasEsperadas) * 100 : 0;

    const todosEntraramELargaram = (entradasOk === N && largadasRecebidas === N && tamanhoGrid === Math.max(6, N));
    const zeroQuedas = (quedas === 0);
    const entregaOk = (taxaEntrega >= 99);
    const p95Ok = (latP95 <= 250);

    const sucesso = todosEntraramELargaram && zeroQuedas && entregaOk && p95Ok;

    const resultado = {
      entradas: entradasOk,
      totalClientes: N,
      largadaRecebida: largadasRecebidas,
      quedas,
      entregasEsperadas,
      entregasRecebidas,
      taxaEntregaPct: Number(taxaEntrega.toFixed(2)),
      latenciaMedianaMs: Number(latMediana.toFixed(1)),
      latenciaP95Ms: Number(latP95.toFixed(1)),
      estadosEnviados,
      tamanhoGrid,
      cpuTicksDelta: cpuDelta,
      cpuSegundosAprox: Number((cpuDelta / 100).toFixed(2)), // USER_HZ=100 típico no Linux
      cpuPctUmNucleo: Number(((cpuDelta / 100) / (DURACAO_MS / 1000) * 100).toFixed(1)),
      memoriaRssKb: statsDepois.rssKb,
      duracaoMs: DURACAO_MS,
      sucesso
    };

    console.log(JSON.stringify(resultado, null, 2));

    for (const c of clientes) c.fecha();
    child.kill();
    fs.rmSync(tmp, { recursive: true, force: true });

    process.exit(sucesso ? 0 : 1);
  } catch (err) {
    console.error('Erro no harness de carga:', err);
    for (const c of clientes) if (c && c.fecha) c.fecha();
    child.kill();
    fs.rmSync(tmp, { recursive: true, force: true });
    console.log(JSON.stringify({ erro: err.message, sucesso: false }, null, 2));
    process.exit(1);
  }
})();
