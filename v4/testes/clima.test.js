'use strict';
/* V4-15 — Clima: sincronização multiplayer no servidor e verificações
   reais do cliente (seletores, padrões, física da chuva e paletas).
   Sem dependências externas. */
const assert = require('assert');
const net = require('net');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createServer } = require('../server');

const html = fs.readFileSync(path.join(__dirname, '..', 'jogo', 'index.html'), 'utf8');
const serverSrc = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faria-clima-'));
fs.writeFileSync(path.join(tmp, 'index.html'), '<!doctype html><title>clima</title>');

function espera(ms) { return new Promise(r => setTimeout(r, ms)); }
function cliente(porta) {
  const socket = net.connect(porta, '127.0.0.1');
  const mensagens = [];
  const esperas = [];
  let buf = Buffer.alloc(0), pronto;
  const ws = {
    socket, mensagens,
    enviar(obj) {
      const p = Buffer.from(JSON.stringify(obj));
      const m = crypto.randomBytes(4);
      const h = p.length < 126
        ? Buffer.from([0x81, 0x80 | p.length])
        : (() => { const x = Buffer.alloc(4); x[0] = 0x81; x[1] = 0xfe; x.writeUInt16BE(p.length, 2); return x; })();
      const b = Buffer.alloc(p.length);
      for (let i = 0; i < p.length; i++) b[i] = p[i] ^ m[i % 4];
      socket.write(Buffer.concat([h, m, b]));
    },
    proximo(t, timeout = 1200) {
      const achado = mensagens.findIndex(x => x.t === t);
      if (achado >= 0) return Promise.resolve(mensagens.splice(achado, 1)[0]);
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          const i = esperas.indexOf(item);
          if (i >= 0) esperas.splice(i, 1);
          reject(new Error(`timeout esperando ${t}`));
        }, timeout);
        const item = { t, resolve, timer };
        esperas.push(item);
      });
    },
    fecha() { socket.destroy(); }
  };
  function processar() {
    while (buf.length >= 2) {
      let n = buf[1] & 127, p = 2;
      if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); p = 4; }
      if (buf.length < p + n) return;
      const op = buf[0] & 15;
      const corpo = buf.subarray(p, p + n);
      buf = buf.subarray(p + n);
      if (op === 1) {
        const obj = JSON.parse(corpo.toString());
        const i = esperas.findIndex(x => x.t === obj.t);
        if (i >= 0) { const e = esperas.splice(i, 1)[0]; clearTimeout(e.timer); e.resolve(obj); }
        else mensagens.push(obj);
      }
    }
  }
  socket.on('data', d => {
    buf = Buffer.concat([buf, d]);
    if (!pronto && buf.includes(Buffer.from('\r\n\r\n'))) {
      buf = buf.subarray(buf.indexOf(Buffer.from('\r\n\r\n')) + 4);
      pronto = true;
    }
    processar();
  });
  const chave = crypto.randomBytes(16).toString('base64');
  socket.write(`GET /ws HTTP/1.1\r\nHost: localhost\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${chave}\r\nSec-WebSocket-Version: 13\r\n\r\n`);
  return new Promise(resolve => socket.once('data', () => resolve(ws)));
}

// --- Parte 1: extração real das funções/constantes do index.html ---
const iniW = html.indexOf('  var WEATHER_LIST = [');
const fimW = html.indexOf('  function fogT(dz)', iniW);
assert.ok(iniW >= 0 && fimW > iniW, 'bloco de clima encontrado no index.html');
const weatherSrc = html.slice(iniW, fimW);
const W = new Function(
  weatherSrc +
  '\nreturn { WEATHER_LIST, WEATHER_CHOICES, WEATHER_LABELS, RAIN_PHYSICS, WEATHER_PALETTES, weatherChoiceFromValue, resolveWeather, stepLateralMotion };'
)();

