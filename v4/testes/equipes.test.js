'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const net = require('net');
const crypto = require('crypto');
const { createServer } = require('../server');
const html = fs.readFileSync(path.join(__dirname, '..', 'jogo', 'index.html'), 'utf8');

assert.ok(html.includes('id="race-mode-select"') && html.includes('value="equipes">Equipes 3x3'), 'seletor inicial de modo');
assert.ok(html.includes('id="lobby-mode-select"') && html.includes('id="lobby-size-select"'), 'seletor de modo no lobby e tamanho');
const ini = html.indexOf('  var TEAM_DEFS = [');
const fim = html.indexOf('  var WEATHER_LABELS = {', ini);
const f = new Function(html.slice(ini, fim) + '\nreturn { TEAM_DEFS, raceModeFromValue, assignTeamIndexes, teamScore, teamResult };')();
assert.deepEqual(f.assignTeamIndexes(6, 'equipes'), [0, 0, 0, 1, 1, 1]);
assert.deepEqual(f.assignTeamIndexes(6, 'individual'), [null, null, null, null, null, null]);
const ordem = [{ team: 0 }, { team: 1 }, { team: 0 }, { team: 1 }, { team: 0 }, { team: 1 }];
assert.deepEqual(f.teamScore(ordem), [9, 12]);
assert.deepEqual(f.teamResult(ordem), { score: [9, 12], winner: 0, tie: false });
assert.equal(f.teamResult([{ team: 0 }, { team: 1 }, { team: 1 }, { team: 0 }]).tie, true);
console.log('ea. seletores, divisão 3x3, soma e empate: OK');

