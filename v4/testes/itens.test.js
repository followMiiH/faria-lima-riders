'use strict';
/* Itens estilo kart (V4-03): caixa por posição, banana que faz
   escorregar, capacete arremessado, foguete imune e multiplayer
   consistente. Funções reais extraídas do index.html. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'jogo', 'index.html'), 'utf8');
const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
function extrai(inicio, fim) {
  const ini = html.indexOf(inicio);
  const end = html.indexOf(fim, ini);
  assert.ok(ini >= 0 && end > ini, 'trecho encontrado: ' + inicio);
  return html.slice(ini, end);
}
const takenBy = extrai('  function canKeyOf', '  /* Foguete invulnerável');
const puras = extrai('  var BOX_RESPAWN', '  var CAN_RADIUS');
const fluxo = extrai('  function collectItemBoxes() {', '  function separateRacers(dt) {');
const apply = extrai('  function applyItemBoxTaken(', '  /* --- corrida sincronizada --- */');

function cenario() {
  const avisos = [];
  const ctx = {
    RACER_DEPTH: 0.5,
    ITEM_BOXES: [{ dist: 150, x: 0, seed: 1, respawnT: 0 },
                 { dist: 330, x: 0.5, seed: 2, respawnT: 0 }],
    bananas: [], helmets: [], itemSeq: 0,
    racers: [], mp: { active: false, isHost: true, racerById: {} },
    state: 'racing',
    lateralAtDist: (r) => r.x,
    positionOf: (r) => ctx.racers.slice()
      .sort((a, b) => b.dist - a.dist).indexOf(r) + 1,
    spawnParticles: () => {},
    toast: (t) => avisos.push(t),
    beep: () => {},
    updateItemButton: () => {},
    mpBroadcast: (m) => avisos.push(m),
    mpSend: (m) => avisos.push(m),
  };
  const mk = (idx, netId, dist, extra) => Object.assign({
    idx, netId, dist, prevDist: dist - 1, x: 0, prevX: 0, speed: 12,
    rocketT: 0, spinT: 0, jumpY: 0, heldItem: null, itemHeldT: 0,
    itemReqT: 0, itemHits: 0, finished: false, human: false,
    remote: false, puppet: false, drifting: false, driftCharge: 0,
    styleChain: 0, styleTimer: 0, flash: 0, color: { name: 'R' + idx },
  }, extra || {});
  const api = new Function('ctx', `
    with (ctx) {
      ${takenBy}
      ${puras}
      ${fluxo}
      ${apply}
      return { itemForPosition, applyItemHit, bananaContact, stepHelmet,
               collectItemBoxes, requestUseItem, hostUseItem, updateItems,
               applyItemBoxTaken, applyItemUse, applyItemHitMsg,
               BOX_RESPAWN, SPIN_TIME, HELMET_RANGE };
    }`)(ctx);
  return { ctx, api, mk, avisos };
}

// ax. item por posição: metade da frente banana, metade de trás capacete
{
  const { api } = cenario();
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((p) => api.itemForPosition(p, 6)),
    ['banana', 'banana', 'banana', 'capacete', 'capacete', 'capacete']);
  assert.equal(api.itemForPosition(1, 2), 'banana');
  assert.equal(api.itemForPosition(2, 2), 'capacete');
  assert.equal(api.itemForPosition(2, 4), 'banana');
  assert.equal(api.itemForPosition(3, 4), 'capacete');
  console.log('ax. item por posição (frente banana, trás capacete): OK');
}

