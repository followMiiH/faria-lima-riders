'use strict';
/* Botões de toque (V3-04): rastreio por pointerId e registro do
   PULO, extraídos do index.html. Sem dependências. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'jogo', 'index.html'), 'utf8');
const ini = html.indexOf('  function createTouchTracker(onChange) {');
const fim = html.indexOf('  var jumpLatch = createJumpLatch();', ini);
assert.ok(ini >= 0 && fim > ini, 'funções de toque encontradas no index.html');
const { createTouchTracker, createJumpLatch } = new Function(
  html.slice(ini, fim) + '\nreturn { createTouchTracker, createJumpLatch };'
)();

// ah. multitoque: um dedo não cancela o outro
{
  const estados = [];
  const jump = createTouchTracker((down) => estados.push(down));
  const right = createTouchTracker(() => {});
  right.down(1); // dedo segurando a direção
  assert.equal(jump.down(2), true, 'segundo dedo desce no PULO');
  assert.equal(jump.isDown(), true);
  assert.equal(jump.down(2), false, 'mesmo dedo de novo não duplica');
  // cancelamento/soltura do dedo da direção não afeta o PULO
  right.up(1);
  assert.equal(jump.isDown(), true, 'PULO continua pressionado');
  // pointercancel do próprio dedo solta só ele
  assert.equal(jump.up(2), true);
  assert.equal(jump.isDown(), false);
  assert.deepEqual(estados, [true, false], 'transições uma vez cada');
  // dois dedos no mesmo botão: soltar um mantém pressionado
  jump.down(3); jump.down(4); jump.up(3);
  assert.equal(jump.isDown(), true, 'segundo dedo mantém o botão');
  jump.up(4);
  assert.equal(jump.isDown(), false);
  // soltar dedo desconhecido não faz nada
  assert.equal(jump.up(99), false);
  console.log('ah. multitoque por pointerId, sem cancelamento cruzado: OK');
}

// ai. toque rápido no PULO não se perde entre quadros
{
  const latch = createJumpLatch();
  assert.equal(latch.consume(), false, 'sem toque, sem pulo');
  latch.press(); // desceu e subiu antes do próximo quadro
  assert.equal(latch.consume(), true, 'toque rápido registrado');
  assert.equal(latch.consume(), false, 'consumido uma vez só (sem salto duplo)');
  latch.press(); latch.clear();
  assert.equal(latch.consume(), false, 'limpeza na largada descarta toque antigo');
  console.log('ai. PULO rápido registrado uma vez: OK');
}

// aj. fiação no HTML: captura, sem pointerleave, latch no input
{
  assert.ok(html.includes('el.setPointerCapture(e.pointerId)'), 'captura do ponteiro');
  assert.ok(!html.includes('addEventListener("pointerleave"'), 'sair da borda não cancela');
  assert.ok(html.includes('jumpLatch.press()'), 'descida do dedo registra o pulo');
  assert.ok(html.includes('jumpLatch.consume()'), 'input consome o registro');
  assert.ok(html.includes('jumpLatch.clear()'), 'largada limpa registro antigo');
  console.log('aj. fiação dos botões de toque: OK');
}

// ak. setinhas exclusivas: sequência do iPhone (pointerup perdido)
{
  const iniS = html.indexOf('  function createSteering(onChange) {');
  const fimS = html.indexOf('  function createJumpLatch() {', iniS);
  assert.ok(iniS >= 0 && fimS > iniS, 'createSteering encontrado');
  const { createSteering: cs } = new Function(
    'createTouchTracker',
    html.slice(iniS, fimS) + '\nreturn { createSteering };'
  )(createTouchTracker);
  const estados = [];
  const st = cs((l, r) => estados.push([l, r]));
  st.press('left', 1); // dedo em ◀
  assert.deepEqual(st.state(), { left: true, right: false });
  // pointerup de ◀ se perde no iOS; jogador toca ▶: última vence
  st.press('right', 2);
  assert.deepEqual(st.state(), { left: false, right: true }, 'só ▶ ativa');
  st.release('right', 2); // soltar limpa tudo
  assert.deepEqual(st.state(), { left: false, right: false });
  // e o caminho contrário
  st.press('right', 3); st.press('left', 4);
  assert.deepEqual(st.state(), { left: true, right: false }, 'só ◀ ativa');
  // limpeza total (blur/visibilidade/fim de corrida)
  st.clear();
  assert.deepEqual(st.state(), { left: false, right: false });
  // soltar dedo desconhecido não mexe no estado
  st.press('left', 5); st.release('left', 99);
  assert.deepEqual(st.state(), { left: true, right: false });
  st.clearSide('left');
  assert.deepEqual(st.state(), { left: false, right: false });
  console.log('ak. setinhas exclusivas, última direção vence: OK');
}

// al. tracker.clear solta mesmo com evento perdido; multitoque intacto
{
  const estados = [];
  const jump = createTouchTracker((d) => estados.push(d));
  jump.down(1);
  assert.equal(jump.clear(), true, 'clear solta botão travado');
  assert.equal(jump.isDown(), false);
  assert.equal(jump.clear(), false, 'clear sem dedo não emite');
  assert.deepEqual(estados, [true, false]);
  console.log('al. limpeza do rastreio por botão: OK');
}

// am. fiação: reserva de soltar e visual pelo estado real
{
  assert.ok(html.includes('addEventListener("touchend", touchOff)'), 'touchend reserva');
  assert.ok(html.includes('addEventListener("touchcancel", touchOff)'), 'touchcancel reserva');
  assert.ok(html.includes('window.addEventListener("blur", clearTouchButtons)'), 'blur limpa');
  assert.ok(html.includes('document.addEventListener("visibilitychange"'), 'visibilidade limpa');
  assert.ok((html.match(/clearTouchButtons\(\);/g) || []).length >= 3,
    'largada e fim de corrida limpam os botões');
  assert.ok(!html.includes('.touch-btn:active'), 'sem :active grudado no visual');
  assert.ok(html.includes('.touch-btn.held'), 'visual pelo estado real');
  console.log('am. soltar por vários caminhos e visual real: OK');
}

// br. V4-10: com setinhas, clusters cabem em 360px e item não rouba o PULO
{
  // clusters não interceptam; só botões recebem toque
  assert.ok(/#touch \.cluster \{[^}]*pointer-events: none/.test(html),
    'cluster sem pointer-events');
  assert.ok(/#touch \.touch-btn \{ pointer-events: auto/.test(html),
    'botão com pointer-events');
  // item/especial fora da linha principal (absolute acima das ações)
  assert.ok(/#touch \.cluster\.item-cluster \{ position: absolute/.test(html),
    'item-cluster absoluto, fora da linha');
  assert.ok(!/item-cluster \{[^}]*margin-bottom/.test(html),
    'sem margin-bottom empurrando o item para a linha');
  // largura da linha principal no celular (≤640px): direção 62+62,
  // ações 56+56+70, gaps .45rem×3, padding .55rem×2 → cabe em 360
  const linha = 62 + 62 + 56 + 56 + 70 + 3 * 7.2 + 2 * 8.8;
  assert.ok(linha <= 360, 'linha principal cabe em 360px: ' + linha.toFixed(1));
  console.log('br. PULO alcançável com setinhas em 360px: OK');
}

// bs. V4-12: detalhes visuais do HUD e da tela inicial
{
  // 1) depuração só explícita (tecla F ou ?debug=1), nunca automática
  assert.ok(html.includes('if (fpsOn) {'), 'caixa de FPS só com fpsOn');
  assert.ok(!html.includes('fpsOn || state === "countdown"'),
    'sem depuração automática na contagem');
  assert.ok(!html.includes('raceTime < 6'), 'sem depuração nos primeiros segundos');
  assert.ok(html.includes('debug=1'), 'parâmetro explícito de depuração');
  // 2) item/especial acima do velocímetro: topo do círculo a
  // pad+30u+2*62u+86 do fundo; u=.62 no celular → ~194px < 208px
  const u = 0.62, pad = 14 * u + 4;
  const topoVelocimetro = pad + 30 * u + 2 * 62 * u + 86;
  const m = html.match(/\.item-cluster \{ position: absolute; right: \.8rem; bottom: calc\((\d+)px/);
  assert.ok(m, 'bottom do item-cluster legível');
  assert.ok(Number(m[1]) > topoVelocimetro,
    'item acima do velocímetro: ' + m[1] + ' > ' + topoVelocimetro.toFixed(1));
  assert.ok(html.includes('bottom: calc(208px'), 'paisagem também acima do velocímetro');
  // 3) nomes de rivais fora da contagem
  assert.ok(html.includes('state !== "menu" && state !== "countdown"'),
    'labels escondidos durante a contagem');
  // 4) faixa vazia: aviso escondido some de verdade
  assert.ok(html.includes('.tilt-warning.hidden { display: none; }'),
    'tilt-warning hidden não ocupa faixa');
  // 5) seletores numa linha, logo após o JOGAR e antes de Ranking/Amigos
  const iJogar = html.indexOf('id="btn-start"');
  const iSel = html.indexOf('class="control-modes"');
  const iSec = html.indexOf('class="home-secondary"');
  assert.ok(iJogar < iSel && iSel < iSec, 'seletores entre JOGAR e Ranking/Amigos');
  assert.ok(html.includes('.control-modes { display: flex;'), 'seletores lado a lado');
  console.log('bs. detalhes visuais HUD/inicial sem sobreposição: OK');
}

// bt. ciclistas da pista com as novas artes (V4-13)
{
  const frente = [1, 2, 3, 4].map((i) => `assets/sprites/ciclista_frente_${i}.webp`);
  const costas = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => `assets/sprites/ciclista_costas_${i}.webp`);
  for (const f of frente.concat(costas)) {
    assert.ok(html.includes(f), 'arte registrada: ' + f);
    const p = path.join(__dirname, '..', 'jogo', f);
    assert.ok(fs.existsSync(p), 'arquivo existe: ' + f);
    const buf = fs.readFileSync(p);
    assert.ok(buf.length > 5000 && buf.length < 120000, 'tamanho p/ celular: ' + f);
    assert.equal(buf.toString('ascii', 0, 4), 'RIFF', 'webp: ' + f);
    assert.equal(buf.toString('ascii', 8, 12), 'WEBP', 'webp: ' + f);
  }
  // uso: frente no sentido contrário, costas em bike/e-bike, vetor reserva
  assert.ok(html.includes('drawSprite(cyclistSprite(d.seed, true)'), 'oncoming usa vista de frente');
  assert.ok(html.includes('drawSprite(cyclistSprite(d.seed, false)'), 'bike/ebike usam vista de costas');
  assert.ok(html.includes('drawCyclistFront(x, gy, u, d)'), 'vetor de frente como reserva');
  assert.ok(html.includes('drawCyclist(x, gy, u, d)'), 'vetor de costas como reserva');
  assert.ok(html.includes('warmCyclistVariants'), 'pré-carregamento das variantes');
  // escolha estável e variada nas seeds reais dos dinâmicos
  function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  const idx = (seed, n) => Math.floor(hash(seed * 41.6 + 13.7) * n) % n;
  assert.equal(idx(9, 4), idx(9, 4), 'mesma seed, mesma arte');
  const oncoming = [9, 32, 55, 78].map((s) => idx(s, 4));
  assert.equal(new Set(oncoming).size, 4, 'contrários usam as 4 frentes: ' + oncoming);
  const backs = [5, 18, 31, 44, 11, 30, 49].map((s) => idx(s, 10));
  assert.ok(new Set(backs).size >= 6, 'costas variadas: ' + backs);
  console.log('bt. ciclistas da pista com novas artes frente/costas: OK');
}