const tmp = fs.mkdtempSync('/tmp/faria-equipes-');
fs.writeFileSync(path.join(tmp, 'index.html'), 'teste');
function cliente(porta) {
  const socket = net.connect(porta, '127.0.0.1');
  const mensagens = [], esperas = [];
  let buf = Buffer.alloc(0), pronto = false;
  function processar() {
    while (buf.length >= 2) {
      let n = buf[1] & 127, p = 2;
      if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); p = 4; }
      if (buf.length < p + n) return;
      const op = buf[0] & 15, corpo = buf.subarray(p, p + n);
      buf = buf.subarray(p + n);
      if (op !== 1) continue;
      const obj = JSON.parse(corpo.toString());
      const i = esperas.findIndex(x => x.t === obj.t);
      if (i >= 0) { const e = esperas.splice(i, 1)[0]; clearTimeout(e.timer); e.resolve(obj); }
      else mensagens.push(obj);
    }
  }
  socket.on('data', d => {
    buf = Buffer.concat([buf, d]);
    if (!pronto) { const i = buf.indexOf(Buffer.from('\r\n\r\n')); if (i < 0) return; buf = buf.subarray(i + 4); pronto = true; }
    processar();
  });
  const key = crypto.randomBytes(16).toString('base64');
  socket.write(`GET /ws HTTP/1.1\r\nHost: localhost\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`);
  return new Promise(resolve => socket.once('data', () => {
    function enviar(obj) {
      const p = Buffer.from(JSON.stringify(obj)), mask = crypto.randomBytes(4);
      const h = p.length < 126 ? Buffer.from([0x81, 0x80 | p.length]) : Buffer.from([0x81, 0xfe, p.length >> 8, p.length & 255]);
      const b = Buffer.alloc(p.length);
      for (let i = 0; i < p.length; i++) b[i] = p[i] ^ mask[i % 4];
      socket.write(Buffer.concat([h, mask, b]));
    }
    function proximo(t) {
      const i = mensagens.findIndex(x => x.t === t);
      if (i >= 0) return Promise.resolve(mensagens.splice(i, 1)[0]);
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('timeout ' + t)), 1500);
        esperas.push({ t, resolve, timer });
      });
    }
    resolve({ enviar, proximo, mensagens, fecha: () => socket.destroy() });
  }));
}
(async () => {
  const servidor = createServer({ porta: 0, rootDir: tmp, graceMs: 80 });
  await new Promise(r => servidor.start(r));
  const porta = servidor.address().port;
  try {
    const invalida = await cliente(porta);
    invalida.enviar({ t: 'create', castIdx: 9, raceMode: 'nao-existe' });
    const wi = await invalida.proximo('welcome');
    assert.equal(wi.raceMode, 'individual'); assert.equal(wi.roomSize, 6);
    invalida.fecha();
    const h = await cliente(porta);
    h.enviar({ t: 'create', castIdx: 0, raceMode: 'equipes' });
    const wh = await h.proximo('welcome');
    assert.equal(wh.raceMode, 'equipes'); assert.equal(wh.roomSize, 6); assert.equal(wh.players[0].team, 0);
    const g = await cliente(porta);
    g.enviar({ t: 'join', code: wh.code, castIdx: 1 });
    const wg = await g.proximo('welcome');
    assert.equal(wg.raceMode, 'equipes'); assert.equal(wg.players[1].team, 1);
    g.enviar({ t: 'raceMode', raceMode: 'individual' }); assert.match((await g.proximo('notice')).msg, /anfitrião/);
    h.enviar({ t: 'raceMode', raceMode: 'invalido' }); assert.match((await h.proximo('notice')).msg, /inválido/);
    h.enviar({ t: 'raceMode', raceMode: 'equipes' }); assert.equal((await g.proximo('lobby')).roomSize, 6);
    h.enviar({ t: 'roomSize', size: 3 }); assert.match((await h.proximo('notice')).msg, /sempre 6/);
    h.enviar({ t: 'start', fill: 'adjust' });
    const st = await h.proximo('start');
    assert.equal(st.raceMode, 'equipes'); assert.equal(st.grid.length, 6); assert.deepEqual(st.grid.map(x => x.team), [0, 1, 0, 0, 1, 1]);
    h.enviar({ t: 'raceMode', raceMode: 'individual' }); assert.match((await h.proximo('notice')).msg, /já começou/);
    const tokenG = wg.token;
    g.fecha(); await new Promise(r => setTimeout(r, 15));
    const rec = await cliente(porta);
    rec.enviar({ t: 'rejoin', code: wh.code, token: tokenG });
    const wr = await rec.proximo('welcome');
    assert.equal(wr.raceMode, 'equipes'); assert.equal(wr.roomSize, 6);
    const sr = await rec.proximo('start');
    assert.equal(sr.raceMode, 'equipes'); assert.deepEqual(sr.grid, st.grid); assert.deepEqual(sr.grid.map(x => x.team), st.grid.map(x => x.team));
    h.enviar({ t: 'raceEnd' }); rec.enviar({ t: 'raceEnd' });
    h.fecha(); rec.fecha(); await new Promise(r => setTimeout(r, 120));
    console.log('eb. criação, modo inválido, bloqueios, sala 6, grid 3x3, reconexão e modo durante corrida: OK');

    const ph = await cliente(porta);
    ph.enviar({ t: 'create', castIdx: 4, raceMode: 'equipes' });
    const wph = await ph.proximo('welcome');
    const pg = await cliente(porta);
    pg.enviar({ t: 'join', code: wph.code, castIdx: 5 });
    await pg.proximo('welcome');
    ph.fecha();
    const promoted = await pg.proximo('hostChanged');
    assert.equal(promoted.raceMode, 'equipes'); assert.equal(promoted.roomSize, 6);
    pg.mensagens.length = 0;
    pg.enviar({ t: 'raceMode', raceMode: 'individual' });
    const changed = await pg.proximo('lobby');
    assert.equal(changed.raceMode, 'individual'); assert.equal(changed.roomSize, 6);
    console.log('ec. promoção preserva modo e novo anfitrião consegue mudar: OK');
    pg.fecha();
  } finally { await new Promise(r => servidor.closeAll(r)); fs.rmSync(tmp, { recursive: true, force: true }); }
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
