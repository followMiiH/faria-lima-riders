'use strict';
/* V4-17 — Campeonato na sala: pontos, acúmulo, campeão, sair no
   meio, bots pontuando igual, equipes e revanche comum intacta.
   Funções puras extraídas do index.html + servidor real. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const net = require('net');
const crypto = require('crypto');
const { createServer } = require('../server');
const html = fs.readFileSync(path.join(__dirname, '..', 'jogo', 'index.html'), 'utf8');

// cg. seletores, padrão corrida única e tabela de pontos visível
{
  for (const id of ['championship-select', 'lobby-championship-select']) {
    const sel = html.slice(html.indexOf(`id="${id}"`), html.indexOf('</select>', html.indexOf(`id="${id}"`)));
    assert.ok(sel.includes('<option value="0" selected>Corrida única</option>'), id + ': padrão desligado');
    assert.ok(sel.includes('<option value="3">Campeonato · 3 corridas</option>'), id + ': 3 corridas');
    assert.ok(sel.includes('<option value="5">Campeonato · 5 corridas</option>'), id + ': 5 corridas');
  }
  assert.ok(html.includes('id="championship-points"') && html.includes('1º 10'), 'tabela de pontos na tela inicial');
  assert.ok(html.includes('id="lobby-championship-points"'), 'tabela de pontos no lobby');
  assert.ok(html.includes('id="result-championship"'), 'painel de classificação no resultado');
  assert.ok(html.includes('PRÓXIMA CORRIDA'), 'botão da próxima corrida');
  assert.ok(html.includes('NOVO CAMPEONATO'), 'botão de novo campeonato');
  assert.ok(html.includes('<option value="setinhas" selected>'), 'setinhas continua padrão');
  assert.ok(html.includes('<option value="retrato" selected>Retrato</option>'), 'retrato continua padrão');
  assert.ok(html.includes('<option value="ensolarado" selected>Ensolarado</option>'), 'ensolarado continua padrão');
  assert.ok(html.includes('<option value="individual" selected>Individual</option>'), 'individual continua padrão');
  assert.ok(html.includes('<option value="6" selected>6 jogadores</option>'), 'sala 6 continua padrão');
  console.log('cg. seletores, padrão corrida única e tabela de pontos: OK');
}

// ch. funções puras: pontos, acúmulo em 3 corridas, campeão e empate
const ini = html.indexOf('  var TEAM_DEFS = [');
const fim = html.indexOf('  var WEATHER_LABELS = {', ini);
const f = new Function(html.slice(ini, fim) +
  '\nreturn { CHAMP_POINTS, championshipFromValue, pointsForPosition, createChampionship,' +
  ' recordChampionshipRace, championshipStandings, championshipLeaders, championshipTeamTotals };')();
{
  assert.deepEqual(f.CHAMP_POINTS, [10, 8, 6, 4, 2, 1]);
  assert.equal(f.championshipFromValue(0), 0);
  assert.equal(f.championshipFromValue('3'), 3);
  assert.equal(f.championshipFromValue(5), 5);
  assert.equal(f.championshipFromValue(4), 0, 'inválido desliga');
  assert.equal(f.championshipFromValue('x'), 0);
  assert.equal(f.pointsForPosition(1), 10);
  assert.equal(f.pointsForPosition(6), 1);
  assert.equal(f.pointsForPosition(7), 0);
  assert.equal(f.createChampionship(0), null);

  const ordem = ids => ids.map((id, i) => ({
    id, castIdx: i, kind: id.startsWith('ai-') ? 'ai' : 'human', team: null
  }));
  const champ = f.createChampionship(3);
  f.recordChampionshipRace(champ, ordem(['eu', 'ai-1', 'amigo', 'ai-2', 'ai-3', 'ai-4']));
  assert.equal(champ.completed, 1);
  assert.equal(champ.entries.eu.points, 10);
  assert.equal(champ.entries['ai-1'].points, 8, 'bot pontua igual');
  f.recordChampionshipRace(champ, ordem(['amigo', 'eu', 'ai-1', 'ai-2', 'ai-3', 'ai-4']));
  f.recordChampionshipRace(champ, ordem(['eu', 'amigo', 'ai-1', 'ai-2', 'ai-3', 'ai-4']));
  assert.equal(champ.finished, true);
  const tabela = f.championshipStandings(champ);
  assert.deepEqual(tabela.map(e => [e.id, e.points, e.wins]),
    [['eu', 28, 2], ['amigo', 24, 1], ['ai-1', 20, 0], ['ai-2', 12, 0], ['ai-3', 6, 0], ['ai-4', 3, 0]]);
  assert.deepEqual(f.championshipLeaders(champ).map(e => e.id), ['eu'], 'campeão definido');
  f.recordChampionshipRace(champ, ordem(['amigo', 'eu']));
  assert.equal(champ.completed, 3, 'corrida depois do fim não acumula');

  const empate = f.createChampionship(3);
  const ordemEmpate = ids => ids.map((id, i) => ({ id, castIdx: i, kind: 'human', team: i % 2 }));
  f.recordChampionshipRace(empate, ordemEmpate(['a', 'b', 'c', 'd', 'e', 'g']));
  f.recordChampionshipRace(empate, ordemEmpate(['b', 'a', 'd', 'c', 'g', 'e']));
  f.recordChampionshipRace(empate, ordemEmpate(['a', 'b', 'c', 'd', 'e', 'g']));
  // a: 10+8+10=28 (2 vitórias); b: 8+10+8=26 -> sem empate no topo
  assert.deepEqual(f.championshipLeaders(empate).map(e => e.id), ['a']);
  const empate2 = f.createChampionship(3);
  f.recordChampionshipRace(empate2, ordemEmpate(['a', 'b']));
  f.recordChampionshipRace(empate2, ordemEmpate(['b', 'a']));
  f.recordChampionshipRace(empate2, ordemEmpate(['a', 'b']));
  assert.equal(empate2.entries.a.points, 28);
  assert.equal(empate2.entries.b.points, 26);
  const empate3 = f.createChampionship(5);
  // mesmo total e mesmas vitórias: co-campeões
  const dois = ids => ids.map((id, i) => ({ id, castIdx: i, kind: 'human', team: null }));
  f.recordChampionshipRace(empate3, dois(['a', 'b', 'c']));
  f.recordChampionshipRace(empate3, dois(['b', 'a', 'c']));
  empate3.completed = 5; empate3.finished = true;
  assert.deepEqual(f.championshipLeaders(empate3).map(e => e.id).sort(), ['a', 'b'], 'empate gera co-campeões');

  // equipes: total do time é a soma dos membros
  const eq = f.createChampionship(3);
  const ordemEq = [
    { id: 'a', castIdx: 0, kind: 'human', team: 0 },
    { id: 'b', castIdx: 1, kind: 'human', team: 1 },
    { id: 'ai-2', castIdx: 2, kind: 'ai', team: 0 },
    { id: 'ai-3', castIdx: 3, kind: 'ai', team: 1 },
    { id: 'ai-4', castIdx: 4, kind: 'ai', team: 0 },
    { id: 'ai-5', castIdx: 5, kind: 'ai', team: 1 }
  ];
  f.recordChampionshipRace(eq, ordemEq);
  assert.deepEqual(f.championshipTeamTotals(eq), [10 + 6 + 2, 8 + 4 + 1]);
  assert.equal(f.championshipTeamTotals(champ), null, 'individual não tem total de time');
  console.log('ch. pontos, acúmulo, campeão, empate e equipes: OK');
}

// ci. servidor real: config, acúmulo, idempotência, sair no meio, final
const tmp = fs.mkdtempSync('/tmp/faria-campeonato-');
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
        const timer = setTimeout(() => reject(new Error('timeout ' + t)), 2000);
        esperas.push({ t, resolve, timer });
      });
    }
    resolve({ enviar, proximo, mensagens, fecha: () => socket.destroy() });
  }));
}
const espera = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const servidor = createServer({ porta: 0, rootDir: tmp, graceMs: 80 });
  await new Promise(r => servidor.start(r));
  const porta = servidor.address().port;
  try {
    // padrão desligado e inválido na criação
    const padrao = await cliente(porta);
    padrao.enviar({ t: 'create', castIdx: 0, championship: 4 });
    const wp = await padrao.proximo('welcome');
    assert.equal(wp.championship, 0, 'campeonato inválido cai para corrida única');
    assert.equal(wp.champ, null);
    padrao.fecha();

    const h = await cliente(porta);
    h.enviar({ t: 'create', castIdx: 0, championship: 3 });
    const wh = await h.proximo('welcome');
    assert.equal(wh.championship, 3, 'escolha da tela inicial vale ao criar');
    const g = await cliente(porta);
    g.enviar({ t: 'join', code: wh.code, castIdx: 1 });
    const wg = await g.proximo('welcome');
    assert.equal(wg.championship, 3, 'convidado recebe o campeonato no welcome');
    await h.proximo('lobby');

    g.enviar({ t: 'championship', championship: 5 });
    assert.match((await g.proximo('notice')).msg, /anfitrião/, 'convidado não muda');
    h.enviar({ t: 'championship', championship: 2 });
    assert.match((await h.proximo('notice')).msg, /inválido/, 'valor inválido recusado');

    // corrida 1: grid de 6 com bots; resultado acumula e transmite
    h.enviar({ t: 'start', fill: 'bots' });
    const s1 = await h.proximo('start'); await g.proximo('start');
    assert.equal(s1.championship, 3); assert.equal(s1.champRace, 1); assert.equal(s1.champTotal, 3);
    assert.equal(s1.grid.length, 6);
    const bots1 = s1.grid.filter(x => x.kind === 'ai').map(x => x.castIdx).sort((a, b) => a - b);
    h.enviar({ t: 'championship', championship: 5 });
    assert.match((await h.proximo('notice')).msg, /já começou/, 'não muda durante a corrida');
    const ordem1 = s1.grid.map(x => x.id);
    g.enviar({ t: 'champResult', race: 1, order: ordem1.slice().reverse() });
    await espera(60);
    assert.equal(h.mensagens.some(x => x.t === 'championship'), false, 'convidado não reporta resultado');
    h.enviar({ t: 'champResult', race: 1, order: ordem1 });
    const c1 = await h.proximo('championship');
    const c1g = await g.proximo('championship');
    assert.deepEqual(c1.champ, c1g.champ, 'classificação igual para todos');
    assert.equal(c1.champ.completed, 1);
    assert.equal(c1.champ.entries[ordem1[0]].points, 10);
    assert.equal(c1.champ.entries[ordem1[5]].points, 1);
    const botId = s1.grid.find(x => x.kind === 'ai').id;
    assert.ok(c1.champ.entries[botId].points > 0, 'bot pontuou');
    // repetido não duplica
    h.enviar({ t: 'champResult', race: 1, order: ordem1.slice().reverse() });
    await espera(60);
    assert.equal(h.mensagens.some(x => x.t === 'championship'), false, 'resultado repetido ignorado');
    h.enviar({ t: 'raceEnd' }); g.enviar({ t: 'raceEnd' }); await espera(40);

    // convidado sai no meio do campeonato: sala não trava, pontos ficam
    g.enviar({ t: 'bye' }); await espera(60);
    h.mensagens.length = 0;
    const g2 = await cliente(porta);
    const castLivre = Array.from({ length: 20 }, (_, i) => i).find(i => i !== 0 && !bots1.includes(i));
    g2.enviar({ t: 'join', code: wh.code, castIdx: castLivre });
    const wg2 = await g2.proximo('welcome');
    assert.equal(wg2.championship, 3);
    assert.equal(wg2.champ.completed, 1, 'quem entra no meio vê a classificação');
    assert.ok(wg2.champ.entries[wg.myId].points > 0, 'quem saiu mantém os pontos na tabela');

    // corrida 2: mesmos bots voltam; novo humano entra com 0
    h.enviar({ t: 'start', fill: 'bots' });
    const s2 = await h.proximo('start'); await g2.proximo('start');
    assert.equal(s2.champRace, 2);
    const bots2 = s2.grid.filter(x => x.kind === 'ai').map(x => x.castIdx).sort((a, b) => a - b);
    assert.deepEqual(bots2, bots1, 'mesmos bots nas corridas do campeonato');
    assert.equal(s2.champ.entries[wg2.myId].points, 0, 'humano novo entra zerado');
    const ordem2 = s2.grid.map(x => x.id).reverse();
    h.enviar({ t: 'champResult', race: 2, order: ordem2 });
    const c2 = await h.proximo('championship'); await g2.proximo('championship');
    assert.equal(c2.champ.completed, 2);
    assert.equal(c2.champ.entries[ordem1[0]].points, 10 + 1, 'acúmulo entre corridas');
    h.enviar({ t: 'raceEnd' }); g2.enviar({ t: 'raceEnd' }); await espera(40);

    // modo não muda com campeonato em andamento; desligar zera
    h.enviar({ t: 'raceMode', raceMode: 'equipes' });
    assert.match((await h.proximo('notice')).msg, /campeonato/, 'modo bloqueado no campeonato');

    // corrida 3: final
    h.enviar({ t: 'start', fill: 'bots' });
    const s3 = await h.proximo('start'); await g2.proximo('start');
    assert.equal(s3.champRace, 3);
    h.enviar({ t: 'champResult', race: 3, order: s3.grid.map(x => x.id) });
    const c3 = await h.proximo('championship'); await g2.proximo('championship');
    assert.equal(c3.champ.finished, true, 'campeonato termina na 3ª corrida');
    h.enviar({ t: 'raceEnd' }); g2.enviar({ t: 'raceEnd' }); await espera(40);

    // novo campeonato na revanche: zera e volta à corrida 1
    h.enviar({ t: 'start', fill: 'bots' });
    const s4 = await h.proximo('start'); await g2.proximo('start');
    assert.equal(s4.champRace, 1);
    assert.equal(s4.champ.completed, 0);
    assert.ok(Object.values(s4.champ.entries).every(e => e.points === 0), 'novo campeonato zerado');
    h.enviar({ t: 'raceEnd' }); g2.enviar({ t: 'raceEnd' }); await espera(40);

    // desligar volta à revanche comum, sem campeonato
    g2.mensagens.length = 0;
    h.enviar({ t: 'championship', championship: 0 });
    const lobbyOff = await g2.proximo('lobby');
    assert.equal(lobbyOff.championship, 0); assert.equal(lobbyOff.champ, null);
    h.enviar({ t: 'start', fill: 'bots' });
    const s5 = await h.proximo('start'); await g2.proximo('start');
    assert.equal(s5.championship, 0); assert.equal(s5.champ, null); assert.equal(s5.champRace, 0);
    h.enviar({ t: 'raceEnd' }); g2.enviar({ t: 'raceEnd' }); await espera(40);
    console.log('ci. servidor: config, acúmulo, idempotência, sair no meio, final e revanche comum: OK');
    h.fecha(); g2.fecha();

    // equipes + campeonato: times preservados e pontos por corredor
    const eh = await cliente(porta);
    eh.enviar({ t: 'create', castIdx: 0, raceMode: 'equipes', championship: 3 });
    const weh = await eh.proximo('welcome');
    const eg = await cliente(porta);
    eg.enviar({ t: 'join', code: weh.code, castIdx: 1 });
    await eg.proximo('welcome');
    eh.enviar({ t: 'start' });
    const es1 = await eh.proximo('start'); await eg.proximo('start');
    assert.deepEqual(es1.grid.map(x => x.team), [0, 1, 0, 0, 1, 1]);
    eh.enviar({ t: 'champResult', race: 1, order: es1.grid.map(x => x.id) });
    const ec1 = await eh.proximo('championship'); await eg.proximo('championship');
    const totais = [0, 0];
    Object.values(ec1.champ.entries).forEach(e => { totais[e.team] += e.points; });
    assert.deepEqual(totais, [10 + 6 + 4, 8 + 2 + 1], 'total do time soma os membros');
    eh.enviar({ t: 'raceEnd' }); eg.enviar({ t: 'raceEnd' }); await espera(40);
    eh.enviar({ t: 'start' });
    const es2 = await eh.proximo('start'); await eg.proximo('start');
    assert.deepEqual(es2.grid.map(x => [x.id, x.team]), es1.grid.map(x => [x.id, x.team]),
      'mesmos corredores e times na corrida seguinte');
    console.log('cj. equipes com campeonato: times preservados e soma por time: OK');
    eh.fecha(); eg.fecha();
  } finally { await new Promise(r => servidor.closeAll(r)); fs.rmSync(tmp, { recursive: true, force: true }); }
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
