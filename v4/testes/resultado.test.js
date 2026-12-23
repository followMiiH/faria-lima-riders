'use strict';
/* Cena de resultado (buildResultScene) extraída do index.html e
   executada com stubs: cobre a sala online com vários jogadores
   reais (todos aparecem para todos), vencedor bot e os modos
   locais inalterados. Sem dependências. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'jogo', 'index.html'), 'utf8');
const ini = html.indexOf('  function buildResultScene(order, pos) {');
const fim = html.indexOf('  function drawTrophy', ini);
assert.ok(ini >= 0 && fim > ini, 'buildResultScene encontrada no index.html');
const fonte = html.slice(ini, fim);

const montar = new Function(`
  var racers = [], mp = { active: false }, mode = 1, gameMode = 'corrida';
  var animTime = 0, resultScene = null, ordemAtual = [];
  function positionOf(r) { return ordemAtual.indexOf(r) + 1; }
  ${fonte}
  return function (cenario) {
    racers = cenario.racers; mp = cenario.mp; mode = cenario.mode;
    gameMode = cenario.gameMode || 'corrida'; ordemAtual = cenario.order;
    buildResultScene(cenario.order, cenario.pos);
    return resultScene;
  };
`)();

function corredor(nome, tipo) {
  return {
    color: { name: nome },
    human: tipo === 'eu' || tipo === 'local2',
    remote: tipo === 'amigo',
    playerIndex: tipo === 'local2' ? 1 : 0,
  };
}

// s. online, 4 jogadores reais, vencedor é um amigo: todos aparecem
{
  const eu = corredor('Manu', 'eu');
  const ana = corredor('Ana', 'amigo');
  const bob = corredor('Bob', 'amigo');
  const cida = corredor('Cida', 'amigo');
  const bot1 = corredor('Bot1', 'bot');
  const bot2 = corredor('Bot2', 'bot');
  const order = [ana, bot1, eu, bob, cida, bot2];
  const cena = montar({ racers: order, order, pos: 3, mode: 1, mp: { active: true } });
  assert.equal(cena.actors.length, 4, 'só os 4 reais, bots fora');
  assert.deepEqual(cena.actors.map(a => a.r.color.name), ['Ana', 'Manu', 'Bob', 'Cida']);
  assert.equal(cena.actors[0].mood, 'win');
  assert.ok(cena.actors.slice(1).every(a => a.mood === 'sad'));
  assert.deepEqual(cena.actors.map(a => a.label),
    ['Ana — 1º', 'Manu · você — 3º', 'Bob — 4º', 'Cida — 5º']);
  assert.equal(cena.actors.filter(a => a.label.includes('você')).length, 1);
  assert.equal(cena.confetti, true);
  assert.equal(cena.mood, 'win');
  const xs = cena.actors.map(a => a.x);
  assert.ok(xs.every((x, i) => x > 0 && x < 1 && (i === 0 || x > xs[i - 1])), 'x crescente sem sobreposição');
  console.log('s. resultado online com 4 reais e vencedor real: OK');
}

// t. online, vencedor bot: bot comemorando + todos os reais
{
  const eu = corredor('Manu', 'eu');
  const ana = corredor('Ana', 'amigo');
  const bob = corredor('Bob', 'amigo');
  const bot1 = corredor('Bot1', 'bot');
  const bot2 = corredor('Bot2', 'bot');
  const order = [bot1, eu, ana, bot2, bob];
  const cena = montar({ racers: order, order, pos: 2, mode: 1, mp: { active: true } });
  assert.equal(cena.actors.length, 4, 'bot vencedor + 3 reais');
  assert.deepEqual(cena.actors.map(a => a.r.color.name), ['Bot1', 'Manu', 'Ana', 'Bob']);
  assert.equal(cena.actors[0].mood, 'win');
  assert.deepEqual(cena.actors.map(a => a.label),
    ['Bot1 — 1º', 'Manu · você — 2º', 'Ana — 3º', 'Bob — 5º']);
  assert.equal(cena.confetti, false);
  assert.equal(cena.mood, 'sad');
  console.log('t. resultado online com vencedor bot: OK');
}

// u. online, sala cheia com 6 reais: ninguém escondido, rótulos em 2 fileiras
{
  const nomes = ['Manu', 'Ana', 'Bob', 'Cida', 'Davi', 'Eva'];
  const todos = nomes.map((n, i) => corredor(n, i === 0 ? 'eu' : 'amigo'));
  const order = [todos[3], todos[0], todos[5], todos[1], todos[4], todos[2]];
  const cena = montar({ racers: todos, order, pos: 2, mode: 1, mp: { active: true } });
  assert.equal(cena.actors.length, 6);
  assert.deepEqual(cena.actors.map(a => a.label), [
    'Cida — 1º', 'Manu · você — 2º', 'Eva — 3º',
    'Ana — 4º', 'Davi — 5º', 'Bob — 6º',
  ]);
  assert.deepEqual(cena.actors.map(a => a.labelRow), [0, 1, 0, 1, 0, 1]);
  const xs = cena.actors.map(a => a.x);
  assert.ok(xs.every((x, i) => i === 0 || x - xs[i - 1] >= 1 / 6 - 1e-9));
  console.log('u. resultado online com 6 reais: OK');
}

// v. solo inalterado: vencedor + eu; e vitória solo só eu comemorando
{
  const eu = corredor('Manu', 'eu');
  const bot1 = corredor('Bot1', 'bot');
  const bot2 = corredor('Bot2', 'bot');
  let cena = montar({ racers: [eu, bot1, bot2], order: [bot1, eu, bot2], pos: 2, mode: 1, mp: { active: false } });
  assert.deepEqual(cena.actors.map(a => a.r.color.name), ['Bot1', 'Manu']);
  cena = montar({ racers: [eu, bot1, bot2], order: [eu, bot1, bot2], pos: 1, mode: 1, mp: { active: false } });
  assert.equal(cena.actors.length, 1);
  assert.equal(cena.actors[0].mood, 'win');
  console.log('v. resultado solo inalterado: OK');
}

// w. 2 jogadores locais inalterado
{
  const eu = corredor('Manu', 'eu');
  const parceiro = corredor('Rubens', 'local2');
  const bot1 = corredor('Bot1', 'bot');
  const order = [bot1, eu, parceiro];
  const cena = montar({ racers: order, order, pos: 2, mode: 2, mp: { active: false } });
  assert.deepEqual(cena.actors.map(a => a.label),
    ['Bot1 — 1º', 'Manu · J1 — 2º', 'Rubens · J2 — 3º']);
  console.log('w. resultado 2 jogadores locais inalterado: OK');
}

// bu. coluna TEMPO / DISTÂNCIA: tempo de quem terminou, metros (mt)
// atrás explícitos de quem não terminou, saiu da sala
{
  const iniG = html.indexOf('  function resultGapLabel(r, track, fmt) {');
  const fimG = html.indexOf('\n  }', iniG);
  assert.ok(iniG >= 0 && fimG > iniG, 'resultGapLabel encontrada no index.html');
  const resultGapLabel = new Function(html.slice(iniG, fimG + 4) + '\nreturn resultGapLabel;')();
  const fmt = s => Math.floor(s / 60) + ':' + (s % 60).toFixed(1).padStart(4, '0');
  assert.equal(resultGapLabel({ finished: true, finishTime: 71.2, dist: 1000 }, 1000, fmt), '1:11.2');
  assert.equal(resultGapLabel({ finished: false, dist: 968 }, 1000, fmt), '+32 mt');
  assert.equal(resultGapLabel({ finished: false, dist: 925.4 }, 1000, fmt), '+75 mt');
  assert.equal(resultGapLabel({ finished: false, dist: -50 }, 1000, fmt), '+1000 mt');
  assert.equal(resultGapLabel({ left: true, finished: false, dist: 500 }, 1000, fmt), 'saiu da sala');
  assert.ok(html.includes('<th>TEMPO / DISTÂNCIA</th>'), 'cabeçalho claro na tabela de resultado');
  assert.ok(!html.includes('Math.round(TRACK - r.dist))) + " m"'), 'sem o rótulo ambíguo antigo');
  console.log('bu. resultado: tempo × metros atrás sem ambiguidade: OK');
}

console.log('resultado.test.js: todos os cenários OK');
