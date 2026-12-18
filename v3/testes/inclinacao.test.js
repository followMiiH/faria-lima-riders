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
const { tiltSteerFromAngle, tiltAngleFromEvent, controlModeFromStored,
        normalizeScreenAngle, hasOrientationChanged,
        tiltCalibOnRotate, tiltCalibOnSettled } = new Function(
  fonte + '\nreturn { tiltSteerFromAngle, tiltAngleFromEvent, controlModeFromStored,' +
          ' normalizeScreenAngle, hasOrientationChanged,' +
          ' tiltCalibOnRotate, tiltCalibOnSettled };'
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
  // Sinal em paisagem (V3-03, simulação física): inclinar a borda
  // direita para baixo aumenta beta a 90° e diminui beta a 270°.
  assert.equal(tiltAngleFromEvent(ev(10, 30), 90), 30, 'paisagem 90: beta+ é direita');
  assert.equal(tiltAngleFromEvent(ev(10, -30), 90), -30, 'paisagem 90: beta- é esquerda');
  assert.equal(tiltAngleFromEvent(ev(10, -30), 270), 30, 'paisagem 270: beta- é direita');
  assert.equal(tiltAngleFromEvent(ev(10, 30), 270), -30, 'paisagem 270: beta+ é esquerda');
  assert.equal(tiltAngleFromEvent(ev(null, null), 0), null, 'sem sensor');
  assert.equal(tiltAngleFromEvent({}, 0), null);
  assert.equal(tiltAngleFromEvent(null, 0), null);
  assert.equal(tiltAngleFromEvent(ev(null, 20), 0), null, 'retrato sem gamma');
  console.log('z. orientação da tela e evento sem sensor: OK');
}

// ad. paisagem proporcional nos dois lados, a partir do neutro deitado
{
  const ev = (gamma, beta) => ({ gamma, beta });
  // 90°: neutro beta=0; inclinar p/ direita beta sobe, p/ esquerda desce
  assert.ok(tiltSteerFromAngle(tiltAngleFromEvent(ev(-45, 14), 90), 0) > 0.4, '90 direita vira p/ direita');
  assert.ok(tiltSteerFromAngle(tiltAngleFromEvent(ev(-45, -14), 90), 0) < -0.4, '90 esquerda vira p/ esquerda');
  // 270°: neutro beta=0; inclinar p/ direita beta desce
  assert.ok(tiltSteerFromAngle(tiltAngleFromEvent(ev(45, -14), 270), 0) > 0.4, '270 direita vira p/ direita');
  assert.ok(tiltSteerFromAngle(tiltAngleFromEvent(ev(45, 14), 270), 0) < -0.4, '270 esquerda vira p/ esquerda');
  assert.equal(normalizeScreenAngle(-90), 270);
  assert.equal(normalizeScreenAngle(450), 90);
  console.log('ad. paisagem proporcional nos dois lados: OK');
}

// ae. calibração na transição: não captura no meio da rotação
{
  assert.equal(hasOrientationChanged(0, 90), true);
  assert.equal(hasOrientationChanged(90, 90), false);
  let st = { screenAngle: 0, settled: true, calibrateNext: true, steer: 0.5 };
  st = tiltCalibOnRotate(st, 90); // largada forçou paisagem, tela girando
  assert.equal(st.screenAngle, 90);
  assert.equal(st.settled, false, 'girando: não captura neutro');
  assert.equal(st.calibrateNext, false);
  assert.equal(st.steer, 0, 'girando: direção zerada');
  const igual = tiltCalibOnRotate(st, 90);
  assert.equal(igual, st, 'sem nova troca, estado não muda');
  st = tiltCalibOnSettled(st); // debounce: tela assentou deitada
  assert.equal(st.settled, true);
  assert.equal(st.calibrateNext, true, 'assentou: próximo evento é o neutro');
  // voltar a retrato recalibra do mesmo jeito
  st = tiltCalibOnRotate(st, 0);
  assert.equal(st.settled, false);
  st = tiltCalibOnSettled(st);
  assert.equal(st.calibrateNext, true);
  console.log('ae. calibração só depois que a tela assenta: OK');
}

// ag. palco girado pelo jogo (V3-04): ângulo efetivo e sinal da virada
{
  const ini2 = html.indexOf('  function effectiveScreenAngle(');
  assert.ok(ini2 >= 0, 'effectiveScreenAngle no index.html');
  const fim2 = html.indexOf('  function hasOrientationChanged', ini2);
  const { effectiveScreenAngle } = new Function(
    html.slice(ini2, fim2) +
    '\nfunction normalizeScreenAngle(a){if(typeof a!=="number"||!isFinite(a))return 0;var x=((a%360)+360)%360;return Math.round(x/90)*90%360;}' +
    '\nreturn { effectiveScreenAngle };'
  )();
  assert.equal(effectiveScreenAngle(0, 0), 0, 'retrato: sem giro, nada muda');
  assert.equal(effectiveScreenAngle(0, 90), 90, 'janela retrato + palco girado = tela a 90°');
  assert.equal(effectiveScreenAngle(90, 0), 90, 'deitado de verdade: sem giro duplo');
  assert.equal(effectiveScreenAngle(270, 0), 270);
  // virada no palco girado segue o mapeamento de 90° (beta):
  // inclinar p/ direita do jogo sobe beta, p/ esquerda desce
  const ev = (gamma, beta) => ({ gamma, beta });
  const eff = effectiveScreenAngle(0, 90);
  assert.ok(tiltSteerFromAngle(tiltAngleFromEvent(ev(-45, 14), eff), 0) > 0.4,
    'palco girado: direita vira p/ direita');
  assert.ok(tiltSteerFromAngle(tiltAngleFromEvent(ev(-45, -14), eff), 0) < -0.4,
    'palco girado: esquerda vira p/ esquerda');
  console.log('ag. inclinação no palco girado para o lado certo: OK');
}
