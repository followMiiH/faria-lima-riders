'use strict';
/*
 * Busca binária de jogadores simultâneos (V2-02), busca binária:
 * começa em 20; se falhar, metade (10); se passar, sobe metade do
 * intervalo (15, depois ~18); se falhar, desce metade (~13); até o maior
 * número que passa e o menor que falha ficarem adjacentes — ou 20 passar
 * de primeira (teto da busca, sem extrapolar).
 *
 * Como rodar (em v2/):  node testes/busca-performance.js
 * Cada rodada reinicia o servidor (processo filho novo via carga.js) e
 * dura DURACAO_MS (padrão 30000). Critério de passar/falhar: o de
 * testes/carga.js, definido antes da primeira busca e registrado em
 * doc/v2/roteiro-teste-performance.md.
 *
 * Este teste não roda automaticamente: só é executado quando solicitado
 * pela responsável pelo projeto, nunca em rotinas/issues seguintes.
 */
const { execFileSync } = require('child_process');
const path = require('path');

const DURACAO_MS = process.env.DURACAO_MS || '30000';
const resultados = new Map();

function rodada(n) {
  if (resultados.has(n)) return resultados.get(n);
  console.error(`\n=== rodada N=${n} (${DURACAO_MS} ms) ===`);
  let out, code = 0;
  try {
    out = execFileSync('node', [path.join(__dirname, 'carga.js'), String(n)], {
      env: { ...process.env, DURACAO_MS }, encoding: 'utf8', timeout: 180000,
    });
  } catch (e) { out = e.stdout || ''; code = e.status ?? 1; }
  let m;
  try { m = JSON.parse(out); } catch { m = { sucesso: false, erro: String(out).slice(0, 500) }; }
  m.exitCode = code;
  resultados.set(n, m);
  console.error(JSON.stringify(m));
  return m;
}

let teto = 20; // menor número que falhou (ou o limite inicial da busca)
let piso = 0;  // maior número que passou (0 = nenhum ainda)
let n = 20;
while (true) {
  const r = rodada(n);
  if (r.sucesso) { piso = Math.max(piso, n); if (n === 20) break; }
  else teto = Math.min(teto, n);
  if (teto - piso <= 1) break;
  let prox = (piso === 0 && teto === 20 && n === 20) ? 10 : Math.round((piso + teto) / 2);
  if (prox <= piso) prox = piso + 1;
  if (prox >= teto) prox = teto - 1;
  if (resultados.has(prox)) break;
  n = prox;
}

console.log(JSON.stringify({
  maiorEstavel: piso || null,
  menorQueFalhou: piso === 20 ? null : teto,
  rodadas: [...resultados.entries()].map(([jogadores, m]) => ({ jogadores, ...m })),
}, null, 2));
process.exit(piso > 0 ? 0 : 1);
