'use strict';
/* Elenco em ordem alfabética e sem jogador pré-selecionado:
   funções puras extraídas do index.html (castOrder/canStart)
   sobre os nomes/modalidades reais do CAST, mais conferência
   do HTML inicial (botões desabilitados, sem destaque). */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'jogo', 'index.html'), 'utf8');

// elenco real: nome e modalidade de cada entrada do CAST
const CAST = [];
const re = /\{ id: "([^"]+)", name: "([^"]+)", age: \d+, desc: "[^"]*"(?:, vehicle: "([^"]+)")?/g;
let m;
while ((m = re.exec(html)) !== null) {
  CAST.push({ id: m[1], name: m[2], vehicle: m[3] || 'patinete' });
}
assert.equal(CAST.length, 20, '20 corredores no CAST');

const ini = html.indexOf('  function castOrder(filter) {');
const fim = html.indexOf('  var pickTurn', ini);
assert.ok(ini >= 0 && fim > ini, 'castOrder/canStart encontrados no index.html');
const { castOrder, canStart } = new Function('CAST',
  html.slice(ini, fim) + '\nreturn { castOrder, canStart };')(CAST);

const nomes = idxs => idxs.map(i => CAST[i].name);
const alfabetico = lista => lista.slice().sort((a, b) => a.localeCompare(b, 'pt-BR'));

// bk. ordem alfabética nos três filtros
{
  const todos = nomes(castOrder('todos'));
  assert.deepEqual(todos, alfabetico(todos), 'todos em ordem alfabética');
  assert.equal(todos.length, 20);
  assert.equal(todos[0], 'Adrianinho');
  assert.equal(todos[19], 'Vini');
  // acento natural em português: Mário entre Manu e Matheus
  assert.ok(todos.indexOf('Manu') < todos.indexOf('Mário'));
  assert.ok(todos.indexOf('Mário') < todos.indexOf('Matheus'));
  const patinete = nomes(castOrder('patinete'));
  assert.equal(patinete.length, 13, '13 de patinete');
  assert.deepEqual(patinete, alfabetico(patinete), 'patinete alfabético');
  const patins = nomes(castOrder('patins'));
  assert.equal(patins.length, 7, '7 de patins');
  assert.deepEqual(patins, alfabetico(patins), 'patins alfabético');
  assert.deepEqual(nomes(castOrder()), todos, 'sem filtro = todos');
  // índices originais preservados (identidade no multiplayer)
  assert.deepEqual(castOrder('todos').slice().sort((a, b) => a - b),
    CAST.map((_, i) => i), 'permutação dos índices, sem perder ninguém');
  console.log('bk. elenco alfabético nos filtros (20/13/7): OK');
}

// bl. nenhum jogador pré-selecionado; botões desabilitados até escolher
{
  assert.ok(html.includes('var picks = [null, 1];'), 'jogador 1 começa sem escolha');
  assert.equal(canStart(null), false);
  assert.equal(canStart(undefined), false);
  assert.equal(canStart(-1), false);
  assert.equal(canStart(20), false);
  assert.equal(canStart(1.5), false);
  assert.equal(canStart(0), true, 'escolher o índice 0 habilita');
  assert.equal(canStart(19), true);
  assert.ok(/id="btn-start" disabled/.test(html), 'JOGAR desabilitado ao abrir');
  assert.ok(/id="btn-mode-amigos" disabled/.test(html), 'amigos desabilitado ao abrir');
  assert.ok(html.includes('Escolha seu jogador para começar'), 'indicação clara no hint');
  assert.ok(html.includes('btn.disabled = !ready;'), 'refreshSelection habilita após escolher');
  assert.ok(!html.includes("cast-card\" + (featured"), 'sem card em destaque na grade');
  assert.ok(html.includes('castOrder("todos").map(function (i)'), 'grade e lobby alfabéticos');
  console.log('bl. sem pré-seleção, botões desabilitados/habilitados: OK');
}

// bm. proteções: largada, sala e convite exigem escolha
{
  assert.ok(html.includes('if (!canStart(picks[0])) { toast("Escolha seu jogador para começar"'),
    'largada solo/Enter exige escolha');
  assert.ok(html.includes('Escolha seu jogador antes de criar a sala.'));
  assert.ok(html.includes('Escolha seu jogador antes de entrar na sala.'));
  assert.ok(html.includes('pendingInvite = code.toUpperCase();'),
    'convite ?sala= espera a escolha');
  assert.ok(html.includes('if (pendingInvite) {'), 'escolher entra na sala do convite');
  console.log('bm. largada/sala/convite exigem escolha: OK');
}

// bn. bloco de seleção com destaque (tamanhos de CSS maiores)
{
  const tem = (trecho, msg) => assert.ok(html.includes(trecho), msg);
  tem('.choose-title { font-family: "Baloo 2", sans-serif; font-weight: 800; font-size: 1.8rem;', 'título grande no desktop');
  tem('.choose-title { font-size: 1.6rem; }', 'título grande no celular');
  tem('.choose-title { font-size: 1.35rem; }', 'título maior na paisagem');
  tem('max-height: min(470px, 56dvh)', 'área da grade maior no desktop');
  tem('.cast-scroll { max-height: 38dvh; }', 'área da grade maior no celular (era 21dvh)');
  tem('.cast-scroll { max-height: 34cqh;', 'área da grade maior na paisagem (era 26cqh)');
  tem('aspect-ratio: 1 / 1', 'foto quadrada');
  tem('.cast-card b { font-size: .95rem; }', 'nomes maiores no celular');
  tem('.cast-details-btn { min-height: 36px;', 'detalhes mais baixos (celular)');
  console.log('bn. bloco de seleção com destaque: OK');
}

// bo. banner sem cortar rostos e cards alinhados (V3-08/V4-08)
{
  const tem = (trecho, msg) => assert.ok(html.includes(trecho), msg);
  tem('object-position: center 28%', 'capa desktop mira a faixa dos rostos');
  tem('object-position: center 22%', 'capa celular mostra os rostos (era 82%)');
  tem('height: min(24cqh, 104px); object-position: center 18%', 'capa paisagem mostra os rostos');
  assert.ok(!html.includes('object-position: center 82%'), 'sem recorte de baixo no celular');
  assert.ok(!html.includes('object-position: center 60%'), 'sem recorte de baixo na paisagem');
  tem('.cast-frame img { display: block; width: 100%; aspect-ratio: 1 / 1; height: auto;', 'foto quadrada');
  tem('justify-content: flex-start;', 'foto colada ao topo do card');
  tem('min-height: 2.24em', 'nome com altura consistente (2 linhas)');
  tem('.cast-frame { width: min(100%, 76px);', 'foto menor na paisagem, card mais baixo');
  assert.ok(!html.includes('height: 134px'), 'sem altura fixa antiga da foto');
  console.log('bo. banner com rostos e cards quadrados alinhados: OK');
}

console.log('elenco.test.js: todos os cenários OK');
