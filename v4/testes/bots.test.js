'use strict';
/* Tempo dos bots (V4-04): simulação de corrida completa só com
   bots, rodando o script real do jogo com DOM mínimo. Referência
   75–95 s nos 1.000 m; a faixa aceita é larga (65–105 s) para
   pegar regressão de "minutos" sem travar ajuste fino de
   equilíbrio. Sem dependências. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'jogo', 'index.html'), 'utf8');
let script = html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'));
script = script.replace(/requestAnimationFrame\(frame\);\s*\}\)\(\);?\s*$/,
  `globalThis.__game = {
     makeRacers, updateRacer, updateDynamics, collectCans, collectRockets,
     collectItemBoxes, updateItems, separateRacers,
     get racers(){return racers},
     get state(){return state}, set state(v){state=v},
     set raceTime(v){raceTime=v}, set animTime(v){animTime=v}
   };
  })();`);
assert.ok(script.includes('__game'), 'gancho de simulação aplicado');

function makeEl() {
  const el = {
    style: {}, dataset: {}, children: [],
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    addEventListener() {}, removeEventListener() {}, appendChild(c) { return c; },
    setAttribute() {}, getAttribute() { return null; },
    querySelector() { return makeEl(); }, querySelectorAll() { return []; },
    getContext() { return ctxStub; },
    getBoundingClientRect() { return { width: 400, height: 700, left: 0, top: 0 }; },
    width: 400, height: 700, textContent: '', innerHTML: '', value: '',
    focus() {}, click() {}, remove() {}, closest() { return null; },
  };
  return new Proxy(el, {
    get(t, p) { if (p in t) return t[p]; return () => makeEl(); },
    set(t, p, v) { t[p] = v; return true; },
  });
}
const ctxStub = new Proxy({}, {
  get(t, p) {
    if (p === 'canvas') return { width: 400, height: 700 };
    if (p === 'measureText') return () => ({ width: 10 });
    if (p === 'createLinearGradient' || p === 'createRadialGradient')
      return () => ({ addColorStop() {} });
    if (p === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) });
    return () => undefined;
  },
  set() { return true; },
});

function corridaSoBots(seed) {
  const els = {};
  let a = seed;
  const rng = () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const sandbox = {
    console, setTimeout: () => 0, clearTimeout() {},
    setInterval: () => 0, clearInterval() {},
    document: {
      getElementById(id) { return els[id] || (els[id] = makeEl()); },
      querySelector() { return makeEl(); }, querySelectorAll() { return []; },
      createElement() { return makeEl(); },
      body: makeEl(), documentElement: makeEl(),
      addEventListener() {}, hidden: false,
    },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    navigator: { maxTouchPoints: 0, userAgent: 'node' },
    location: { search: '', href: 'http://localhost/', origin: 'http://localhost' },
    performance: { now: () => 0 },
    requestAnimationFrame: () => 0,
    Image: class { constructor() { this.complete = false; } },
    devicePixelRatio: 1, innerWidth: 400, innerHeight: 700,
    addEventListener() {}, removeEventListener() {},
    matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    URL, URLSearchParams,
    WebSocket: class { constructor() { throw new Error('sem ws'); } },
    fetch: () => Promise.reject(new Error('sem rede')),
    CanvasRenderingContext2D: class {},
    ResizeObserver: class { observe() {} disconnect() {} },
    IntersectionObserver: class { observe() {} disconnect() {} },
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    screen: { orientation: { angle: 0, addEventListener() {} }, width: 400, height: 700 },
    history: {},
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.Math = Object.create(Math);
  sandbox.Math.random = rng;
  vm.createContext(sandbox);
  vm.runInContext(script, sandbox, { filename: 'index.js' });
  const g = sandbox.__game;
  g.makeRacers();
  g.racers.forEach((r) => { r.human = false; r.playerIndex = -1; });
  g.state = 'racing';
  const dt = 1 / 60;
  let t = 0;
  const chegada = {};
  while (t < 300) {
    t += dt; g.raceTime = t; g.animTime = t;
    g.updateDynamics(dt);
    g.racers.forEach((r) => g.updateRacer(r, dt));
    g.collectCans(); g.collectRockets(); g.collectItemBoxes();
    g.updateItems(dt); g.separateRacers(dt);
    for (const r of g.racers)
      if (chegada[r.idx] === undefined && r.dist >= 1000) chegada[r.idx] = t;
    if (Object.keys(chegada).length === g.racers.length) break;
  }
  return g.racers.map((r) => ({
    tempo: chegada[r.idx], rockets: r.rockets,
    held: r.rocketHeld, taken: r.rocketTaken,
  }));
}

// bj. bots terminam em tempo de corrida, não em minutos
{
  for (const seed of [1, 5]) {
    const tempos = corridaSoBots(seed);
    assert.equal(tempos.length, 6, 'grid de 6 bots');
    for (const r of tempos) {
      assert.ok(r.tempo !== undefined, 'todo bot cruza os 1.000 m (seed ' + seed + ')');
      assert.ok(r.tempo >= 65 && r.tempo <= 105,
        'tempo na faixa esperada: ' + r.tempo.toFixed(1) + ' s (seed ' + seed + ')');
      assert.ok(r.rockets <= 1, 'no máximo um especial por bot');
    }
    const lista = tempos.map((r) => r.tempo.toFixed(1)).join(', ');
    console.log('bj. seed ' + seed + ': chegadas ' + lista + ' s: OK');
  }
}
console.log('bots.test.js: OK');
