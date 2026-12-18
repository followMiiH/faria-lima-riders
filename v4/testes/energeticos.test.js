'use strict';
/* Energéticos equilibrados (V4-01): lata não some, coleta uma vez
   por corredor e carga escala pela distância ao líder. Funções
   reais extraídas do index.html. Sem dependências. */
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
const puras = extrai('  function canChargeForGap(gap) {', '  function canTakenBy');
const takenBy = extrai('  function canTakenBy(cn, r) {', '\n  var reducedMotion');
const collect = extrai('  function collectCans() {', '  function separateRacers(dt) {');
const apply = extrai('  function applyCanTaken(', '\n  /* --- corrida sincronizada --- */');

function cenario() {
  const avisos = [];
  const ctx = {
    CAN_CHARGE_MIN: 0.15, CAN_CHARGE_MAX: 1.0, CAN_GAP_FULL: 120,
    CAN_IMPULSE: 1.4, CAN_RADIUS: 0.62, RACER_DEPTH: 0.5,
    CANS: [{ dist: 100, x: 0, seed: 1, takenBy: {} }],
    racers: [], mp: { active: false, isHost: true, racerById: {} },
    state: 'racing',
    lateralAtDist: (r) => r.x,
    spawnParticles: () => {},
    toast: (t) => avisos.push(t),
    beep: () => {},
    mpBroadcast: (m) => avisos.push(m),
  };
  const mk = (idx, netId, dist, extra) => Object.assign({
    idx, netId, dist, prevDist: dist - 1, x: 0, boost: 0, speed: 10,
    cans: 0, finished: false, human: false, remote: false,
    color: { name: 'R' + idx },
  }, extra || {});
  const api = new Function('ctx', `
    with (ctx) {
      ${puras}
      ${takenBy}
      ${collect}
      ${apply}
      return { canChargeForGap, canImpulseForCharge, canTakenBy, collectCans, applyCanTaken };
    }`)(ctx);
  return { ctx, api, mk, avisos };
}

// an. energia escala pela distância ao líder, com teto
{
  const { api } = cenario();
  assert.ok(Math.abs(api.canChargeForGap(0) - 0.15) < 1e-9, 'líder +15%');
  assert.ok(api.canChargeForGap(30) > 0.15 && api.canChargeForGap(30) < api.canChargeForGap(60), 'cresce atrás');
  assert.ok(api.canChargeForGap(60) < api.canChargeForGap(120), 'segue crescendo');
  assert.equal(api.canChargeForGap(120), 1, 'bem atrás: carga cheia');
  assert.equal(api.canChargeForGap(500), 1, 'teto em 100%');
  assert.equal(api.canChargeForGap(-10), api.canChargeForGap(0), 'gap negativo = líder');
  assert.ok(api.canImpulseForCharge(1) > api.canImpulseForCharge(0.15), 'impulso acompanha');
  assert.ok(api.canImpulseForCharge(1) <= 2.4, 'impulso com teto');
  console.log('an. energia escala pela distância ao líder, com teto: OK');
}

// ao. mesma lata coletável por vários corredores; ninguém coleta duas vezes
{
  const { ctx, api, mk } = cenario();
  const lider = mk(0, 'p1', 100, { human: true });
  const bot = mk(1, 'ai-3', 100);
  const remoto = mk(2, 'p2', 100, { remote: true });
  ctx.racers = [lider, bot, remoto];
  ctx.mp = { active: true, isHost: true, racerById: { p1: lider, 'ai-3': bot, p2: remoto } };
  api.collectCans();
  assert.equal(lider.cans, 1); assert.equal(bot.cans, 1); assert.equal(remoto.cans, 1);
  assert.ok(lider.boost > 0 && bot.boost > 0, 'carga aplicada localmente');
  assert.equal(remoto.boost, 0, 'remoto recebe no aparelho dele');
  api.collectCans(); // de novo no mesmo ponto: nada muda
  assert.equal(lider.cans, 1); assert.equal(bot.cans, 1); assert.equal(remoto.cans, 1);
  console.log('ao. lata por corredor, sem coleta dupla: OK');
}

// ap. quem está atrás recebe mais que o líder na mesma lata
{
  const { ctx, api, mk } = cenario();
  ctx.CANS[0].dist = 200;
  const lider = mk(0, 'p1', 200, { human: true });
  ctx.racers = [lider];
  api.collectCans();
  const cargaLider = lider.boost;
  const c2 = cenario();
  c2.ctx.CANS[0].dist = 200;
  const frente = c2.mk(0, 'p1', 320, { human: true }); // líder 120 m à frente, fora da lata
  const atras = c2.mk(1, 'ai-3', 200);
  c2.ctx.racers = [frente, atras];
  c2.api.collectCans();
  assert.ok(Math.abs(cargaLider - 0.15) < 1e-9, 'líder +15%');
  assert.equal(atras.boost, 1, '120 m atrás: carga cheia');
  assert.ok(atras.boost > cargaLider, 'atrás recebe mais');
  console.log('ap. atrás recebe mais energia que o líder: OK');
}

// aq. multiplayer: convidado aplica exatamente a carga do anfitrião, uma vez
{
  const { ctx, api, mk } = cenario();
  const eu = mk(0, 'p2', 90, { human: true });
  const amigo = mk(1, 'p1', 100, { remote: true });
  ctx.racers = [eu, amigo];
  ctx.mp = { active: true, isHost: false, racerById: { p2: eu, p1: amigo } };
  api.applyCanTaken(0, 'p1', 0.15, 0.47); // amigo pegou: lata continua
  assert.equal(amigo.cans, 1); assert.equal(eu.cans, 0);
  api.applyCanTaken(0, 'p2', 0.8, 2.0);   // minha coleta, valor do anfitrião
  assert.ok(Math.abs(eu.boost - 0.8) < 1e-9 && Math.abs(eu.speed - 12) < 1e-9);
  api.applyCanTaken(0, 'p2', 0.8, 2.0);   // repetido: ignorado
  assert.equal(eu.cans, 1);
  assert.ok(api.canTakenBy(ctx.CANS[0], eu) && api.canTakenBy(ctx.CANS[0], amigo),
    'os dois coletaram a mesma lata');
  console.log('aq. multiplayer consistente, uma vez por corredor: OK');
}

// ar. fiação: desenho translúcido e textos novos
{
  assert.ok(html.includes('faded: canTakenBy(cn, me)'), 'translúcida só para quem pegou');
  assert.ok(html.includes('ctx.globalAlpha = 0.28'), 'alpha da lata coletada');
  assert.ok(html.includes('elas não somem: cada corredor pega a mesma lata uma vez'), 'como jogar atualizado');
  assert.ok(!html.includes('quem passar primeiro leva'), 'regra antiga fora dos textos');
  console.log('ar. visual e textos da regra nova: OK');
}
console.log('energeticos.test.js: OK');
