'use strict';
/* Foguete invulnerável (V4-02): item raro, 10 s sem colidir,
   retorno suave e multiplayer consistente. Funções reais
   extraídas do index.html. Sem dependências. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'jogo', 'index.html'), 'utf8');
function extrai(inicio, fim) {
  const ini = html.indexOf(inicio);
  const end = html.indexOf(fim, ini);
  assert.ok(ini >= 0 && end > ini, 'trecho encontrado: ' + inicio);
  return html.slice(ini, end);
}
const puras = extrai('  var ROCKET_TIME', '  var CAN_RADIUS');
const takenBy = extrai('  function canKeyOf', '  /* Foguete invulnerável');
const collect = extrai('  function collectRockets() {', '  function separateRacers(dt) {');
const separate = extrai('  function separateRacers(dt) {', '\n  /* ================= rendering');
const apply = extrai('  function applyRocketTaken(', '\n  /* --- corrida sincronizada --- */');

function cenario() {
  const avisos = [];
  const ctx = {
    RACER_DEPTH: 0.5,
    ROCKETS: [{ dist: 300, x: 0, seed: 1, takenBy: {} },
              { dist: 560, x: 0.5, seed: 2, takenBy: {} }],
    racers: [], mp: { active: false, isHost: true, racerById: {} },
    state: 'racing',
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    lateralAtDist: (r) => r.x,
    spawnParticles: () => {},
    toast: (t) => avisos.push(t),
    beep: () => {},
    mpBroadcast: (m) => avisos.push(m),
  };
  const mk = (idx, netId, dist, extra) => Object.assign({
    idx, netId, dist, prevDist: dist - 1, x: 0, speed: 12,
    rocketT: 0, rockets: 0, finished: false, human: false,
    remote: false, puppet: false, color: { name: 'R' + idx },
  }, extra || {});
  const api = new Function('ctx', `
    with (ctx) {
      ${takenBy}
      ${puras}
      ${collect}
      ${separate}
      ${apply}
      return { activateRocket, tickRocket, rocketFloatK, collectRockets,
               separateRacers, applyRocketTaken, ROCKET_TIME };
    }`)(ctx);
  return { ctx, api, mk, avisos };
}

// as. ativação de 10 s, contagem, renovação e pouso suave
{
  const { api, mk } = cenario();
  const r = mk(0, 'p1', 0, { human: true });
  assert.equal(api.ROCKET_TIME, 10, '10 segundos');
  api.activateRocket(r);
  assert.equal(r.rocketT, 10);
  assert.equal(api.rocketFloatK(r), 0, 'sobe suave, sem salto');
  assert.equal(api.tickRocket(r, 1), false);
  assert.equal(r.rocketT, 9);
  assert.equal(api.rocketFloatK(r), 1, 'flutuando no efeito');
  api.activateRocket(r); // outro item renova
  assert.equal(r.rocketT, 10, 'renova para 10 s');
  assert.equal(r.rockets, 2);
  api.tickRocket(r, 9.6);
  assert.ok(api.rocketFloatK(r) < 1 && api.rocketFloatK(r) > 0, 'descendo no pouso');
  assert.equal(api.tickRocket(r, 0.4), true, 'acabou: pouso');
  assert.equal(r.rocketT, 0);
  assert.equal(api.rocketFloatK(r), 0, 'de volta ao veículo normal');
  assert.equal(api.tickRocket(r, 1), false, 'sem efeito, sem evento');
  console.log('as. ativação, 10 s, renovação e pouso: OK');
}

// at. coleta por corredor (humano, bot e remoto), uma vez cada
{
  const { ctx, api, mk, avisos } = cenario();
  const eu = mk(0, 'p1', 300, { human: true });
  const bot = mk(1, 'ai-2', 300);
  const amigo = mk(2, 'p2', 300, { remote: true });
  const longe = mk(3, 'ai-3', 300, { x: 1.4 });
  ctx.racers = [eu, bot, amigo, longe];
  ctx.mp = { active: true, isHost: true, racerById: {} };
  api.collectRockets();
  assert.equal(eu.rocketT, 10, 'humano ativa na hora');
  assert.equal(bot.rocketT, 10, 'bot também vira foguete');
  assert.equal(amigo.rocketT, 0, 'remoto ativa no aparelho dele');
  assert.equal(longe.rocketT, 0, 'fora do raio não coleta');
  assert.equal(avisos.filter((a) => a && a.t === 'rocket').length, 3,
    'anfitrião avisa a sala de cada coleta');
  api.collectRockets();
  assert.equal(eu.rockets, 1, 'ninguém coleta o mesmo item duas vezes');
  console.log('at. coleta por corredor, bots incluídos: OK');
}

