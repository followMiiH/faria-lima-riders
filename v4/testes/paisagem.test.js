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
const { screenModeFromStored, stagePresentation, fullscreenPlan } = new Function(
  fonte + '\nreturn { screenModeFromStored, stagePresentation, fullscreenPlan };'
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

// ac. combobox de tela presente no HTML com retrato como padrão
{
  assert.ok(html.includes('<option value="retrato" selected>Retrato</option>'), 'retrato pré-selecionado');
  assert.ok(html.includes('<option value="paisagem">Paisagem</option>'), 'paisagem não pré-selecionado');
  assert.ok(html.includes('<option value="setinhas" selected>'), 'setinhas continua o padrão de direção');
  console.log('ac. combobox de tela com retrato como padrão: OK');
}

// ad. palco girado no CSS e layout paisagem pelo palco (tela cheia é a V4-09, abaixo)
{
  assert.ok(html.includes('body.stage-rotated #stage'), 'CSS do palco girado');
  assert.ok(html.includes('rotate(90deg)'), 'giro de 90° do palco');
  assert.ok(html.includes('@container (orientation: landscape) and (max-height: 500px)'),
    'layout paisagem consulta o palco, vale girado e deitado');
  assert.ok(html.includes('applyStagePresentation();'), 'apresentação aplicada');
  assert.ok(!html.includes('orientation.lock'), 'sem trava de orientação do sistema');
  console.log('ad. palco girado sem trava do sistema: OK');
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

// bn. comboboxes de direção e tela (V4-06): rotulados, padrões e
// sem os botões antigos lado a lado
{
  assert.ok(html.includes('<label class="control-mode-label" for="control-mode-select">Direção:</label>'),
    'rótulo Direção associado ao combobox');
  assert.ok(html.includes('<label class="control-mode-label" for="screen-mode-select">Tela:</label>'),
    'rótulo Tela associado ao combobox');
  assert.ok(html.includes('<select class="control-mode-select" id="control-mode-select"'),
    'combobox de direção presente');
  assert.ok(html.includes('<select class="control-mode-select" id="screen-mode-select"'),
    'combobox de tela presente');
  assert.ok(html.includes('<option value="inclinar">Inclinar o celular</option>'),
    'opção inclinar presente');
  assert.ok(!html.includes('control-mode-btn'), 'botões antigos removidos');
  assert.ok(!html.includes('data-mode=') && !html.includes('data-screen='),
    'sem data-mode/data-screen dos botões antigos');
  assert.ok(html.includes('.control-mode-select { min-height: 44px;'),
    'combobox tocável no retrato');
  assert.ok(html.includes('.control-mode-select { min-height: 38px;'),
    'combobox compacto na paisagem');
  console.log('bn. comboboxes rotulados com padrões, sem botões antigos: OK');
}

// bo. troca no combobox usa as mesmas escolhas e a UI sincroniza o
// valor (escolha salva ao abrir e fallback do inclinar)
{
  assert.ok(html.includes('document.getElementById("control-mode-select")'),
    'JS encontra o combobox de direção');
  assert.ok(html.includes('document.getElementById("screen-mode-select")'),
    'JS encontra o combobox de tela');
  assert.ok(html.includes('sel.addEventListener("change", function () {\n      chooseControlMode(this.value);'),
    'change da direção chama chooseControlMode');
  assert.ok(html.includes('sel.addEventListener("change", function () {\n      chooseScreenMode(this.value);'),
    'change da tela chama chooseScreenMode');
  assert.ok(html.includes('if (sel) sel.value = controlMode;'),
    'setControlModeUI sincroniza o combobox (fallback volta p/ setinhas)');
  assert.ok(html.includes('if (sel) sel.value = screenMode;'),
    'setScreenModeUI sincroniza o combobox');
  assert.ok(html.includes('controlMode = "setinhas";\n    saveControlMode();\n    setControlModeUI();'),
    'fallback força setinhas, salva e sincroniza');
  assert.ok(html.includes('window.localStorage.setItem(CONTROL_KEY, controlMode)'),
    'escolha de direção continua salva no aparelho');
  assert.ok(html.includes('window.localStorage.setItem(SCREEN_KEY, screenMode)'),
    'escolha de tela continua salva no aparelho');
  console.log('bo. combobox troca, persiste e sincroniza no fallback: OK');
}

// bp. tela cheia no paisagem (V4-09): decisão pura
{
  const celular = { touch: true, width: 390, height: 844 };
  const pc = { touch: false, width: 1440, height: 900 };
  const base = { supported: true, active: false, enteredByGame: false, gesture: true };
  assert.equal(fullscreenPlan('paisagem', celular, base).action, 'enter', 'escolher/largar em paisagem: entra');
  assert.equal(fullscreenPlan('paisagem', celular, { ...base, gesture: false }).action, 'none', 'sem gesto não entra');
  assert.equal(fullscreenPlan('paisagem', celular, { ...base, active: true }).action, 'none', 'já em tela cheia: nada');
  assert.equal(fullscreenPlan('paisagem', celular, { ...base, supported: false }).action, 'warn', 'sem suporte: avisa e segue');
  assert.equal(fullscreenPlan('paisagem', pc, base).action, 'none', 'computador: só adapta o layout');
  assert.equal(fullscreenPlan('retrato', celular, { ...base, active: true, enteredByGame: true }).action, 'exit',
    'voltar a retrato sai se o jogo entrou');
  assert.equal(fullscreenPlan('retrato', celular, { ...base, active: true, enteredByGame: false }).action, 'none',
    'tela cheia de fora não é fechada pelo jogo');
  assert.equal(fullscreenPlan('retrato', celular, base).action, 'none');
  // paisagem forçada continua garantida com ou sem tela cheia
  assert.equal(stagePresentation('paisagem', celular).rotate, true);
  console.log('bp. decisão de tela cheia do paisagem: OK');
}

// bq. fiação da tela cheia: gesto, recusa sem quebrar, saída só do jogo
{
  assert.ok(html.includes('syncFullscreen(true, true); // change do combobox é gesto'), 'escolher paisagem pede tela cheia');
  assert.ok(html.includes('syncFullscreen(true, false); // e em tela cheia'), 'largar em paisagem pede tela cheia');
  assert.ok(html.includes('promise.catch(function ()'), 'recusa tratada sem quebrar');
  assert.ok(html.includes('fullscreenByGame = false; // saiu pelo sistema: modo não muda'),
    'sair pelo sistema não volta o modo');
  assert.ok(html.includes('document.addEventListener("fullscreenchange"'), 'ouve fullscreenchange');
  assert.ok(html.includes('entra em <b>tela cheia</b>'), 'Como jogar menciona a tela cheia');
  assert.ok(!html.includes('Sem tela cheia.'), 'texto antigo removido');
  console.log('bq. fiação da tela cheia sem quebrar na recusa: OK');
}
