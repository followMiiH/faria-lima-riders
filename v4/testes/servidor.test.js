'use strict';

const assert = require('assert');
const http = require('http');
const net = require('net');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createServer } = require('../server');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faria-jogo-'));
fs.writeFileSync(path.join(tmp, 'index.html'), '<!doctype html><title>teste</title>');

function espera(ms) { return new Promise(r => setTimeout(r, ms)); }
function cliente(porta) {
  const socket = net.connect(porta, '127.0.0.1'); const mensagens = []; const esperas = [];
  let buf = Buffer.alloc(0), pronto;
  const ws = { socket, mensagens, enviar(obj) { const p = Buffer.from(JSON.stringify(obj)); const m = crypto.randomBytes(4); const h = p.length < 126 ? Buffer.from([0x81, 0x80 | p.length]) : (() => { const x = Buffer.alloc(4); x[0] = 0x81; x[1] = 0xfe; x.writeUInt16BE(p.length, 2); return x; })(); const b = Buffer.alloc(p.length); for (let i = 0; i < p.length; i++) b[i] = p[i] ^ m[i % 4]; socket.write(Buffer.concat([h, m, b])); }, proximo(t, timeout = 1200) { const achado = mensagens.findIndex(x => x.t === t); if (achado >= 0) return Promise.resolve(mensagens.splice(achado, 1)[0]); return new Promise((resolve, reject) => { const timer = setTimeout(() => { const i = esperas.indexOf(item); if (i >= 0) esperas.splice(i, 1); reject(new Error(`timeout esperando ${t}`)); }, timeout); const item = { t, resolve, timer }; esperas.push(item); }); }, fecha() { socket.destroy(); } };
  function processar() { while (buf.length >= 2) { let n = buf[1] & 127, p = 2; if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); p = 4; } if (buf.length < p + n) return; const op = buf[0] & 15; const corpo = buf.subarray(p, p + n); buf = buf.subarray(p + n); if (op === 1) { const obj = JSON.parse(corpo.toString()); const i = esperas.findIndex(x => x.t === obj.t); if (i >= 0) { const e = esperas.splice(i, 1)[0]; clearTimeout(e.timer); e.resolve(obj); } else mensagens.push(obj); } } }
  socket.on('data', d => { buf = Buffer.concat([buf, d]); if (!pronto && buf.includes(Buffer.from('\r\n\r\n'))) { const i = buf.indexOf(Buffer.from('\r\n\r\n')) + 4; buf = buf.subarray(i); pronto = true; } processar(); });
  const chave = crypto.randomBytes(16).toString('base64'); socket.write(`GET /ws HTTP/1.1\r\nHost: localhost\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${chave}\r\nSec-WebSocket-Version: 13\r\n\r\n`); return new Promise(resolve => socket.once('data', () => resolve(ws)));
}
async function httpGet(porta, rota) { return new Promise((resolve, reject) => { http.get({ port: porta, path: rota }, r => { let b = ''; r.on('data', x => b += x); r.on('end', () => resolve({ status: r.statusCode, body: b })); }).on('error', reject); }); }

