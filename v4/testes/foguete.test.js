'use strict';
/* Foguete invulnerável (V4-02/V4-04): três especiais por
   corrida, consumidos ao serem pegos, no máximo um por pessoa,
   guardado para usar quando quiser (botão 🚀/tecla R), 10 s sem
   colidir e multiplayer consistente. Funções reais extraídas do
   index.html. Sem dependências. */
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
    RACER_DEPTH: 0.5, TRACK: 1000,
    ROCKETS: [{ dist: 300, x: 0, seed: 1, taken: false },
              { dist: 560, x: 0.5, seed: 2, taken: false },
              { dist: 820, x: 0, seed: 3, taken: false }],
    racers: [], mp: { active: false, isHost: true, racerById: {} },
    state: 'racing',
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    lateralAtDist: (r) => r.x,
    spawnParticles: () => {},
    toast: (t) => avisos.push(t),
    beep: () => {},
    mpBroadcast: (m) => avisos.push(m),
    mpSend: (m) => avisos.push(m),
    updateItemButton: () => {},
    updateRocketButton: () => {},
  };
  const mk = (idx, netId, dist, extra) => Object.assign({
    idx, netId, dist, prevDist: dist - 1, x: 0, speed: 12,
    rocketT: 0, rockets: 0, rocketHeld: false, rocketTaken: false,
    rocketHeldT: 0, rocketReqT: 0, finished: false, human: false,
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
               separateRacers, applyRocketTaken, applyRocketUse,
               requestUseRocket, hostUseRocket, rocketUseWorthIt,
               ROCKET_TIME };
    }`)(ctx);
  return { ctx, api, mk, avisos };
}

// as. ativação de 10 s, contagem e pouso suave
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
  api.tickRocket(r, 8.6);
  assert.ok(api.rocketFloatK(r) < 1 && api.rocketFloatK(r) > 0, 'descendo no pouso');
  assert.equal(api.tickRocket(r, 0.4), true, 'acabou: pouso');
  assert.equal(r.rocketT, 0);
  assert.equal(api.rocketFloatK(r), 0, 'de volta ao veículo normal');
  assert.equal(api.tickRocket(r, 1), false, 'sem efeito, sem evento');
  console.log('as. ativação, 10 s e pouso: OK');
}

// at. especial consumido: some para todos, guarda sem ativar
{
  const { ctx, api, mk, avisos } = cenario();
  const eu = mk(0, 'p1', 300, { human: true });
  const bot = mk(1, 'ai-2', 300);
  const amigo = mk(2, 'p2', 300, { remote: true });
  ctx.racers = [eu, bot, amigo];
  ctx.mp = { active: true, isHost: true, racerById: {} };
  api.collectRockets();
  assert.equal(ctx.ROCKETS[0].taken, true, 'item consumido');
  assert.equal(eu.rocketHeld, true, 'primeiro a passar guarda');
  assert.equal(eu.rocketT, 0, 'guardar não ativa');
  assert.equal(bot.rocketHeld, false, 'consumido: bot não pega o mesmo');
  assert.equal(amigo.rocketHeld, false, 'consumido: amigo não pega o mesmo');
  assert.equal(avisos.filter((a) => a && a.t === 'rocket').length, 1,
    'anfitrião avisa a sala uma vez');
  console.log('at. consumido ao pegar, guardado sem ativar: OK');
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

// av. multiplayer: coleta consome p/ todos, uso confirmado pelo anfitrião
{
  const { ctx, api, mk, avisos } = cenario();
  const eu = mk(0, 'p2', 290, { human: true });
  const amigo = mk(1, 'p1', 300, { remote: true, puppet: true });
  ctx.racers = [eu, amigo];
  ctx.mp = { active: true, isHost: false, racerById: { p2: eu, p1: amigo } };
  api.applyRocketTaken(0, 'p1');
  assert.equal(ctx.ROCKETS[0].taken, true, 'some para todos');
  assert.equal(amigo.rocketHeld, true, 'amigo guardou');
  assert.equal(amigo.rocketT, 0, 'não ativou na coleta');
  api.applyRocketTaken(0, 'p2');
  assert.equal(eu.rocketHeld, false, 'consumido: eu não pego o mesmo');
  api.applyRocketTaken(1, 'p2');
  assert.equal(eu.rocketHeld, true, 'outro especial, eu guardo');
  // convidado pede; só ativa na confirmação do anfitrião
  assert.equal(api.requestUseRocket(eu), true, 'pedido enviado');
  assert.ok(avisos.some((a) => a && a.t === 'rocketreq'), 'rocketreq ao anfitrião');
  assert.equal(eu.rocketT, 0, 'sem ativar antes da confirmação');
  api.applyRocketUse('p2');
  assert.equal(eu.rocketT, 10, 'ativou na confirmação');
  assert.equal(eu.rocketHeld, false, 'especial gasto');
  assert.ok(html.includes('rk: Math.round((r.rocketT || 0) * 10) / 10'),
    'tempo restante viaja no estado de rede');
  assert.ok(html.includes('ri: r.rocketHeld ? 1 : 0'),
    'guardado viaja no estado de rede');
  assert.ok(html.includes('r.rocketT = Math.max(0, (r.net.rk || 0) - age)'),
    'puppet reflete o relógio do foguete');
  console.log('av. multiplayer consistente: OK');
}

// aw. item raro, desenho, contagem e textos
{
  assert.ok(html.includes('[300, 560, 820].forEach'), 'três itens por corrida');
  assert.ok(html.includes('function drawRocketItem('), 'item desenhado distinto');
  assert.ok(html.includes('kind: "rocketitem"'), 'item na cena');
  assert.ok(html.includes('if (rk.taken) return; // consumido: some para todos'),
    'consumido não desenha');
  assert.ok(html.includes('"FOGUETE " + r.rocketT.toFixed(1)'), 'contagem no HUD');
  assert.ok(html.includes('cada pessoa pega no máximo um por corrida'),
    'como jogar atualizado');
  assert.ok(html.includes('collectRockets(); // especial raro'), 'coleta no loop');
  console.log('aw. item raro, visual, contagem e textos: OK');
}

// bf. um por pessoa: quem já pegou (guardado ou usado) não pega outro
{
  const { ctx, api, mk } = cenario();
  const eu = mk(0, 'p1', 300, { human: true });
  const bot = mk(1, 'ai-2', 300);
  ctx.racers = [eu, bot];
  api.collectRockets();
  assert.equal(eu.rocketHeld, true);
  // eu uso o meu e passo pelo segundo especial: não coleta
  assert.equal(api.requestUseRocket(eu), true);
  assert.equal(eu.rocketT, 10, 'botão/tecla ativa os 10 s');
  eu.dist = 560; eu.prevDist = 559; eu.x = 0.5;
  api.collectRockets();
  assert.equal(ctx.ROCKETS[1].taken, false, 'segundo especial fica na pista');
  assert.equal(eu.rocketHeld, false, 'quem já usou não guarda outro');
  // bot, que ainda não pegou, coleta esse segundo
  bot.dist = 560; bot.prevDist = 559; bot.x = 0.5;
  api.collectRockets();
  assert.equal(bot.rocketHeld, true, 'bot guarda o dele');
  assert.equal(bot.rocketT, 0, 'bot também guarda sem ativar');
  console.log('bf. máximo um por pessoa, reais e bots: OK');
}

// bg. botão próprio ao lado do item + tecla R (E já é pulo)
{
  assert.ok(html.includes('id="t-rocket"'), 'botão do especial existe');
  const cluster = html.slice(html.indexOf('item-cluster'), html.indexOf('id="t-brake"'));
  assert.ok(cluster.includes('id="t-item"') && cluster.includes('id="t-rocket"'),
    'botão do especial ao lado do botão de item');
  assert.ok(html.includes('requestUseRocket(racers[0])'), 'toque usa o especial');
  assert.ok(html.includes('rocket: keys.KeyR'), 'tecla R usa o especial');
  assert.ok(html.includes('has-rocket'), 'dourado quando guardado');
  assert.ok(html.includes('Especial guardado! Toque em 🚀 quando quiser'),
    'aviso ao guardar');
  console.log('bg. botão do especial e tecla: OK');
}

// bh. bots usam com critério; sem especial, não usa
{
  const { api, mk } = cenario();
  const bot = mk(1, 'ai-2', 500, { rocketHeld: true, rocketTaken: true });
  assert.equal(api.rocketUseWorthIt(bot, 510, 0), false, 'trecho limpo e perto: guarda');
  assert.equal(api.rocketUseWorthIt(bot, 510, 3), true, 'trecho sujo: usa');
  assert.equal(api.rocketUseWorthIt(bot, 560, 0), true, 'bem atrás: usa');
  assert.equal(api.rocketUseWorthIt(mk(2, 'ai-3', 880,
    { rocketHeld: true, rocketTaken: true }), 890, 0), true, 'reta final: usa');
  const sem = mk(3, 'ai-4', 500);
  assert.equal(api.rocketUseWorthIt(sem, 600, 5), false, 'sem especial, nada');
  assert.ok(html.includes('rocketUseWorthIt(r, leaderD, threats)'),
    'IA decide pelo critério');
  assert.ok(html.includes('!r.rocketTaken'), 'IA só busca se ainda não pegou');
  console.log('bh. bots guardam e usam com critério: OK');
}

// bi. anfitrião confirma uso de convidado e avisa a sala
{
  const { ctx, api, mk, avisos } = cenario();
  const amigo = mk(1, 'p2', 400, { remote: true, rocketHeld: true, rocketTaken: true });
  ctx.racers = [mk(0, 'p1', 400, { human: true }), amigo];
  ctx.mp = { active: true, isHost: true, racerById: { p2: amigo } };
  assert.equal(api.hostUseRocket(amigo), true);
  assert.equal(amigo.rocketT, 10, 'amigo de foguete');
  assert.equal(amigo.rocketHeld, false);
  assert.ok(avisos.some((a) => a && a.t === 'rocketuse' && a.who === 'p2'),
    'sala avisada da ativação');
  assert.equal(api.hostUseRocket(amigo), false, 'sem guardado, sem reuso');
  console.log('bi. ativação confirmada pelo anfitrião: OK');
}
console.log('foguete.test.js: OK');
