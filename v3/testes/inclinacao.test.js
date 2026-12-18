'use strict';
/* Controle por inclinação: funções puras extraídas do index.html
   (conversão inclinação → direção, zona morta, neutro, limite,
   orientação da tela e padrão setinhas). Sem dependências. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'jogo', 'index.html'), 'utf8');
const ini = html.indexOf('  function tiltSteerFromAngle(angle, neutral) {');
const fim = html.indexOf('  var CONTROL_KEY', ini);
assert.ok(ini >= 0 && fim > ini, 'funções de inclinação encontradas no index.html');
const fonte = html.slice(ini, fim);
const { tiltSteerFromAngle, tiltAngleFromEvent, controlModeFromStored } = new Function(
  fonte + '\nreturn { tiltSteerFromAngle, tiltAngleFromEvent, controlModeFromStored };'
)();

// x. padrão setinhas: sem escolha salva ou valor inválido
{
  assert.equal(controlModeFromStored(null), 'setinhas');
  assert.equal(controlModeFromStored(undefined), 'setinhas');
  assert.equal(controlModeFromStored(''), 'setinhas');
  assert.equal(controlModeFromStored('setinhas'), 'setinhas');
  assert.equal(controlModeFromStored('qualquer'), 'setinhas');
  assert.equal(controlModeFromStored('inclinar'), 'inclinar');
  console.log('x. padrão setinhas sem escolha salva: OK');
}

// y. conversão: zona morta, proporcional, limite, neutro calibrado
{
  assert.equal(tiltSteerFromAngle(0, 0), 0);
  assert.equal(tiltSteerFromAngle(3, 0), 0, 'zona morta até 3°');
  assert.equal(tiltSteerFromAngle(-3, 0), 0);
  assert.ok(Math.abs(tiltSteerFromAngle(12.5, 0) - 0.5) < 1e-9, 'proporcional no meio');
  assert.ok(Math.abs(tiltSteerFromAngle(-12.5, 0) + 0.5) < 1e-9);
  assert.equal(tiltSteerFromAngle(22, 0), 1, 'virada máxima em 22°');
  assert.equal(tiltSteerFromAngle(60, 0), 1, 'limite: não passa de 1');
  assert.equal(tiltSteerFromAngle(-60, 0), -1);
  // neutro deslocado (calibração na largada)
  assert.equal(tiltSteerFromAngle(10, 10), 0);
  assert.ok(Math.abs(tiltSteerFromAngle(22.5, 10) - 0.5) < 1e-9);
  assert.ok(Math.abs(tiltSteerFromAngle(-2.5, 10) + 0.5) < 1e-9);
  console.log('y. zona morta, proporcional, limite e neutro: OK');
}

// z. orientação da tela e evento sem sensor
{
  const ev = (gamma, beta) => ({ gamma, beta });
  assert.equal(tiltAngleFromEvent(ev(10, 40), 0), 10, 'retrato usa gamma');
  assert.equal(tiltAngleFromEvent(ev(10, 40), 180), -10, 'retrato invertido inverte');
  assert.equal(tiltAngleFromEvent(ev(10, -30), 90), 30, 'paisagem 90 usa -beta');
  assert.equal(tiltAngleFromEvent(ev(10, 30), 270), 30, 'paisagem 270 usa beta');
  assert.equal(tiltAngleFromEvent(ev(null, null), 0), null, 'sem sensor');
  assert.equal(tiltAngleFromEvent({}, 0), null);
  assert.equal(tiltAngleFromEvent(null, 0), null);
  assert.equal(tiltAngleFromEvent(ev(null, 20), 0), null, 'retrato sem gamma');
  console.log('z. orientação da tela e evento sem sensor: OK');
}