(async () => {
  const servidor = createServer({ porta: 0, rootDir: tmp, graceMs: 80 }); await new Promise(r => servidor.start(r)); const porta = servidor.address().port;
  try {
    let r = await httpGet(porta, '/'); assert.equal(r.status, 200); assert.match(r.body, /teste/); r = await httpGet(porta, '/healthz'); assert.equal(r.body, 'ok'); r = await httpGet(porta, '/../server.js'); assert.notEqual(r.status, 200); console.log('a. HTTP estático, healthz e traversal: OK');
    const a = await cliente(porta); a.enviar({ t: 'create', castIdx: 1 }); const wa = await a.proximo('welcome'); assert.equal(wa.code.length, 6); assert.equal(wa.isHost, true); console.log('b. criação e welcome: OK');
    const b = await cliente(porta); b.enviar({ t: 'join', code: wa.code, castIdx: 1 }); const wb = await b.proximo('welcome'); await a.proximo('lobby'); assert.equal(wb.players.length, 2); console.log('c. segundo jogador e lobby: OK');
    const ruim = await cliente(porta); ruim.enviar({ t: 'join', code: 'AAAAAA', castIdx: 2 }); assert.equal((await ruim.proximo('reject')).msg, 'Sala inexistente.'); console.log('d. rejeição de código inexistente: OK');
    b.enviar({ t: 'cast', castIdx: 1 }); assert.equal((await b.proximo('notice')).t, 'notice'); b.enviar({ t: 'cast', castIdx: 2 }); await a.proximo('lobby'); console.log('e. cast duplicado e troca livre: OK');
    b.enviar({ t: 'start' }); assert.equal((await b.proximo('notice')).t, 'notice'); a.enviar({ t: 'start' }); const conf = await a.proximo('confirmStart'); assert.deepEqual([conf.humanos, conf.roomSize, conf.bots], [2, 6, 4]); a.enviar({ t: 'start', fill: 'bots' }); const sa = await a.proximo('start'); const sb = await b.proximo('start'); assert.deepEqual(sa.grid, sb.grid); assert.equal(sa.grid.length, 6); assert.equal(new Set(sa.grid.map(x => x.castIdx)).size, 6); console.log('f. start, grid idêntico e bloqueio do convidado: OK');
    b.enviar({ t: 'state', s: { id: 'falso', x: 3, y: 4 } }); const st = await a.proximo('states'); assert.equal(st.list[0].id, wb.myId); a.enviar({ t: 'states', list: [{ id: 'ia-2', x: 1 }] }); assert.equal((await b.proximo('states')).list[0].id, 'ia-2'); console.log('g. retransmissão de state/states: OK');
    a.enviar({ t: 'can', can: 4, winner: wb.myId, charge: 0.8, impulse: 2 }); const canB = await b.proximo('can'); assert.equal(canB.can, 4); assert.equal(canB.charge, 0.8, 'carga calculada pelo anfitrião é repassada'); a.enviar({ t: 'can', can: 4, winner: wb.myId, charge: 0.8 }); await espera(50); assert.equal(b.mensagens.filter(x => x.t === 'can' && x.winner === wb.myId).length, 0, 'mesmo corredor não coleta duas vezes'); a.enviar({ t: 'can', can: 4, winner: 'ai-3', charge: 0.15 }); assert.equal((await b.proximo('can')).winner, 'ai-3', 'outro corredor coleta a mesma lata'); b.enviar({ t: 'can', can: 8, winner: 'x' }); await espera(50); assert.equal(a.mensagens.some(x => x.t === 'can' && x.can === 8), false, 'só o anfitrião decide'); console.log('h. can por corredor, idempotente e somente anfitrião: OK');
    a.enviar({ t: 'rocket', item: 0, winner: wb.myId }); const rkB = await b.proximo('rocket'); assert.equal(rkB.item, 0); assert.equal(rkB.winner, wb.myId, 'especial repassado à sala'); a.enviar({ t: 'rocket', item: 0, winner: 'ai-3' }); await espera(50); assert.equal(b.mensagens.filter(x => x.t === 'rocket').length, 0, 'consumido: ninguém mais coleta o mesmo especial'); b.enviar({ t: 'rocket', item: 1, winner: 'x' }); await espera(50); assert.equal(a.mensagens.some(x => x.t === 'rocket' && x.item === 1), false, 'só o anfitrião decide o especial'); b.enviar({ t: 'rocketreq' }); const rrq = await a.proximo('rocketreq'); assert.equal(rrq.from, wb.myId, 'pedido de uso chega ao anfitrião com remetente'); a.enviar({ t: 'rocketuse', who: wb.myId }); assert.equal((await b.proximo('rocketuse')).who, wb.myId, 'ativação confirmada repassada'); a.enviar({ t: 'rocketuse', who: wb.myId }); await espera(50); assert.equal(b.mensagens.filter(x => x.t === 'rocketuse').length, 0, 'ativação duplicada ignorada'); b.enviar({ t: 'rocketuse', who: 'x' }); await espera(50); assert.equal(a.mensagens.some(x => x.t === 'rocketuse'), false, 'só o anfitrião confirma o uso'); console.log('h2. especial consumido, pedido e uso confirmado: OK');
    // entrar durante a corrida é rejeitado
    const tarde = await cliente(porta); tarde.enviar({ t: 'join', code: wa.code, castIdx: 5 }); assert.equal((await tarde.proximo('reject')).t, 'reject'); tarde.fecha();
    // raceEnd de um só não libera: revanche só quando todos terminam
    a.enviar({ t: 'raceEnd' }); await espera(30); a.enviar({ t: 'start' }); await espera(50); assert.equal(a.mensagens.some(x => x.t === 'start'), false);
    b.enviar({ t: 'raceEnd' }); await espera(30); a.enviar({ t: 'start' }); assert.equal((await a.proximo('confirmStart')).bots, 4); a.enviar({ t: 'start', fill: 'bots' }); assert.equal((await a.proximo('start')).t, 'start'); await b.proximo('start');
    const tokenB = wb.token; b.fecha(); const queda = await a.proximo('lobby'); assert.equal(queda.players.find(p => p.id === wb.myId).connected, false); const rec = await cliente(porta); rec.enviar({ t: 'rejoin', code: wa.code, token: tokenB }); const wr = await rec.proximo('welcome'); assert.equal(wr.myId, wb.myId); await rec.proximo('start'); console.log('i/j. raceEnd, revanche e reconexão dentro da graça: OK');
    // posição sustentada a ~12 Hz não é cortada pelo limite de taxa
    for (let i = 0; i < 30; i++) rec.enviar({ t: 'state', s: { d: i, x: 0 } });
    await espera(150); assert.ok(a.mensagens.filter(x => x.t === 'states').length >= 25, 'states sustentados');
    a.mensagens.length = 0;
    // queda definitiva do convidado: left após a graça, sala segue
    rec.fecha(); assert.equal((await a.proximo('left', 2000)).id, wb.myId);
    a.enviar({ t: 'raceEnd' }); await espera(30);
    console.log('k. desconexão sem travar a sala: OK');
    // sala cheia: 7º humano rejeitado; saída de convidado não apaga o anfitrião
    const h = await cliente(porta); h.enviar({ t: 'create', castIdx: 0 }); const wh = await h.proximo('welcome');
    const convidados = [];
    for (let i = 1; i < 6; i++) { const c = await cliente(porta); c.enviar({ t: 'join', code: wh.code, castIdx: i }); await c.proximo('welcome'); convidados.push(c); }
    const setimo = await cliente(porta); setimo.enviar({ t: 'join', code: wh.code, castIdx: 9 }); assert.equal((await setimo.proximo('reject')).t, 'reject'); setimo.fecha();
    convidados[0].enviar({ t: 'bye' }); await espera(60);
    h.enviar({ t: 'start' }); assert.equal((await h.proximo('confirmStart')).humanos, 5); h.enviar({ t: 'start', fill: 'bots' }); const sh = await h.proximo('start'); assert.equal(sh.grid.filter(g => g.kind === 'human').length, 5); assert.equal(sh.grid.length, 6);
    console.log('l. sala cheia e saída de convidado: OK');
    // queda definitiva do anfitrião promove o próximo, que consegue largar
    convidados.slice(1).forEach(c => c.enviar({ t: 'raceEnd' })); h.enviar({ t: 'raceEnd' }); await espera(40);
    h.fecha(); const promovido = await convidados[1].proximo('hostChanged', 2000); assert.ok(promovido.hostId);
    convidados[1].enviar({ t: 'start' }); assert.equal((await convidados[1].proximo('confirmStart')).humanos, 4); convidados[1].enviar({ t: 'start', fill: 'bots' }); assert.equal((await convidados[1].proximo('start')).t, 'start');
    console.log('m. promoção de anfitrião: OK');
    convidados.forEach(c => c.fecha()); a.fecha(); await espera(130);
    // V2-03: anfitrião escolhe o tamanho da sala; bots ou ajustar
    async function salaCom(n, cast0 = 0) {
      const host = await cliente(porta); host.enviar({ t: 'create', castIdx: cast0 });
      const wh = await host.proximo('welcome'); assert.equal(wh.roomSize, 6);
      const guests = [];
      for (let i = 1; i < n; i++) { const c = await cliente(porta); c.enviar({ t: 'join', code: wh.code, castIdx: cast0 + i }); await c.proximo('welcome'); guests.push(c); }
      await espera(30); host.mensagens.length = 0; guests.forEach(c => c.mensagens.length = 0);
      return { host, wh, guests, todos: [host, ...guests] };
    }
    async function fimCorrida(todos) { todos.forEach(c => c.enviar({ t: 'raceEnd' })); await espera(40); todos.forEach(c => c.mensagens.length = 0); }

    { // n. seletor só do anfitrião, refletido em tempo real; teto do tamanho
      const { host, wh, guests } = await salaCom(2);
      guests[0].enviar({ t: 'roomSize', size: 4 });
      assert.match((await guests[0].proximo('notice')).msg, /anfitrião/);
      host.enviar({ t: 'roomSize', size: 4 });
      assert.equal((await guests[0].proximo('lobby')).roomSize, 4);
      assert.equal((await host.proximo('lobby')).roomSize, 4);
      host.enviar({ t: 'roomSize', size: 7 }); assert.equal((await host.proximo('notice')).t, 'notice');
      host.enviar({ t: 'roomSize', size: 1 }); assert.equal((await host.proximo('notice')).t, 'notice');
      // enche até 4 e o 5º humano é recusado com sala cheia
      const extras = [];
      for (let i = 2; i < 4; i++) { const c = await cliente(porta); c.enviar({ t: 'join', code: wh.code, castIdx: i }); await c.proximo('welcome'); extras.push(c); }
      const quinto = await cliente(porta); quinto.enviar({ t: 'join', code: wh.code, castIdx: 9 });
      assert.match((await quinto.proximo('reject')).msg, /cheia \(4\/4\)/); quinto.fecha();
      // não reduz abaixo dos presentes
      host.enviar({ t: 'roomSize', size: 3 });
      assert.match((await host.proximo('notice')).msg, /menor/);
      // cheia no tamanho escolhido: larga direto, sem pergunta
      host.enviar({ t: 'start' }); const st = await host.proximo('start');
      assert.equal(st.grid.length, 4); assert.equal(st.grid.every(g => g.kind === 'human'), true);
      console.log('n. seletor do anfitrião, reflexo, teto e largada direta: OK');
      [host, ...guests, ...extras].forEach(c => c.fecha()); await espera(130);
    }
    { // o. 3 humanos em sala de 6: pergunta e bots completam o grid
      const { host, guests, todos } = await salaCom(3);
      guests[0].enviar({ t: 'start', fill: 'bots' });
      assert.match((await guests[0].proximo('notice')).msg, /anfitrião/);
      host.enviar({ t: 'start' }); const conf = await host.proximo('confirmStart');
      assert.deepEqual([conf.humanos, conf.roomSize, conf.bots], [3, 6, 3]);
      host.enviar({ t: 'start', fill: 'talvez' }); // fill inválido não larga, pergunta de novo
      assert.equal((await host.proximo('confirmStart')).bots, 3);
      host.enviar({ t: 'start', fill: 'bots' }); const st = await host.proximo('start');
      assert.equal(st.grid.length, 6);
      assert.equal(st.grid.filter(g => g.kind === 'human').length, 3);
      assert.equal(st.grid.filter(g => g.kind === 'ai').length, 3);
      await fimCorrida(todos);
      console.log('o. pergunta bots/ajustar e completar com bots: OK');
      todos.forEach(c => c.fecha()); await espera(130);
    }
    { // p. ajustar: grid só de humanos e tamanho vira o número presente
      const { host, wh, guests, todos } = await salaCom(3);
      host.enviar({ t: 'start' }); await host.proximo('confirmStart');
      host.enviar({ t: 'start', fill: 'adjust' }); const st = await host.proximo('start');
      assert.equal(st.grid.length, 3); assert.equal(st.grid.every(g => g.kind === 'human'), true);
      await fimCorrida(todos);
      // tamanho virou 3: 4º humano recusado; revanche cheia larga direto
      const quarto = await cliente(porta); quarto.enviar({ t: 'join', code: wh.code, castIdx: 9 });
      assert.match((await quarto.proximo('reject')).msg, /cheia \(3\/3\)/); quarto.fecha();
      host.enviar({ t: 'start' }); assert.equal((await host.proximo('start')).grid.length, 3);
      await fimCorrida(todos);
      console.log('p. ajustar para os presentes e revanche no novo tamanho: OK');
      todos.forEach(c => c.fecha()); await espera(130);
    }
    { // q. cancelar não larga; revanche mantém tamanho e pergunta se alguém saiu
      const { host, guests, todos } = await salaCom(3);
      host.enviar({ t: 'roomSize', size: 4 }); await guests[0].proximo('lobby'); await host.proximo('lobby');
      host.enviar({ t: 'start' }); assert.equal((await host.proximo('confirmStart')).bots, 1);
      host.enviar({ t: 'startCancel' }); await espera(60);
      assert.equal(host.mensagens.some(x => x.t === 'start'), false);
      assert.equal(guests[0].mensagens.some(x => x.t === 'start'), false);
      host.mensagens.length = 0;
      host.enviar({ t: 'start', fill: 'bots' }); assert.equal((await host.proximo('start')).grid.length, 4);
      await fimCorrida(todos);
      // um sai; revanche mantém 4 e pergunta de novo (2 humanos, 2 bots)
      guests[1].enviar({ t: 'bye' }); await espera(60); host.mensagens.length = 0;
      host.enviar({ t: 'start' }); const conf = await host.proximo('confirmStart');
      assert.deepEqual([conf.humanos, conf.roomSize, conf.bots], [2, 4, 2]);
      host.enviar({ t: 'start', fill: 'adjust' }); assert.equal((await host.proximo('start')).grid.length, 2);
      console.log('q. cancelar, revanche mantém tamanho e pergunta de novo: OK');
      [host, guests[0]].forEach(c => c.fecha()); await espera(130);
    }
    { // r. promoção de anfitrião preserva o tamanho e o novo anfitrião manda
      const { host, guests } = await salaCom(3);
      host.enviar({ t: 'roomSize', size: 5 }); await guests[0].proximo('lobby');
      host.fecha(); const prom = await guests[0].proximo('hostChanged', 2000);
      assert.equal(prom.roomSize, 5);
      await espera(60); guests.forEach(c => c.mensagens.length = 0);
      guests[0].enviar({ t: 'roomSize', size: 3 });
      assert.equal((await guests[1].proximo('lobby')).roomSize, 3);
      guests[0].enviar({ t: 'start' }); const conf = await guests[0].proximo('confirmStart');
      assert.deepEqual([conf.humanos, conf.roomSize], [2, 3]);
      guests[0].enviar({ t: 'start', fill: 'bots' });
      assert.equal((await guests[0].proximo('start')).grid.length, 3);
      console.log('r. promoção preserva tamanho, novo anfitrião escolhe e larga: OK');
      guests.forEach(c => c.fecha()); await espera(130);
    }

    console.log('\nTodos os testes passaram.');
  } finally { await new Promise(r => servidor.closeAll(r)); fs.rmSync(tmp, { recursive: true, force: true }); }
})().catch(err => { console.error(err.stack || err); process.exitCode = 1; });