// ay. efeito do acerto e foguete imune
{
  const { api, mk } = cenario();
  const r = mk(0, 'p1', 100);
  assert.equal(api.applyItemHit(r, 'banana'), true);
  assert.ok(Math.abs(r.speed - 12 * 0.38) < 1e-9, 'escorregão corta a velocidade');
  assert.equal(r.spinT, api.SPIN_TIME);
  assert.equal(api.applyItemHit(r, 'capacete'), false, 'sem acerto em cadeia rodopiando');
  const rk = mk(1, 'p2', 100, { rocketT: 5 });
  assert.equal(api.applyItemHit(rk, 'banana'), false, 'foguete imune à banana');
  assert.equal(api.applyItemHit(rk, 'capacete'), false, 'foguete imune ao capacete');
  assert.equal(rk.speed, 12, 'foguete não perde velocidade');
  const c = mk(2, 'p3', 100);
  assert.equal(api.applyItemHit(c, 'capacete'), true);
  assert.ok(Math.abs(c.speed - 12 * 0.45) < 1e-9);
  console.log('ay. escorregão/capacetada e foguete imune: OK');
}

// az. contato justo com a casca: encosta, desvia, pula, dono com graça
{
  const { api, mk } = cenario();
  const b = { id: 1, dist: 100, x: 0, life: 25, grace: 0, ownerKey: 'p9' };
  assert.equal(api.bananaContact(mk(0, 'p1', 100.2), b), true, 'passou por cima');
  assert.equal(api.bananaContact(mk(0, 'p1', 100.2, { x: 0.9, prevX: 0.9 }), b),
    false, 'desviou: sempre há rota');
  assert.equal(api.bananaContact(mk(0, 'p1', 100.2, { jumpY: 0.5 }), b),
    false, 'pulou por cima');
  assert.equal(api.bananaContact(mk(0, 'p1', 100.2, { rocketT: 3 }), b),
    false, 'foguete atravessa');
  const dono = mk(0, 'p9', 100.2);
  assert.equal(api.bananaContact(dono, Object.assign({}, b, { grace: 0.5 })),
    false, 'dono com graça ao soltar');
  assert.equal(api.bananaContact(mk(0, 'p1', 90), b), false, 'ainda não chegou');
  console.log('az. contato justo com a banana: OK');
}

// ba. capacete voando: acerta o primeiro, erra e some, foguete atravessa
{
  const { api, mk } = cenario();
  const dono = mk(0, 'p1', 100);
  const frente = mk(1, 'p2', 115);
  const longe = mk(2, 'p3', 130);
  const h = { id: 1, dist: 101.6, x: 0, speed: 24, travelled: 0, ownerKey: 'p1' };
  let hit = null;
  for (let i = 0; i < 40 && !hit; i++) hit = api.stepHelmet(h, 0.05, [dono, frente, longe]);
  assert.equal(hit, frente, 'acerta o jogador da frente');
  const h2 = { id: 2, dist: 101.6, x: 1.2, speed: 24, travelled: 0, ownerKey: 'p1' };
  hit = null;
  for (let i = 0; i < 80 && !h2.dead; i++) hit = api.stepHelmet(h2, 0.05, [dono, frente]);
  assert.equal(hit, null, 'desalinhado erra');
  assert.equal(h2.dead, true, 'some no fim do alcance');
  const foguete = mk(3, 'p4', 110, { rocketT: 5 });
  const h3 = { id: 3, dist: 101.6, x: 0, speed: 24, travelled: 0, ownerKey: 'p1' };
  hit = null;
  for (let i = 0; i < 40 && !hit; i++) hit = api.stepHelmet(h3, 0.05, [dono, foguete, frente]);
  assert.equal(hit, frente, 'atravessa o foguete e acerta o seguinte');
  console.log('ba. capacete acerta, erra e respeita o foguete: OK');
}

