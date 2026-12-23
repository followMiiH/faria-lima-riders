'use strict';
/* Foto do campeão (V4-18): decisão pura extraída do index.html —
   campeão da corrida, do campeonato (individual, empate e equipes),
   Equipes 3x3 na corrida e modo compartilhar × baixar. Sem servidor:
   a imagem é gerada no aparelho (canvas) e sai por Web Share com
   arquivo ou download. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'jogo', 'index.html'), 'utf8');
const ini = html.indexOf('  function championPhotoInfo(input) {');
const fim = html.indexOf('  var WEATHER_LABELS = {', ini);
assert.ok(ini >= 0 && fim > ini, 'championPhotoInfo encontrada no index.html');
const { championPhotoInfo, championPhotoShareMode } = new Function(
  html.slice(ini, fim) + '\nreturn { championPhotoInfo, championPhotoShareMode };')();

const manu = { name: 'Manu', age: 8, castId: 'manu', timeLabel: '1:23.4' };
const rubens = { name: 'Rubens', age: 40, castId: 'rubens', timeLabel: '1:25.0' };
const julia = { name: 'Julia', age: 25, castId: 'julia', timeLabel: '1:26.1' };

// a. corrida solo/multiplayer: campeão da corrida com nome e tempo
{
  const info = championPhotoInfo({ raceWinner: manu });
  assert.equal(info.kind, 'corrida');
  assert.equal(info.name, 'Manu, 8 venceu!');
  assert.ok(info.detail.includes('tempo 1:23.4'), info.detail);
  assert.deepEqual(info.members, [{ name: 'Manu', castId: 'manu' }]);
  assert.equal(info.fileName, 'faria-riders-campeao-manu-8-venceu.png');
  assert.ok(info.shareText.includes('Faria Riders Condado'));
  console.log('a. foto do campeão da corrida: OK');
}

// b. campeonato em andamento não rouba a foto: vale a corrida
{
  const info = championPhotoInfo({
    raceWinner: rubens,
    championship: { finished: false, total: 3, leaders: [{ name: 'Manu', age: 8, castId: 'manu', points: 10 }] },
  });
  assert.equal(info.kind, 'corrida');
  assert.equal(info.name, 'Rubens, 40 venceu!');
  console.log('b. campeonato não finalizado mantém foto da corrida: OK');
}

// c. campeonato finalizado: campeão com pontos manda na foto
{
  const info = championPhotoInfo({
    raceWinner: rubens,
    championship: { finished: true, total: 5, leaders: [{ name: 'Manu', age: 8, castId: 'manu', points: 42, wins: 3 }] },
  });
  assert.equal(info.kind, 'campeonato');
  assert.equal(info.name, 'Manu, 8 campeão!');
  assert.equal(info.detail, '42 pontos em 5 corridas');
  assert.ok(info.fileName.startsWith('faria-riders-campeao-do-campeonato-'));
  console.log('c. foto do campeão do campeonato: OK');
}

// d. empate no campeonato: os dois campeões na foto
{
  const info = championPhotoInfo({
    raceWinner: manu,
    championship: {
      finished: true, total: 3,
      leaders: [
        { name: 'Manu', age: 8, castId: 'manu', points: 24, wins: 1 },
        { name: 'Rubens', age: 40, castId: 'rubens', points: 24, wins: 1 },
      ],
    },
  });
  assert.equal(info.name, 'Manu, 8 e Rubens, 40 campeões!');
  assert.equal(info.members.length, 2);
  console.log('d. foto dos campeões empatados: OK');
}

// e. Equipes 3x3 na corrida: time vencedor com os 3 membros
{
  const info = championPhotoInfo({
    raceWinner: manu,
    teams: { score: [8, 13], winner: 0, tie: false },
    teamMembers: [[manu, rubens, julia], [{ name: 'Anna', castId: 'anna' }]],
  });
  assert.equal(info.kind, 'corrida');
  assert.equal(info.name, 'Time Azul venceu!');
  assert.ok(info.detail.includes('8 × 13') && info.detail.includes('tempo do 1º: 1:23.4'), info.detail);
  assert.deepEqual(info.members.map(m => m.castId), ['manu', 'rubens', 'julia']);
  console.log('e. foto do time campeão da corrida: OK');
}

// f. campeonato em equipes: total do time e membros do time campeão
{
  const info = championPhotoInfo({
    raceWinner: manu,
    teams: { score: [8, 13], winner: 0, tie: false },
    teamMembers: [[manu], [rubens]],
    championship: {
      finished: true, total: 3, leaders: [],
      teamTotals: [51, 74],
      teamMembers: [[manu], [rubens, julia, { name: 'Anna', castId: 'anna' }]],
    },
  });
  assert.equal(info.kind, 'campeonato');
  assert.equal(info.name, 'Time Laranja campeão!');
  assert.ok(info.detail.startsWith('74 pontos em 3 corridas'), info.detail);
  assert.deepEqual(info.members.map(m => m.castId), ['rubens', 'julia', 'anna']);
  console.log('f. foto do time campeão do campeonato: OK');
}

// g. empate de times no campeonato: os dois times comemoram
{
  const info = championPhotoInfo({
    raceWinner: manu,
    championship: {
      finished: true, total: 3, leaders: [],
      teamTotals: [60, 60],
      teamMembers: [[manu, rubens], [julia]],
    },
  });
  assert.equal(info.name, 'Time Azul e Time Laranja campeões!');
  assert.equal(info.members.length, 3);
  console.log('g. foto do empate de times no campeonato: OK');
}

// h. compartilhar com arquivo quando aceito; senão baixar
{
  const file = { name: 'foto.png' };
  assert.equal(championPhotoShareMode(
    { share() {}, canShare: () => true }, file), 'share');
  assert.equal(championPhotoShareMode(
    { share() {}, canShare: () => false }, file), 'download');
  assert.equal(championPhotoShareMode({}, file), 'download');
  assert.equal(championPhotoShareMode(
    { share() {}, canShare: () => { throw new Error('no'); } }, file), 'download');
  assert.equal(championPhotoShareMode(
    { share() {}, canShare: () => true }, null), 'download');
  console.log('h. Web Share com arquivo × download: OK');
}

// i. fiação na tela de resultado: botão, canvas local e sem servidor
{
  assert.ok(html.includes('id="btn-share-photo"'), 'botão na tela de resultado');
  assert.ok(html.includes('COMPARTILHAR FOTO DO CAMPEÃO'), 'rótulo do botão');
  assert.ok(html.includes('navigator.share({ files: [file]'), 'share com arquivo');
  assert.ok(html.includes('a.download = info.fileName'), 'fallback de download');
  assert.ok(html.includes('drawChampionPhoto'), 'imagem gerada em canvas no aparelho');
  const iniShare = html.indexOf('  function shareChampionPhoto() {');
  const fimShare = html.indexOf('  function finishRace() {', iniShare);
  const shareCode = html.slice(iniShare, fimShare);
  assert.ok(!/fetch\(|XMLHttpRequest|mpSend/.test(shareCode), 'nada vai para servidor');
  assert.ok(shareCode.includes('AbortError'), 'cancelar o share não baixa a foto');
  console.log('i. botão/canvas local/sem servidor: OK');
}

console.log('foto-campeao.test.js: todos os cenários OK');