// au. sem colisão: separação entre jogadores e guardas no código
{
  const { ctx, api, mk } = cenario();
  const foguete = mk(0, 'p1', 100, { human: true, rocketT: 8, x: 0, speed: 15 });
  const outro = mk(1, 'ai-1', 100.5, { x: 0.1, speed: 10 });
  ctx.racers = [foguete, outro];
  api.separateRacers(0.05);
  assert.equal(foguete.x, 0, 'foguete não é empurrado');
  assert.equal(outro.x, 0.1, 'foguete não derruba ninguém');
  assert.equal(foguete.speed, 15, 'sem perder velocidade');
  const normal = mk(2, 'ai-2', 100.4, { x: 0.05, speed: 14 });
  ctx.racers = [outro, normal];
  api.separateRacers(0.05);
  assert.ok(outro.x !== 0.1 || normal.x !== 0.05, 'sem foguete, separação normal');
  assert.ok(html.includes('if (r.rocketT > 0) return; // foguete: atravessa sem colidir'),
    'guarda no impacto');
  assert.ok(html.includes('atravessou de foguete: marca p/ o pouso não punir'),
    'obstáculo atravessado não pune no pouso');
  assert.ok(html.includes('edP.p > 0.02 && !(r.rocketT > 0)'), 'ilha não empurra');
  assert.ok(html.includes('!(r.rocketT > 0); i++)'), 'IA de foguete ignora ameaças');
  console.log('au. atravessa objetos e jogadores sem colidir: OK');
}

// av. multiplayer: convidado ativa pelo aviso, uma vez; relógio na rede
{
  const { ctx, api, mk } = cenario();
  const eu = mk(0, 'p2', 290, { human: true });
  const amigo = mk(1, 'p1', 300, { remote: true, puppet: true });
  ctx.racers = [eu, amigo];
  ctx.mp = { active: true, isHost: false, racerById: { p2: eu, p1: amigo } };
  api.applyRocketTaken(0, 'p1');
  assert.equal(amigo.rocketT, 10, 'todos veem o amigo de foguete');
  api.applyRocketTaken(0, 'p2');
  assert.equal(eu.rocketT, 10, 'minha ativação pelo anfitrião');
  api.applyRocketTaken(0, 'p2');
  assert.equal(eu.rockets, 1, 'repetido ignorado');
  assert.ok(html.includes('rk: Math.round((r.rocketT || 0) * 10) / 10'),
    'tempo restante viaja no estado de rede');
  assert.ok(html.includes('r.rocketT = Math.max(0, (r.net.rk || 0) - age)'),
    'puppet reflete o relógio do foguete');
  console.log('av. multiplayer consistente: OK');
}

// aw. item raro, desenho, contagem e textos
{
  assert.ok(html.includes('[300, 560, 820].forEach'), 'três itens por corrida');
  assert.ok(html.includes('function drawRocketItem('), 'item desenhado distinto');
  assert.ok(html.includes('kind: "rocketitem"'), 'item na cena');
  assert.ok(html.includes('faded: canTakenBy(rk, me)'), 'translúcido p/ quem pegou');
  assert.ok(html.includes('"FOGUETE " + r.rocketT.toFixed(1)'), 'contagem no HUD');
  assert.ok(html.includes('troca o veículo por um foguete brilhando por 10 segundos'),
    'como jogar atualizado');
  assert.ok(html.includes('collectRockets(); // item raro'), 'coleta no loop');
  console.log('aw. item raro, visual, contagem e textos: OK');
}
console.log('foguete.test.js: OK');
