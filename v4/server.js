/* Servidor de salas do Faria Lima Riders — Node.js puro, sem dependências externas. */
'use strict';

const http = require('http');
const net = require('net');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CLIMAS = ['ensolarado', 'chuva', 'entardecer', 'noite'];
const CLIMAS_ESCOLHA = ['ensolarado', 'chuva', 'entardecer', 'noite', 'aleatorio'];
const MODOS_CORRIDA = ['individual', 'equipes'];
// V4-17 campeonato na sala: 0 = corrida única (padrão), 3 ou 5
// corridas com pontos por posição acumulados pelo servidor.
const PONTOS_CAMPEONATO = [10, 8, 6, 4, 2, 1];
function campeonatoValido(v) { return v === 0 || v === 3 || v === 5; }
function fotoCampeonato(sala) { return sala.champ ? JSON.parse(JSON.stringify(sala.champ)) : null; }
function modoValido(v) { return typeof v === 'string' && MODOS_CORRIDA.includes(v); }
function timesDaOrdem(jogadores, modo, total = jogadores.length) {
  if (modo !== 'equipes') return jogadores.map(() => null);
  const times = jogadores.map((_, i) => i % 2);
  while (times.length < total) {
    const t0 = times.filter(t => t === 0).length, t1 = times.filter(t => t === 1).length;
    times.push(t0 < 3 ? 0 : t1 < 3 ? 1 : (times.length % 2));
  }
  return times;
}
// Limite publicado: 6 humanos por sala. LIMITE_JOGADORES no ambiente só
// existe para o teste de performance (V2-02) rodar acima de 6 localmente;
// sem a variável (caso do Render), o comportamento publicado não muda.
function limiteDoAmbiente() { const n = Number(process.env.LIMITE_JOGADORES); return Number.isInteger(n) && n >= 2 && n <= 20 ? n : 6; }
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json; charset=utf-8', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };

function numeroValido(v) { return typeof v === 'number' && Number.isFinite(v); }
function idAleatorio(prefixo) { return `${prefixo}-${crypto.randomBytes(8).toString('hex')}`; }
function tokenAleatorio() { return crypto.randomBytes(24).toString('base64url'); }
function castValido(v) { return Number.isInteger(v) && v >= 0 && v <= 19; }
function climaValido(v) { return typeof v === 'string' && CLIMAS_ESCOLHA.includes(v); }
function resolverClima(escolha, rng) { if (escolha === 'aleatorio') return CLIMAS[Math.floor((rng ? rng() : Math.random()) * CLIMAS.length)]; return CLIMAS.includes(escolha) ? escolha : 'ensolarado'; }
function embaralhar(a, rng) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function mulberry32(seed) { return function () { let t = seed += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function semente() { return crypto.randomBytes(4).readUInt32LE(0); }

function frame(opcode, payload) {
  const p = Buffer.isBuffer(payload) ? payload : Buffer.from(payload || '');
  let h;
  if (p.length < 126) h = Buffer.from([0x80 | opcode, p.length]);
  else if (p.length <= 0xffff) { h = Buffer.alloc(4); h[0] = 0x80 | opcode; h[1] = 126; h.writeUInt16BE(p.length, 2); }
  else { h = Buffer.alloc(10); h[0] = 0x80 | opcode; h[1] = 127; h.writeBigUInt64BE(BigInt(p.length), 2); }
  return Buffer.concat([h, p]);
}
function enviar(ws, objeto) { if (ws.aberto) { try { ws.socket.write(frame(1, JSON.stringify(objeto))); } catch (_) { ws.aberto = false; } } }
function fechar(ws, codigo = 1000, motivo = '') { if (!ws.aberto) return; ws.aberto = false; ws.socket.write(frame(8, Buffer.concat([Buffer.from([codigo >> 8, codigo & 255]), Buffer.from(motivo)]))); ws.socket.end(); }

function criarServidor(opcoes = {}) {
  const porta = opcoes.porta ?? opcoes.port ?? Number(process.env.PORT || 3000);
  const graceMs = opcoes.graceMs ?? Number(process.env.FARIA_GRACE_MS || 45000);
  const limiteJogadores = opcoes.limiteJogadores ?? limiteDoAmbiente();
  const rootDir = path.resolve(opcoes.rootDir || path.join(__dirname, 'jogo'));
  const salas = new Map();
  const sockets = new Set();

  function jogadoresDaSala(sala) { const ativos = sala.jogadores.filter(j => !j.removido); const times = timesDaOrdem(ativos, sala.raceMode); return ativos.map((j, i) => { const reg = sala.champ && sala.champ.entries[j.id]; return { id: j.id, castIdx: j.castIdx, host: j.host, team: reg && (reg.team === 0 || reg.team === 1) ? reg.team : times[i], connected: !!j.connected }; }); }
  // V2-03: quem cria a sala escolhe quantos jogadores ela terá (2 a 6,
  // padrão 6). O tamanho é o total da corrida e o teto de humanos; nunca
  // passa do limite do ambiente (6 no publicado; a env da V2-02 só existe
  // para o teste de performance, e lá o padrão acompanha o limite).
  function enviarLobby(sala) { const msg = { t: 'lobby', code: sala.code, roomSize: sala.tamanho, weather: sala.weather, raceMode: sala.raceMode, championship: sala.championship, champ: fotoCampeonato(sala), players: jogadoresDaSala(sala) }; sala.jogadores.forEach(j => j.connected && enviar(j.ws, msg)); }
  function criarSala() { let code; do { code = Array.from({ length: 6 }, () => ALFABETO[crypto.randomInt(ALFABETO.length)]).join(''); } while (salas.has(code)); const sala = { code, jogadores: [], tamanho: limiteJogadores, weather: 'ensolarado', raceWeather: 'ensolarado', raceMode: 'individual', championship: 0, champ: null, champRace: 0, correndo: false, cans: new Set(), rockets: new Set(), itemEvents: new Set(), created: Date.now() }; salas.set(code, sala); return sala; }
  function presentes(sala) { return sala.jogadores.filter(j => !j.removido).length; }
  function escolherCast(sala, pedido) { const usados = new Set(sala.jogadores.filter(j => !j.removido).map(j => j.castIdx)); if (castValido(pedido) && !usados.has(pedido)) return { idx: pedido, atribuido: false }; for (let i = 0; i < 20; i++) if (!usados.has(i)) return { idx: i, atribuido: true }; return { idx: 0, atribuido: true }; }
  function welcome(j, ws) { enviar(ws, { t: 'welcome', myId: j.id, token: j.token, code: j.sala.code, roomSize: j.sala.tamanho, weather: j.sala.weather, raceMode: j.sala.raceMode, championship: j.sala.championship, champ: fotoCampeonato(j.sala), isHost: j.host, players: jogadoresDaSala(j.sala) }); }
  function notificar(ws, msg) { enviar(ws, { t: 'notice', msg }); }
  function remover(j, definitiva = true) {
    const sala = j.sala; if (j.timer) clearTimeout(j.timer); j.timer = null;
    if (!definitiva) { j.connected = false; j.ws = null; enviarLobby(sala); return; }
    j.removido = true; j.connected = false; j.ws = null; const eraHost = j.host; sala.jogadores = sala.jogadores.filter(x => x !== j); if (sala.terminaram) sala.terminaram.delete(j.id); verificarFim(sala);
    sala.jogadores.forEach(x => x.connected && enviar(x.ws, { t: 'left', id: j.id }));
    if (eraHost) { const novo = sala.jogadores.find(x => x.connected); if (novo) { novo.host = true; sala.hostId = novo.id; sala.jogadores.forEach(x => x.connected && enviar(x.ws, { t: 'hostChanged', hostId: novo.id, roomSize: sala.tamanho, weather: sala.weather, raceMode: sala.raceMode, championship: sala.championship, champ: fotoCampeonato(sala), players: jogadoresDaSala(sala) })); } }
    if (!sala.jogadores.length) salas.delete(sala.code); else enviarLobby(sala);
  }
  function verificarFim(sala) { if (!sala.correndo || !sala.grid) return; const humanos = sala.grid.filter(g => g.kind === 'human').map(g => g.id).filter(id => sala.jogadores.some(x => x.id === id && x.connected)); if (humanos.length && humanos.every(id => sala.terminaram.has(id))) { sala.correndo = false; sala.cans.clear(); sala.rockets.clear(); sala.itemEvents.clear(); sala.terminaram.clear(); } }
  function desconectar(j) { if (!j || j.removido || !j.connected) return; j.connected = false; j.ws = null; enviarLobby(j.sala); j.timer = setTimeout(() => remover(j, true), graceMs); }
  function desligarWs(ws) { if (ws.jogador) desconectar(ws.jogador); sockets.delete(ws); }

  function aceitar(ws, dados) {
    if (dados.t !== 'rejoin' && dados.t !== 'create' && dados.t !== 'join') { notificar(ws, 'Ação inválida para uma conexão sem sala.'); return; }
    if (dados.t === 'create') {
      const sala = criarSala(); if (climaValido(dados.weather)) sala.weather = dados.weather; if (modoValido(dados.raceMode)) { sala.raceMode = dados.raceMode; if (sala.raceMode === 'equipes') sala.tamanho = 6; } if (campeonatoValido(dados.championship)) sala.championship = dados.championship; const escolha = escolherCast(sala, dados.castIdx); const j = { id: idAleatorio('p'), token: tokenAleatorio(), castIdx: escolha.idx, host: true, connected: true, ws, sala, removido: false }; sala.jogadores.push(j); ws.jogador = j; welcome(j, ws); if (escolha.atribuido) enviar(ws, { t: 'castAssigned', castIdx: j.castIdx, msg: 'O personagem solicitado estava ocupado ou inválido; um personagem livre foi atribuído.' }); return;
    }
    if (dados.t === 'rejoin') {
      const sala = salas.get(String(dados.code || '').toUpperCase()); const j = sala && sala.jogadores.find(x => x.token === dados.token && !x.removido);
      if (!j || j.connected) { enviar(ws, { t: 'reject', msg: 'Reconexão inválida ou expirada.' }); return; }
      j.connected = true; j.ws = ws; if (j.timer) clearTimeout(j.timer); j.timer = null; ws.jogador = j; if (!sala.jogadores.some(x => x.host)) { j.host = true; sala.hostId = j.id; } welcome(j, ws); enviarLobby(sala); if (sala.correndo && sala.grid && sala.grid.some(g => g.id === j.id)) enviar(ws, { t: 'start', seed: sala.seed, grid: sala.grid, weather: sala.raceWeather || resolverClima(sala.weather), raceMode: sala.raceMode, championship: sala.championship, champ: fotoCampeonato(sala), champRace: sala.champRace || 0, champTotal: sala.championship, startInMs: 0 }); return;
    }
    const sala = dados.t === 'join' && salas.get(String(dados.code || '').toUpperCase());
    if (!sala) { enviar(ws, { t: 'reject', msg: 'Sala inexistente.' }); return; }
    if (sala.correndo) { enviar(ws, { t: 'reject', msg: 'A corrida já começou.' }); return; }
    const teto = Math.min(sala.tamanho, limiteJogadores);
    if (presentes(sala) >= teto) { enviar(ws, { t: 'reject', msg: `A sala está cheia (${presentes(sala)}/${teto}). Peça ao anfitrião para aumentar o tamanho da sala ou criar outra.` }); return; }
    const escolha = escolherCast(sala, dados.castIdx); const j = { id: idAleatorio('p'), token: tokenAleatorio(), castIdx: escolha.idx, host: false, connected: true, ws, sala, removido: false }; sala.jogadores.push(j); ws.jogador = j; welcome(j, ws); if (escolha.atribuido) enviar(ws, { t: 'castAssigned', castIdx: j.castIdx, msg: 'O personagem solicitado estava ocupado ou inválido; um personagem livre foi atribuído.' }); enviarLobby(sala);
  }
  function mudarTamanho(j, ws, dados) {
    const sala = j.sala;
    if (!j.host) return notificar(ws, 'Somente o anfitrião pode mudar o tamanho da sala.');
    if (sala.correndo) return notificar(ws, 'A corrida já começou; o tamanho só muda no lobby.');
    const maximo = Math.min(6, limiteJogadores);
    if (!Number.isInteger(dados.size) || dados.size < 2 || dados.size > maximo) return notificar(ws, `O tamanho da sala vai de 2 a ${maximo} jogadores.`);
    if (sala.raceMode === 'equipes') return notificar(ws, 'Em Equipes 3x3, a sala tem sempre 6 jogadores e o grid é completado com bots.');
    if (dados.size < presentes(sala)) return notificar(ws, `Já há ${presentes(sala)} jogadores na sala; o tamanho não pode ser menor que isso.`);
    sala.tamanho = dados.size; enviarLobby(sala);
  }
  function mudarModo(j, ws, dados) {
    const sala = j.sala;
    if (!j.host) return notificar(ws, 'Somente o anfitrião pode mudar o modo da corrida.');
    if (sala.correndo) return notificar(ws, 'A corrida já começou; o modo só muda no lobby.');
    if (!modoValido(dados.raceMode)) return notificar(ws, 'Modo de corrida inválido.');
    if (sala.champ && !sala.champ.finished && dados.raceMode !== sala.raceMode) return notificar(ws, 'O modo não muda durante um campeonato em andamento; termine o campeonato ou desligue-o no lobby.');
    sala.raceMode = dados.raceMode; if (sala.raceMode === 'equipes') sala.tamanho = 6; enviarLobby(sala);
  }
  function mudarClima(j, ws, dados) {
    const sala = j.sala;
    if (!j.host) return notificar(ws, 'Somente o anfitrião pode mudar o clima da sala.');
    if (sala.correndo) return notificar(ws, 'A corrida já começou; o clima só muda no lobby.');
    if (!climaValido(dados.weather)) return notificar(ws, 'Clima inválido.');
    sala.weather = dados.weather; enviarLobby(sala);
  }
  function mudarCampeonato(j, ws, dados) {
    const sala = j.sala;
    if (!j.host) return notificar(ws, 'Somente o anfitrião pode mudar o campeonato da sala.');
    if (sala.correndo) return notificar(ws, 'A corrida já começou; o campeonato só muda no lobby.');
    if (!campeonatoValido(dados.championship)) return notificar(ws, 'Campeonato inválido: escolha corrida única, 3 ou 5 corridas.');
    if (dados.championship !== sala.championship) { sala.championship = dados.championship; sala.champ = null; sala.champRace = 0; }
    enviarLobby(sala);
  }
  // Resultado de uma corrida do campeonato, reportado pelo
  // anfitrião: o servidor acumula os pontos e transmite a
  // classificação igual para todos. Repetido ou fora de ordem é
  // ignorado (idempotente); quem saiu no meio continua na tabela
  // com os pontos que tinha e não trava as próximas corridas.
  function resultadoCampeonato(j, ws, dados) {
    const sala = j.sala;
    if (!j.host || !sala.champ || sala.champ.finished) return;
    if (dados.race !== sala.champ.completed + 1) return;
    if (!Array.isArray(dados.order) || !sala.grid) return;
    const ids = dados.order.map(String);
    const gridIds = sala.grid.map(g => g.id);
    if (ids.length !== gridIds.length || new Set(ids).size !== ids.length) return;
    if (!ids.every(id => gridIds.includes(id))) return;
    ids.forEach((id, i) => {
      const g = sala.grid.find(x => x.id === id);
      const e = sala.champ.entries[id] || (sala.champ.entries[id] = { id, castIdx: g.castIdx, kind: g.kind, team: g.team, points: 0, wins: 0, races: 0, lastPoints: 0, lastPosition: 0 });
      e.castIdx = g.castIdx; e.kind = g.kind; e.team = g.team;
      e.lastPosition = i + 1; e.lastPoints = PONTOS_CAMPEONATO[i] || 0;
      e.points += e.lastPoints; e.races += 1; if (i === 0) e.wins += 1;
    });
    sala.champ.completed += 1;
    sala.champ.finished = sala.champ.completed >= sala.champ.total;
    const msg = { t: 'championship', championship: sala.championship, champ: fotoCampeonato(sala) };
    sala.jogadores.forEach(x => x.connected && enviar(x.ws, msg));
  }
  function iniciar(j, ws, dados = {}) {
    const sala = j.sala; if (!j.host) return notificar(ws, 'Somente o anfitrião pode iniciar a corrida.'); const humanos = sala.jogadores.filter(x => x.connected && !x.removido); if (humanos.length < 2) return notificar(ws, 'É preciso haver pelo menos 2 jogadores conectados para iniciar.');
    // V2-03: faltando gente para o tamanho escolhido, pergunta antes de
    // largar — completar com bots ou ajustar para os humanos presentes.
    let totalGrid = humanos.length;
    if (sala.raceMode === 'equipes') { sala.tamanho = 6; totalGrid = sala.tamanho; }
    if (humanos.length < sala.tamanho) {
      if (dados.fill === 'bots') totalGrid = sala.tamanho;
      else if (dados.fill === 'adjust' && sala.raceMode !== 'equipes') sala.tamanho = Math.max(humanos.length, Math.min(sala.tamanho, presentes(sala)));
      else if (sala.raceMode !== 'equipes') return enviar(ws, { t: 'confirmStart', humanos: humanos.length, roomSize: sala.tamanho, bots: sala.tamanho - humanos.length, weather: sala.weather, raceMode: sala.raceMode, championship: sala.championship, champ: fotoCampeonato(sala) });
    }
    const seed = semente(); const rng = mulberry32(seed); const weather = resolverClima(sala.weather, rng); const slots = embaralhar(Array.from({ length: totalGrid }, (_, i) => ({ x: i % 2 ? 0.65 : -0.65, dist: -2 - 3.5 * Math.floor(i / 2) })), rng);
    // V4-17: campeonato novo quando não há um em andamento (ou o
    // anterior terminou); nas corridas seguintes os mesmos bots e
    // os times registrados voltam ao grid, para os pontos
    // acumularem nos mesmos corredores. Humano novo entra com 0.
    let champRace = 0;
    if (sala.championship > 0) {
      if (!sala.champ || sala.champ.finished || sala.champ.total !== sala.championship) sala.champ = { total: sala.championship, completed: 0, finished: false, entries: {} };
      champRace = sala.champ.completed + 1;
    } else sala.champ = null;
    sala.champRace = champRace;
    const registro = id => (sala.champ && sala.champ.entries[id]) || null;
    const timeBalanceado = grid => (grid.filter(g => g.team === 0).length <= grid.filter(g => g.team === 1).length ? 0 : 1);
    const usados = new Set(humanos.map(x => x.castIdx));
    const grid = [];
    humanos.forEach((x, i) => { const reg = registro(x.id); grid.push({ id: x.id, castIdx: x.castIdx, kind: 'human', slot: slots[i], skill: 1, team: sala.raceMode === 'equipes' ? (reg && (reg.team === 0 || reg.team === 1) ? reg.team : (sala.champ && sala.champ.completed > 0 ? timeBalanceado(grid) : i % 2)) : null }); });
    const botsAnteriores = sala.champ ? Object.values(sala.champ.entries).filter(e => e.kind === 'ai' && !usados.has(e.castIdx)).map(e => e.castIdx) : [];
    const pool = [...botsAnteriores, ...embaralhar(Array.from({ length: 20 }, (_, c) => c).filter(c => !usados.has(c) && !botsAnteriores.includes(c)), rng)];
    for (const c of pool) { if (grid.length >= totalGrid) break; const reg = registro(`ai-${c}`); grid.push({ id: `ai-${c}`, castIdx: c, kind: 'ai', slot: slots[grid.length], skill: 0.965 + rng() * 0.045, team: sala.raceMode === 'equipes' ? (reg && (reg.team === 0 || reg.team === 1) ? reg.team : (grid.filter(g => g.team === 0).length < 3 ? 0 : 1)) : null }); }
    if (sala.champ) grid.forEach(g => { const e = sala.champ.entries[g.id] || (sala.champ.entries[g.id] = { id: g.id, castIdx: g.castIdx, kind: g.kind, team: g.team, points: 0, wins: 0, races: 0, lastPoints: 0, lastPosition: 0 }); e.castIdx = g.castIdx; e.kind = g.kind; e.team = g.team; });
    sala.correndo = true; sala.cans.clear(); sala.rockets.clear(); sala.itemEvents.clear(); sala.grid = grid; sala.seed = seed; sala.raceWeather = weather; sala.terminaram = new Set(); sala.jogadores.forEach(x => x.connected && enviar(x.ws, { t: 'start', seed, grid, weather, raceMode: sala.raceMode, championship: sala.championship, champ: fotoCampeonato(sala), champRace, champTotal: sala.championship, startInMs: 400 }));
  }
  function mensagem(ws, dados) {
    const j = ws.jogador; if (!j) return aceitar(ws, dados); const sala = j.sala;
    if (dados.t === 'cast') { if (sala.correndo) return; if (!castValido(dados.castIdx) || sala.jogadores.some(x => x !== j && x.castIdx === dados.castIdx && !x.removido)) return enviar(ws, { t: 'notice', msg: 'Esse personagem já está ocupado.' }); j.castIdx = dados.castIdx; enviarLobby(sala); return; }
    if (dados.t === 'roomSize') return mudarTamanho(j, ws, dados);
    if (dados.t === 'weather') return mudarClima(j, ws, dados);
    if (dados.t === 'raceMode') return mudarModo(j, ws, dados);
    if (dados.t === 'championship') return mudarCampeonato(j, ws, dados);
    if (dados.t === 'champResult') return resultadoCampeonato(j, ws, dados);
    if (dados.t === 'startCancel') { if (!j.host) return notificar(ws, 'Somente o anfitrião decide a largada.'); if (!sala.correndo) enviarLobby(sala); return; }
    if (dados.t === 'start') return sala.correndo ? undefined : iniciar(j, ws, dados);
    if (dados.t === 'state' && sala.correndo) { if (!dados.s || typeof dados.s !== 'object') return; const s = { ...dados.s, id: j.id }; if (Object.entries(s).some(([k, v]) => k !== 'id' && typeof v === 'number' && !Number.isFinite(v))) return; const agora = Date.now(); if (agora - (ws.janelaState || 0) >= 1000) { ws.janelaState = agora; ws.contagem = 0; } if (++ws.contagem > 40) return; enviarParaOutros(sala, j, { t: 'states', list: [s] }); return; }
    if (dados.t === 'states' && sala.correndo && j.host && Array.isArray(dados.list)) { const list = dados.list.filter(s => s && typeof s === 'object' && Object.entries(s).every(([k, v]) => k === 'id' || (typeof v !== 'number' || Number.isFinite(v)))); enviarParaOutros(sala, j, { t: 'states', list }); return; }
    if (dados.t === 'can' && sala.correndo && j.host) { const chave = String(dados.can) + ':' + String(dados.winner); if (sala.cans.has(chave)) return; sala.cans.add(chave); enviarParaOutros(sala, j, { t: 'can', can: dados.can, winner: dados.winner, charge: dados.charge, impulse: dados.impulse }); return; }
    // V4-04 especial: consumido ao ser pego (dedupe só pelo item,
    // some para todos); pedido de uso do convidado vai à sala com
    // o remetente e só o anfitrião valida/confirma no rocketuse.
    if (dados.t === 'rocket' && sala.correndo && j.host) { const chave = 'item:' + String(dados.item); if (sala.rockets.has(chave)) return; sala.rockets.add(chave); enviarParaOutros(sala, j, { t: 'rocket', item: dados.item, winner: dados.winner }); return; }
    if (dados.t === 'rocketreq' && sala.correndo) { enviarParaOutros(sala, j, { t: 'rocketreq', from: j.id }); return; }
    if (dados.t === 'rocketuse' && sala.correndo && j.host) { const chave = 'use:' + String(dados.who); if (sala.rockets.has(chave)) return; sala.rockets.add(chave); enviarParaOutros(sala, j, { t: 'rocketuse', who: dados.who }); return; }
    // V4-03 itens: eventos decididos pelo anfitrião (caixa, uso,
    // acerto) repassados com dedupe pela sequência; o pedido de
    // uso do convidado vai para a sala com o remetente, e só o
    // anfitrião valida/confirma.
    if ((dados.t === 'itembox' || dados.t === 'itemuse' || dados.t === 'itemhit') && sala.correndo && j.host) { const chave = dados.t + ':' + String(dados.seq); if (sala.itemEvents.has(chave)) return; sala.itemEvents.add(chave); const { t, seq, box, winner, item, who, dist, x, speed, kind, victim, banana, helmet } = dados; enviarParaOutros(sala, j, { t, seq, box, winner, item, who, dist, x, speed, kind, victim, banana, helmet }); return; }
    if (dados.t === 'itemreq' && sala.correndo) { enviarParaOutros(sala, j, { t: 'itemreq', from: j.id }); return; }
    if (dados.t === 'raceEnd' && sala.correndo) { sala.terminaram.add(j.id); verificarFim(sala); return; }
    if (dados.t === 'bye') { remover(j, true); return fechar(ws); }
  }
  function enviarParaOutros(sala, origem, msg) { sala.jogadores.forEach(x => x.connected && x !== origem && enviar(x.ws, msg)); }

  function tratarFrames(ws, dados) {
    ws.buffer = Buffer.concat([ws.buffer, dados]);
    while (ws.buffer.length >= 2) { const b0 = ws.buffer[0], b1 = ws.buffer[1]; const fin = !!(b0 & 0x80), opcode = b0 & 15, masked = !!(b1 & 0x80); let len = b1 & 127, p = 2; if (len === 126) { if (ws.buffer.length < 4) return; len = ws.buffer.readUInt16BE(2); p = 4; } else if (len === 127) { if (ws.buffer.length < 10) return; const n = ws.buffer.readBigUInt64BE(2); if (n > BigInt(10 * 1024 * 1024)) return fechar(ws, 1009, 'Payload grande'); len = Number(n); p = 10; } if (!masked) return fechar(ws, 1002, 'Cliente deve mascarar'); if (ws.buffer.length < p + 4 + len) return; const chave = ws.buffer.subarray(p, p + 4); p += 4; const corpo = Buffer.alloc(len); for (let i = 0; i < len; i++) corpo[i] = ws.buffer[p + i] ^ chave[i % 4]; ws.buffer = ws.buffer.subarray(p + len); if (opcode === 8) { fechar(ws); desligarWs(ws); return; } if (opcode === 9) { ws.socket.write(frame(10, corpo)); continue; } if (opcode === 10) { ws.pong = Date.now(); continue; } if (opcode === 0) { ws.fragmentos.push(corpo); if (!fin) continue; const completo = Buffer.concat(ws.fragmentos); ws.fragmentos = []; try { mensagem(ws, JSON.parse(completo.toString('utf8'))); } catch (_) {} continue; } if (opcode === 1) { if (!fin) { ws.fragmentos = [corpo]; ws.opcode = opcode; continue; } try { mensagem(ws, JSON.parse(corpo.toString('utf8'))); } catch (_) {} } }
  }

  const servidor = http.createServer((req, res) => { const url = new URL(req.url, 'http://localhost'); if (url.pathname === '/healthz') { res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }); return res.end('ok'); } if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); } let rel; try { rel = decodeURIComponent(url.pathname); } catch (_) { res.writeHead(400); return res.end(); } if (rel === '/') rel = '/index.html'; const alvo = path.resolve(rootDir, '.' + rel); if (alvo !== rootDir && !alvo.startsWith(rootDir + path.sep)) { res.writeHead(403); return res.end('Acesso negado'); } fs.stat(alvo, (err, st) => { if (err || !st.isFile()) return res.writeHead(404).end('Não encontrado'); const cab = { 'content-type': TIPOS[path.extname(alvo).toLowerCase()] || 'application/octet-stream', 'cache-control': rel === '/index.html' ? 'no-store' : 'public, max-age=3600' }; res.writeHead(200, cab); if (req.method === 'HEAD') return res.end(); fs.createReadStream(alvo).pipe(res); }); });
  servidor.on('upgrade', (req, socket) => { const url = new URL(req.url, 'http://localhost'); if (url.pathname !== '/ws' || req.headers.upgrade?.toLowerCase() !== 'websocket' || !req.headers['sec-websocket-key']) return socket.destroy(); const aceite = crypto.createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64'); socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${aceite}\r\n\r\n`); const ws = { socket, aberto: true, buffer: Buffer.alloc(0), fragmentos: [], contagem: 0, pong: Date.now() }; sockets.add(ws); socket.on('data', d => tratarFrames(ws, d)); socket.on('end', () => { desligarWs(ws); socket.end(); }); socket.on('close', () => desligarWs(ws)); socket.on('error', () => desligarWs(ws)); });
  const heartbeat = setInterval(() => sockets.forEach(ws => { if (Date.now() - ws.pong > 60000) return fechar(ws, 1001, 'Timeout'); if (ws.aberto) ws.socket.write(frame(9, Buffer.alloc(0))); }), 25000); heartbeat.unref();
  servidor.start = cb => servidor.listen(porta, '0.0.0.0', cb); servidor.closeAll = cb => { clearInterval(heartbeat); sockets.forEach(ws => fechar(ws)); servidor.close(cb); }; servidor.salas = salas; return servidor;
}

if (require.main === module) { const servidor = criarServidor(); servidor.start(() => console.log(`Faria Lima Riders ouvindo em 0.0.0.0:${servidor.address().port}`)); }
module.exports = { createServer: criarServidor };