// br. seletores na tela inicial e no lobby com padrões intactos
{
  assert.ok(html.includes('<label class="control-mode-label" for="weather-select">Clima:</label>'),
    'rótulo Clima na tela inicial');
  assert.ok(html.includes('<select class="control-mode-select" id="weather-select"'),
    'select de clima na tela inicial com mesmo estilo');
  assert.ok(html.includes('<label for="lobby-weather-select">Clima</label>'),
    'rótulo Clima no lobby');
  assert.ok(html.includes('<select class="lobby-select" id="lobby-weather-select"'),
    'select de clima no lobby com mesmo estilo');
  const homeSel = html.slice(html.indexOf('id="weather-select"'), html.indexOf('</select>', html.indexOf('id="weather-select"')));
  const lobbySel = html.slice(html.indexOf('id="lobby-weather-select"'), html.indexOf('</select>', html.indexOf('id="lobby-weather-select"')));
  for (const [nome, bloco] of [['tela inicial', homeSel], ['lobby', lobbySel]]) {
    assert.ok(bloco.includes('<option value="ensolarado" selected>Ensolarado</option>'), nome + ': ensolarado padrão');
    assert.ok(bloco.includes('<option value="chuva">Chuva</option>'), nome + ': opção chuva');
    assert.ok(bloco.includes('<option value="entardecer">Entardecer</option>'), nome + ': opção entardecer');
    assert.ok(bloco.includes('<option value="noite">Noite</option>'), nome + ': opção noite');
    assert.ok(bloco.includes('<option value="aleatorio">Aleatório</option>'), nome + ': opção aleatório');
  }
  // padrões intactos: setinhas, retrato, ensolarado, sala 6
  assert.ok(html.includes('<option value="setinhas" selected>'), 'setinhas continua padrão');
  assert.ok(html.includes('<option value="retrato" selected>Retrato</option>'), 'retrato continua padrão');
  assert.ok(html.includes('<option value="6" selected>6 jogadores</option>'), 'sala 6 continua padrão');
  // aviso de pista molhada na contagem
  assert.ok(html.includes('id="weather-warn"'), 'elemento de aviso de chuva na contagem');
  assert.match(html, /Pista molhada e escorregadia/, 'texto claro de aviso na chuva');
  // item "Como jogar" explica o seletor Clima e as opções
  const helpIni = html.indexOf('id="help"');
  const helpFim = html.indexOf('id="btn-help-close"', helpIni);
  const helpBloco = html.slice(helpIni, helpFim);
  assert.match(helpBloco, /Clima/, 'Como jogar explica o seletor Clima');
  assert.match(helpBloco, /Ensolarado.*padrão/, 'Como jogar indica Ensolarado como padrão');
  assert.match(helpBloco, /Chuva.*molhada.*escorregadia.*frenagem mais longa/, 'Como jogar explica Chuva');
  assert.match(helpBloco, /Entardecer/, 'Como jogar cita Entardecer');
  assert.match(helpBloco, /Noite/, 'Como jogar cita Noite');
  assert.match(helpBloco, /Aleatório/, 'Como jogar cita Aleatório');
  assert.match(helpBloco, /quem hospeda escolhe/, 'Como jogar explica escolha do anfitrião na sala');
  console.log('ca. seletores na tela inicial/lobby e padrões intactos: OK');
}

