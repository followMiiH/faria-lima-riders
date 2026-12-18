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
    b.enviar({ t: 'start' }); assert.equal((await b.proximo('notice')).t, 'notice'); a.enviar({ t: 'start' }); const sa = await a.proximo('start'); const sb = await b.proximo('start'); assert.deepEqual(sa.grid, sb.grid); assert.equal(sa.grid.length, 6); assert.equal(new Set(sa.grid.map(x => x.castIdx)).size, 6); console.log('f. start, grid idêntico e bloqueio do convidado: OK');
    b.enviar({ t: 'state', s: { id: 'falso', x: 3, y: 4 } }); const st = await a.proximo('states'); assert.equal(st.list[0].id, wb.myId); a.enviar({ t: 'states', list: [{ id: 'ia-2', x: 1 }] }); assert.equal((await b.proximo('states')).list[0].id, 'ia-2'); console.log('g. retransmissão de state/states: OK');
    a.enviar({ t: 'can', can: 4, winner: wb.myId }); assert.equal((await b.proximo('can')).can, 4); a.enviar({ t: 'can', can: 4, winner: 'outro' }); await espera(50); assert.equal(b.mensagens.some(x => x.t === 'can' && x.winner === 'outro'), false); b.enviar({ t: 'can', can: 8 }); await espera(50); console.log('h. can idempotente e somente anfitrião: OK');
    // entrar durante a corrida é rejeitado
    const tarde = await cliente(porta); tarde.enviar({ t: 'join', code: wa.code, castIdx: 5 }); assert.equal((await tarde.proximo('reject')).t, 'reject'); tarde.fecha();
    // raceEnd de um só não libera: revanche só quando todos terminam
    a.enviar({ t: 'raceEnd' }); await espera(30); a.enviar({ t: 'start' }); await espera(50); assert.equal(a.mensagens.some(x => x.t === 'start'), false);
    b.enviar({ t: 'raceEnd' }); await espera(30); a.enviar({ t: 'start' }); assert.equal((await a.proximo('start')).t, 'start'); await b.proximo('start');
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
    h.enviar({ t: 'start' }); const sh = await h.proximo('start'); assert.equal(sh.grid.filter(g => g.kind === 'human').length, 5);
    console.log('l. sala cheia e saída de convidado: OK');
    // queda definitiva do anfitrião promove o próximo, que consegue largar
    convidados.slice(1).forEach(c => c.enviar({ t: 'raceEnd' })); h.enviar({ t: 'raceEnd' }); await espera(40);
    h.fecha(); const promovido = await convidados[1].proximo('hostChanged', 2000); assert.ok(promovido.hostId);
    convidados[1].enviar({ t: 'start' }); assert.equal((await convidados[1].proximo('start')).t, 'start');
    console.log('m. promoção de anfitrião: OK');
    convidados.forEach(c => c.fecha()); a.fecha(); await espera(130);
    console.log('\nTodos os testes passaram.');
  } finally { await new Promise(r => servidor.closeAll(r)); fs.rmSync(tmp, { recursive: true, force: true }); }
})().catch(err => { console.error(err.stack || err); process.exitCode = 1; });