// bb. coleta da caixa por posição, um item por vez, respawn, aviso à sala
{
  const { ctx, api, mk, avisos } = cenario();
  ctx.mp = { active: true, isHost: true, racerById: {} };
  const lider = mk(0, 'p1', 150.2, { human: true });
  const ultimo = mk(1, 'p2', 149.8, { x: 0.2, prevX: 0.2 });
  const meio1 = mk(2, 'ai-1', 140), meio2 = mk(3, 'ai-2', 130);
  const tras1 = mk(4, 'ai-3', 120), tras2 = mk(5, 'ai-4', 110);
  ctx.racers = [lider, ultimo, meio1, meio2, tras1, tras2];
  api.collectItemBoxes();
  assert.equal(lider.heldItem, 'banana', 'líder recebe banana');
  assert.equal(ctx.ITEM_BOXES[0].respawnT, api.BOX_RESPAWN, 'caixa some e reaparece');
  const msg = avisos.find((a) => a && a.t === 'itembox');
  assert.ok(msg && msg.winner === 'p1' && msg.item === 'banana', 'sala avisada');
  // quem já guarda item não pega outra caixa
  lider.dist = 330.2; lider.prevDist = 329.2; lider.x = 0.5; lider.prevX = 0.5;
  api.collectItemBoxes();
  assert.equal(ctx.ITEM_BOXES[1].respawnT, 0, 'caixa intacta para quem já tem item');
  // último colocado recebe capacete
  ctx.ITEM_BOXES[0].respawnT = 0;
  ultimo.dist = 150.2; ultimo.prevDist = 149.2;
  lider.dist = 400; meio1.dist = 390; meio2.dist = 380; tras1.dist = 370; tras2.dist = 360;
  api.collectItemBoxes();
  assert.equal(ultimo.heldItem, 'capacete', 'último recebe capacete');
  // convidado não decide coleta
  const c2 = cenario();
  c2.ctx.mp = { active: true, isHost: false, racerById: {} };
  const g = c2.mk(0, 'p2', 150.2, { human: true });
  c2.ctx.racers = [g];
  c2.api.collectItemBoxes();
  assert.equal(g.heldItem, null, 'convidado espera o anfitrião');
  console.log('bb. coleta por posição, um por vez, respawn: OK');
}

// bc. uso: banana atrás, capacete para a frente, convidado pede ao anfitrião
{
  const { ctx, api, mk, avisos } = cenario();
  const r = mk(0, 'p1', 200, { human: true, heldItem: 'banana' });
  ctx.racers = [r];
  assert.equal(api.requestUseItem(r), true);
  assert.equal(r.heldItem, null);
  assert.equal(ctx.bananas.length, 1);
  assert.ok(ctx.bananas[0].dist < r.dist, 'banana soltada atrás');
  r.heldItem = 'capacete';
  assert.equal(api.requestUseItem(r), true);
  assert.equal(ctx.helmets.length, 1);
  assert.ok(ctx.helmets[0].dist > r.dist && ctx.helmets[0].speed >= 23,
    'capacete voa para a frente');
  assert.equal(api.requestUseItem(r), false, 'sem item, sem uso');
  // convidado: pede, item só sai na confirmação do anfitrião
  const c2 = cenario();
  c2.ctx.mp = { active: true, isHost: false, racerById: {} };
  const g = c2.mk(0, 'p2', 200, { human: true, heldItem: 'banana' });
  c2.ctx.racers = [g];
  assert.equal(c2.api.requestUseItem(g), true);
  assert.equal(g.heldItem, 'banana', 'aguarda confirmação');
  assert.ok(c2.avisos.some((a) => a && a.t === 'itemreq'), 'pedido enviado');
  assert.equal(c2.ctx.bananas.length, 0, 'nada nasce sem o anfitrião');
  // anfitrião valida o pedido do convidado e avisa a sala
  const c3 = cenario();
  c3.ctx.mp = { active: true, isHost: true, racerById: {} };
  const remoto = c3.mk(1, 'p2', 200, { remote: true, heldItem: 'capacete' });
  c3.ctx.racers = [remoto];
  assert.equal(c3.api.hostUseItem(remoto), true);
  const use = c3.avisos.find((a) => a && a.t === 'itemuse');
  assert.ok(use && use.who === 'p2' && use.item === 'capacete', 'uso confirmado à sala');
  console.log('bc. uso da banana/capacete e pedido do convidado: OK');
}

