'use strict';
/* Modo paisagem opcional: funções puras extraídas do index.html
   (padrão retrato, escolha salva e decisão travar × avisar).
   Sem dependências. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'jogo', 'index.html'), 'utf8');
const ini = html.indexOf('  function screenModeFromStored(value) {');
const fim = html.indexOf('  var SCREEN_KEY', ini);
assert.ok(ini >= 0 && fim > ini, 'funções de tela encontradas no index.html');
const fonte = html.slice(ini, fim);
const { screenModeFromStored, orientationPlan } = new Function(
  fonte + '\nreturn { screenModeFromStored, orientationPlan };'
)();

// aa. padrão retrato: sem escolha salva ou valor inválido
{
  assert.equal(screenModeFromStored(null), 'retrato');
  assert.equal(screenModeFromStored(undefined), 'retrato');
  assert.equal(screenModeFromStored(''), 'retrato');
  assert.equal(screenModeFromStored('retrato'), 'retrato');
  assert.equal(screenModeFromStored('qualquer'), 'retrato');
  assert.equal(screenModeFromStored('paisagem'), 'paisagem');
  console.log('aa. padrão retrato sem escolha salva: OK');
}

// ab. decisão de orientação: travar, avisar, destrancar ou só layout
{
  const celular = { touch: true, fullscreen: true, lock: true, alreadyLandscape: false };
  const semTrava = { touch: true, fullscreen: false, lock: false, alreadyLandscape: false };
  const semTravaDeitado = { touch: true, fullscreen: false, lock: false, alreadyLandscape: true };
  const computador = { touch: false, fullscreen: true, lock: true, alreadyLandscape: true };

  assert.equal(orientationPlan('retrato', celular).action, 'unlock', 'retrato destrava');
  assert.equal(orientationPlan('retrato', semTrava).action, 'unlock');
  assert.equal(orientationPlan('paisagem', celular).action, 'lock',
    'paisagem selecionado + aparelho em retrato + iniciar: FORÇA deitar (lock), não avisa');
  assert.equal(
    orientationPlan('paisagem', { touch: true, fullscreen: true, lock: true, alreadyLandscape: true }).action,
    'lock', 'já deitado com trava: trava para manter');
  assert.equal(orientationPlan('paisagem', semTrava).action, 'warn', 'sem trava e em pé: avisa para virar');
  assert.equal(orientationPlan('paisagem', semTravaDeitado).action, 'none', 'sem trava mas já deitado: layout basta');
  assert.equal(orientationPlan('paisagem', computador).action, 'none', 'computador: só adapta o layout');
  assert.equal(
    orientationPlan('paisagem', { touch: true, fullscreen: true, lock: false, alreadyLandscape: false }).action,
    'warn', 'tela cheia sem trava de orientação: avisa');
  assert.equal(
    orientationPlan('paisagem', { touch: true, fullscreen: false, lock: true, alreadyLandscape: false }).action,
    'warn', 'trava sem tela cheia não segura: avisa');
  console.log('ab. decisão travar × avisar × destrancar: OK');
}

// ac. seletor presente no HTML com retrato como padrão
{
  assert.ok(html.includes('data-screen="retrato" aria-pressed="true"'), 'retrato pré-selecionado');
  assert.ok(html.includes('data-screen="paisagem" aria-pressed="false"'), 'paisagem não pré-selecionado');
  assert.ok(html.includes('data-mode="setinhas" aria-pressed="true"'), 'setinhas continua o padrão de direção');
  console.log('ac. seletor de tela com retrato como padrão: OK');
}

// ad. forçar paisagem reaplicado no toque e neutro após assentar (HTML)
{
  assert.ok(html.includes('function screenForceLandscape()'), 'reaplica a trava em gesto seguinte');
  assert.ok(html.includes('screenForceLandscape();'), 'toque reaplica a paisagem forçada');
  assert.ok(html.includes('tiltScheduleCalibration();'), 'neutro agendado p/ depois de assentar');
  console.log('ad. paisagem forçada no início e reaplicada no toque: OK');
}

// af. preferência local: tela/controle não trafegam na sala
{
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  for (const termo of ['screenMode', 'controlMode', 'faria-riders-tela', 'faria-riders-controle', 'paisagem', 'inclinar']) {
    assert.ok(!server.includes(termo), 'servidor não conhece ' + termo);
  }
  const envios = html.match(/mpSend\(\{[^}]*\}\)/g) || [];
  assert.ok(envios.length > 5, 'mensagens da sala encontradas');
  for (const envio of envios) {
    assert.ok(!/screenMode|controlMode|paisagem|retrato|inclinar|setinhas/.test(envio),
      'preferência local fora da rede: ' + envio);
  }
  console.log('af. tela/controle são locais, fora das mensagens da sala: OK');
}
