'use strict';
/* Modo paisagem opcional: funções puras extraídas do index.html
   (padrão retrato, escolha salva e apresentação do palco).
   Sem dependências. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'jogo', 'index.html'), 'utf8');
const ini = html.indexOf('  function screenModeFromStored(value) {');
const fim = html.indexOf('  var SCREEN_KEY', ini);
assert.ok(ini >= 0 && fim > ini, 'funções de tela encontradas no index.html');
const fonte = html.slice(ini, fim);
const { screenModeFromStored, stagePresentation } = new Function(
  fonte + '\nreturn { screenModeFromStored, stagePresentation };'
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

// ab. apresentação do palco (V3-04): paisagem força deitado pelo
// próprio jogo, sem tela cheia nem trava do sistema
{
  const celularEmPe = { touch: true, width: 390, height: 844 };
  const celularDeitado = { touch: true, width: 844, height: 390 };
  const computador = { touch: false, width: 1440, height: 900 };
  const computadorEstreito = { touch: false, width: 500, height: 900 };

  for (const caps of [celularEmPe, celularDeitado, computador]) {
    const plan = stagePresentation('retrato', caps);
    assert.equal(plan.action, 'normal', 'retrato: apresentação normal');
    assert.equal(plan.rotate, false, 'retrato: sem giro do palco');
    assert.equal(plan.angle, 0);
  }
  const forcado = stagePresentation('paisagem', celularEmPe);
  assert.equal(forcado.action, 'rotate', 'paisagem + janela retrato: palco girado');
  assert.equal(forcado.rotate, true);
  assert.equal(forcado.angle, 90);
  const deitado = stagePresentation('paisagem', celularDeitado);
  assert.equal(deitado.action, 'landscape');
  assert.equal(deitado.rotate, false, 'já deitado: sem giro duplo');
  assert.equal(stagePresentation('paisagem', computador).rotate, false);
  assert.equal(stagePresentation('paisagem', computadorEstreito).rotate, false,
    'janela estreita sem toque: sem giro');
  console.log('ab. apresentação do palco: girar × deitado × normal: OK');
}

// ac. seletor presente no HTML com retrato como padrão
{
  assert.ok(html.includes('data-screen="retrato" aria-pressed="true"'), 'retrato pré-selecionado');
  assert.ok(html.includes('data-screen="paisagem" aria-pressed="false"'), 'paisagem não pré-selecionado');
  assert.ok(html.includes('data-mode="setinhas" aria-pressed="true"'), 'setinhas continua o padrão de direção');
  console.log('ac. seletor de tela com retrato como padrão: OK');
}

// ad. palco girado no CSS e layout paisagem pelo palco, sem tela cheia
{
  assert.ok(html.includes('body.stage-rotated #stage'), 'CSS do palco girado');
  assert.ok(html.includes('rotate(90deg)'), 'giro de 90° do palco');
  assert.ok(html.includes('@container (orientation: landscape) and (max-height: 500px)'),
    'layout paisagem consulta o palco, vale girado e deitado');
  assert.ok(html.includes('applyStagePresentation();'), 'apresentação aplicada');
  for (const termo of ['requestFullscreen', 'orientation.lock', 'exitFullscreen', 'fullscreenElement']) {
    assert.ok(!html.includes(termo), 'sem ' + termo + ' no fluxo');
  }
  console.log('ad. palco girado sem tela cheia nem trava do sistema: OK');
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