// bd. acertos em cena decididos pelo anfitrião e avisados à sala
{
  const { ctx, api, mk, avisos } = cenario();
  ctx.mp = { active: true, isHost: true, racerById: {} };
  const bot = mk(0, 'ai-1', 100.2);
  const amigo = mk(1, 'p2', 100.2, { remote: true });
  ctx.racers = [bot, amigo];
  ctx.bananas = [{ id: 7, dist: 100, x: 0, life: 25, grace: 0, ownerKey: 'p1' }];
  api.updateItems(0.016);
  assert.equal(ctx.bananas.length, 0, 'banana some ao atingir');
  assert.ok(bot.speed < 12 && bot.spinT > 0, 'bot escorrega');
  assert.ok(avisos.some((a) => a && a.t === 'itemhit' && a.victim === 'ai-1'),
    'acerto avisado');
  ctx.bananas = [{ id: 8, dist: 100, x: 0, life: 25, grace: 0, ownerKey: 'p1' }];
  bot.dist = 90; bot.prevDist = 89;
  api.updateItems(0.016);
  assert.ok(amigo.spinT > 0, 'amigo rodopia na tela do anfitrião');
  assert.ok(avisos.some((a) => a && a.t === 'itemhit' && a.victim === 'p2'),
    'vítima remota avisada para aplicar no aparelho dela');
  // capacete em cena acerta; banana velha expira
  const alvo = mk(2, 'ai-2', 130);
  ctx.racers = [alvo];
  ctx.helmets = [{ id: 9, dist: 128, x: 0, speed: 24, travelled: 0, ownerKey: 'p1' }];
  api.updateItems(0.1);
  assert.equal(ctx.helmets.length, 0);
  assert.ok(alvo.speed < 12, 'capacete em cena acerta');
  ctx.bananas = [{ id: 10, dist: 50, x: 0, life: 0.01, grace: 0, ownerKey: 'p1' }];
  api.updateItems(0.05);
  assert.equal(ctx.bananas.length, 0, 'banana expira sozinha');
  console.log('bd. acertos em cena e expiração: OK');
}

// be. convidado aplica caixa/uso/acerto iguais; fiação botão/tecla/servidor
{
  const { ctx, api, mk } = cenario();
  const eu = mk(0, 'p2', 180, { human: true });
  ctx.mp = { active: true, isHost: false, racerById: { p2: eu } };
  ctx.racers = [eu];
  api.applyItemBoxTaken(0, 'p2', 'capacete');
  assert.equal(eu.heldItem, 'capacete');
  assert.equal(ctx.ITEM_BOXES[0].respawnT, api.BOX_RESPAWN);
  api.applyItemUse({ seq: 5, who: 'p2', item: 'capacete', dist: 181.6, x: 0, speed: 24 });
  assert.equal(eu.heldItem, null);
  assert.equal(ctx.helmets.length, 1, 'capacete nasce igual no convidado');
  api.applyItemUse({ seq: 5, who: 'p2', item: 'capacete', dist: 181.6, x: 0, speed: 24 });
  assert.equal(ctx.helmets.length, 1, 'uso repetido não duplica');
  ctx.bananas = [{ id: 6, dist: 175, x: 0, life: 25, grace: 0, ownerKey: 'p1' }];
  api.applyItemHitMsg({ kind: 'banana', victim: 'p2', banana: 6 });
  assert.equal(ctx.bananas.length, 0, 'banana removida no acerto');
  assert.ok(eu.speed < 12 && eu.spinT > 0, 'vítima aplica o escorregão');
  assert.ok(html.includes('id="t-item"'), 'botão de item na tela');
  assert.ok(html.includes('keys.KeyQ'), 'tecla de item no computador');
  assert.ok(html.includes('Caixas de item'), 'Como jogar atualizado');
  assert.ok(server.includes("'itemreq'") && server.includes('itemEvents'),
    'servidor repassa eventos de item com dedupe');
  console.log('be. multiplayer consistente e fiação: OK');
}

console.log('\nTodos os testes de itens passaram.');