// bs. funções puras, paletas e física da chuva vs seca
{
  assert.deepEqual(W.WEATHER_LIST, ['ensolarado', 'chuva', 'entardecer', 'noite']);
  assert.deepEqual(W.WEATHER_CHOICES, ['ensolarado', 'chuva', 'entardecer', 'noite', 'aleatorio']);
  assert.equal(W.weatherChoiceFromValue(null), 'ensolarado');
  assert.equal(W.weatherChoiceFromValue('furacao'), 'ensolarado');
  assert.equal(W.weatherChoiceFromValue('noite'), 'noite');
  assert.equal(W.weatherChoiceFromValue('aleatorio'), 'aleatorio');
  for (const w of W.WEATHER_LIST) assert.equal(W.resolveWeather(w), w);
  assert.equal(W.resolveWeather('invalido'), 'ensolarado');
  const vistos = new Set();
  for (let i = 0; i < 4; i++) vistos.add(W.resolveWeather('aleatorio', () => (i + 0.1) / 4));
  assert.deepEqual([...vistos].sort(), [...W.WEATHER_LIST].sort(), 'aleatório cobre os 4 climas');

  // seca: ensolarado mantém valores exatos
  const sol = W.WEATHER_PALETTES.ensolarado;
  assert.equal(sol.bg, '#79c7e8');
  assert.equal(sol.fogColor, '#d9e7ea');
  assert.equal(sol.fogMax, 0.52);
  assert.equal(W.WEATHER_PALETTES.chuva.rain, true);
  assert.equal(W.WEATHER_PALETTES.chuva.wetRoad, true);
  assert.equal(W.WEATHER_PALETTES.entardecer.sun.disc, true);
  assert.ok(W.WEATHER_PALETTES.entardecer.sun.y > sol.sun.y, 'sol mais baixo no entardecer');
  assert.equal(W.WEATHER_PALETTES.noite.stars, true);
  assert.equal(W.WEATHER_PALETTES.noite.moon, true);
  assert.equal(W.WEATHER_PALETTES.noite.lampOn, true);
  assert.equal(W.WEATHER_PALETTES.noite.nightWindows, true);

  // física da chuva diferente da seca
  assert.ok(W.RAIN_PHYSICS.brakeDecel < 9.5, 'frenagem mais longa na chuva');
  assert.ok(W.RAIN_PHYSICS.coastDecel < 2.4, 'desaceleração menor ao soltar na chuva');
  assert.ok(W.RAIN_PHYSICS.driftLatMult > 1.5, 'derrapagem lateral maior no drift na chuva');
  assert.ok(W.RAIN_PHYSICS.curvePushMult > 1, 'curva empurra mais na chuva');

  const dt = 1 / 60, latSpeed = 3.3;
  // primeiro frame virando à direita
  const dry1 = W.stepLateralMotion(0, 0, 1, latSpeed, dt, false, false);
  const wet1 = W.stepLateralMotion(0, 0, 1, latSpeed, dt, true, false);
  assert.ok(wet1.x < dry1.x, 'chuva tem inércia lateral inicial');
  assert.ok(wet1.latVel < dry1.latVel, 'velocidade lateral cresce gradualmente na chuva');
  // soltando a direção após embalar
  const dryRel = W.stepLateralMotion(0.5, latSpeed, 0, latSpeed, dt, false, false);
  const wetRel = W.stepLateralMotion(0.5, latSpeed, 0, latSpeed, dt, true, false);
  assert.equal(dryRel.x, 0.5, 'seco para instantaneamente ao soltar');
  assert.equal(dryRel.latVel, 0);
  assert.ok(wetRel.x > 0.5, 'chuva continua deslizando ao soltar');
  assert.ok(wetRel.latVel > 0, 'chuva mantém inércia residual ao soltar');

  // justo: mesmo código para humano e IA na chuva
  const iPhys = html.indexOf('var isRain = activeWeather === "chuva";');
  assert.ok(iPhys > 0, 'bloco de física da chuva encontrado');
  const blocoPhys = html.slice(iPhys, html.indexOf('var edP = laneEdgesAt(r.dist);', iPhys));
  assert.ok(blocoPhys.length > 200, 'trecho completo da física extraído');
  assert.ok(!/r\.human/.test(blocoPhys), 'física da chuva não diferencia humano de IA');
  // seco mantém exatamente os números originais
  assert.ok(blocoPhys.includes('RAIN_PHYSICS.coastDecel : 2.4'), 'seco mantém coast 2.4');
  assert.ok(blocoPhys.includes('RAIN_PHYSICS.brakeDecel : 9.5'), 'seco mantém freio 9.5');
  assert.ok(blocoPhys.includes('RAIN_PHYSICS.driftLatMult : 1.5'), 'seco mantém drift 1.5');
  assert.ok(blocoPhys.includes('curvatureAt(r.dist) * r.speed * r.speed * dt * 0.48'), 'seco mantém curva 0.48');
  // tela inicial envia clima ao criar sala; convidado vê desabilitado
  assert.ok(html.includes('mpSend({ t: "create", castIdx: picks[0], weather: weatherChoice, raceMode: raceMode, championship: championshipChoice });'), 'criação envia clima escolhido');
  assert.ok(html.includes('weatherSel.disabled = !mp.isHost;'), 'convidado vê seletor desabilitado');
  assert.ok(serverSrc.includes("if (dados.t === 'weather') return mudarClima(j, ws, dados);"), 'servidor trata evento weather');
  // sincronização de #weather-select e weatherChoice com mp.weather
  const syncHits = html.match(/syncRoomWeather\(/g) || [];
  assert.ok(syncHits.length >= 6, 'syncRoomWeather definida e usada nos 4 eventos + mudança no lobby');
  const iniSync = html.indexOf('  function syncRoomWeather(value) {');
  const fimSync = html.indexOf('  function freeCastIdx()', iniSync);
  assert.ok(iniSync >= 0 && fimSync > iniSync, 'bloco syncRoomWeather encontrado');
  const syncFnSrc = html.slice(iniSync, fimSync);
  const homeSelStub = { value: 'ensolarado' };
  const mpStub = { weather: 'ensolarado' };
  const applied = [];
  const ctx = new Function(
    'weatherChoiceFromValue', 'document', 'mp', 'applyWeather', 'getState',
    'var weatherChoice = "ensolarado"; var state = "menu";' +
    syncFnSrc +
    '\nreturn { run: function(v, s) { state = s; syncRoomWeather(v); return { weatherChoice: weatherChoice, mpWeather: mp.weather, homeValue: document.getElementById("weather-select").value }; } };'
  )(
    W.weatherChoiceFromValue,
    { getElementById: id => id === 'weather-select' ? homeSelStub : null },
    mpStub,
    w => applied.push(w),
    () => 'menu'
  );
  const rMenu = ctx.run('noite', 'menu');
  assert.deepEqual(rMenu, { weatherChoice: 'noite', mpWeather: 'noite', homeValue: 'noite' }, 'sincroniza no menu');
  assert.deepEqual(applied, ['noite'], 'atualiza prévia no menu');
  const rRand = ctx.run('aleatorio', 'menu');
  assert.deepEqual(rRand, { weatherChoice: 'aleatorio', mpWeather: 'aleatorio', homeValue: 'aleatorio' }, 'preserva aleatorio no seletor');
  assert.deepEqual(applied, ['noite', 'ensolarado'], 'prévia de aleatorio é ensolarado');
  const rRace = ctx.run('chuva', 'racing');
  assert.deepEqual(rRace, { weatherChoice: 'chuva', mpWeather: 'chuva', homeValue: 'chuva' }, 'sincroniza durante corrida');
  assert.deepEqual(applied, ['noite', 'ensolarado'], 'não altera clima ativo durante corrida');
  const rInv = ctx.run('furacao', 'menu');
  assert.deepEqual(rInv, { weatherChoice: 'ensolarado', mpWeather: 'ensolarado', homeValue: 'ensolarado' }, 'inválido normaliza para ensolarado');
  assert.equal(homeSelStub.value, 'ensolarado', 'select da tela inicial normalizado');
  assert.ok(html.includes('if (typeof msg.weather === "string") syncRoomWeather(msg.weather);'), 'eventos do servidor usam syncRoomWeather');
  assert.ok(html.includes('syncRoomWeather(chosen);'), 'mudança no lobby sincroniza tela inicial');
  console.log('cb. funções puras, paletas e física da chuva × seca: OK');
}

// --- Parte 2: sincronização no servidor real ---
(async () => {
  const servidor = createServer({ porta: 0, rootDir: tmp, graceMs: 80 });
  await new Promise(r => servidor.start(r));
  const porta = servidor.address().port;
  try {
    // bt. criação com clima padrão e com clima vindo da tela inicial
    {
      const h1 = await cliente(porta);
      h1.enviar({ t: 'create', castIdx: 0 });
      const w1 = await h1.proximo('welcome');
      assert.equal(w1.weather, 'ensolarado', 'padrão da sala é ensolarado');
      h1.fecha();

      const h2 = await cliente(porta);
      h2.enviar({ t: 'create', castIdx: 0, weather: 'invalido' });
      const w2 = await h2.proximo('welcome');
      assert.equal(w2.weather, 'ensolarado', 'clima inválido na criação cai para ensolarado');
      h2.fecha();

      const h3 = await cliente(porta);
      h3.enviar({ t: 'create', castIdx: 0, weather: 'entardecer' });
      const w3 = await h3.proximo('welcome');
      assert.equal(w3.weather, 'entardecer', 'escolha da tela inicial vale ao criar a sala');
      const g3 = await cliente(porta);
      g3.enviar({ t: 'join', code: w3.code, castIdx: 1 });
      const wg3 = await g3.proximo('welcome');
      assert.equal(wg3.weather, 'entardecer', 'convidado já recebe o clima no welcome');
      h3.fecha(); g3.fecha(); await espera(120);
      console.log('cc. criação com padrão e clima da tela inicial: OK');
    }

    // bu. host escolhe, convidado reflete e não muda, inválido recusado, start igual p/ todos
    {
      const host = await cliente(porta);
      host.enviar({ t: 'create', castIdx: 0 });
      const wh = await host.proximo('welcome');
      const guest = await cliente(porta);
      guest.enviar({ t: 'join', code: wh.code, castIdx: 1 });
      await guest.proximo('welcome');
      await espera(30); host.mensagens.length = 0; guest.mensagens.length = 0;

      guest.enviar({ t: 'weather', weather: 'noite' });
      assert.match((await guest.proximo('notice')).msg, /anfitrião/);

      host.enviar({ t: 'weather', weather: 'nevasca' });
      assert.match((await host.proximo('notice')).msg, /inválido/i);

      host.enviar({ t: 'weather', weather: 'chuva' });
      assert.equal((await host.proximo('lobby')).weather, 'chuva');
      assert.equal((await guest.proximo('lobby')).weather, 'chuva');

      // confirmStart inclui weather
      host.enviar({ t: 'start' });
      const conf = await host.proximo('confirmStart');
      assert.equal(conf.weather, 'chuva');

      host.enviar({ t: 'start', fill: 'bots' });
      const sh = await host.proximo('start');
      const sg = await guest.proximo('start');
      assert.equal(sh.weather, 'chuva');
      assert.equal(sg.weather, 'chuva');

      // não deixa mudar durante a corrida
      host.enviar({ t: 'weather', weather: 'noite' });
      assert.match((await host.proximo('notice')).msg, /começou/);

      host.fecha(); guest.fecha(); await espera(120);
      console.log('cd. host escolhe, convidado bloqueado, inválido e em corrida recusados: OK');
    }

    // bv. aleatório resolve igual para todos, reconexão mantém clima e revanche mantém escolha
    {
      const host = await cliente(porta);
      host.enviar({ t: 'create', castIdx: 0, weather: 'aleatorio' });
      const wh = await host.proximo('welcome');
      assert.equal(wh.weather, 'aleatorio');
      const guest = await cliente(porta);
      guest.enviar({ t: 'join', code: wh.code, castIdx: 1 });
      const wg = await guest.proximo('welcome');
      assert.equal(wg.weather, 'aleatorio');

      host.enviar({ t: 'start', fill: 'bots' });
      const sh = await host.proximo('start');
      const sg = await guest.proximo('start');
      assert.ok(W.WEATHER_LIST.includes(sh.weather), 'aleatório resolveu para um dos 4');
      assert.equal(sh.weather, sg.weather, 'todos recebem o mesmo clima resolvido');

      // reconexão recebe o mesmo clima da corrida
      guest.fecha();
      await host.proximo('lobby');
      const rec = await cliente(porta);
      rec.enviar({ t: 'rejoin', code: wh.code, token: wg.token });
      const wr = await rec.proximo('welcome');
      assert.equal(wr.weather, 'aleatorio', 'lobby mantém a escolha do host');
      const sr = await rec.proximo('start');
      assert.equal(sr.weather, sh.weather, 'reconexão recebe exatamente o clima da corrida');

      // revanche mantém escolha 'aleatorio' e resolve novamente para todos
      host.enviar({ t: 'raceEnd' }); rec.enviar({ t: 'raceEnd' }); await espera(40);
      host.mensagens.length = 0; rec.mensagens.length = 0;
      host.enviar({ t: 'start', fill: 'bots' });
      const sh2 = await host.proximo('start');
      const sr2 = await rec.proximo('start');
      assert.ok(W.WEATHER_LIST.includes(sh2.weather), 'revanche resolveu para um dos 4');
      assert.equal(sh2.weather, sr2.weather, 'revanche entrega o mesmo clima para todos');

      host.fecha(); rec.fecha(); await espera(120);
      console.log('ce. aleatório resolvido, reconexão e revanche: OK');
    }

    // bw. promoção de anfitrião preserva clima e novo anfitrião controla
    {
      const host = await cliente(porta);
      host.enviar({ t: 'create', castIdx: 0, weather: 'noite' });
      const wh = await host.proximo('welcome');
      const g1 = await cliente(porta);
      g1.enviar({ t: 'join', code: wh.code, castIdx: 1 });
      await g1.proximo('welcome');
      const g2 = await cliente(porta);
      g2.enviar({ t: 'join', code: wh.code, castIdx: 2 });
      await g2.proximo('welcome');
      await espera(30); g1.mensagens.length = 0; g2.mensagens.length = 0;

      host.fecha();
      const prom = await g1.proximo('hostChanged', 2000);
      assert.equal(prom.weather, 'noite', 'hostChanged preserva o clima da sala');
      await espera(40); g1.mensagens.length = 0; g2.mensagens.length = 0;

      g1.enviar({ t: 'weather', weather: 'entardecer' });
      assert.equal((await g2.proximo('lobby')).weather, 'entardecer');
      g1.fecha(); g2.fecha(); await espera(120);
      console.log('cf. promoção de anfitrião preserva clima: OK');
    }

    console.log('\nclima.test.js: OK');
  } finally {
    await new Promise(r => servidor.closeAll(r));
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch(err => { console.error(err.stack || err); process.exitCode = 1; });
