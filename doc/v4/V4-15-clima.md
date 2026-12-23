# V4-15 — Clima: chuva, entardecer e noite

Status: publicada em 2026-12-23 (conferência visual renderizada dos quatro climas e do seletor feita; pendente só validação no celular da Michele)

## Comportamento esperado
- Seletor de clima na tela inicial/sala: Ensolarado (padrão), Chuva, Entardecer, Noite e Aleatório; no multiplayer quem hospeda escolhe e vale para todos na sala, sincronizado.
- Chuva: visual de chuva, pista molhada com reflexo, direção um pouco mais escorregadia (derrapagem maior, frenagem mais longa) sem injustiça — aviso claro antes da largada e colisão continua justa.
- Entardecer/noite: luz e céu mudam, faróis/iluminação da pista legíveis, obstáculos reconhecíveis com antecedência.
- Sem mudar traçado, itens ou balanceamento além do efeito da chuva. Só a V4 muda.
- Cenários regressivos do clima e da sincronização na sala.

## Entrega
- **Seletores:** combobox `Clima:` na tela inicial (abaixo de Direção/Tela ocupando a linha inteira via `.control-mode-weather`, mantendo Direção e Tela lado a lado sem truncar em 420px) e linha `Clima` na sala/lobby (mesmo estilo de “Jogadores na sala”). Opções: Ensolarado (padrão), Chuva, Entardecer, Noite e Aleatório. Padrões anteriores preservados (setinhas, retrato, ensolarado, sala 6).
- **Sincronização multiplayer (`v4/server.js` e `v4/jogo/index.html`):** segue o padrão de `roomSize`. O servidor guarda `weather` (escolha do anfitrião) e `raceWeather` (clima efetivo da corrida), valida (somente anfitrião, fora de corrida e valores da lista), envia `weather` em `welcome`, `lobby`, `hostChanged` e `confirmStart`, resolve `aleatorio` uma vez na largada e envia o clima efetivo no `start` (inclusive na reconexão durante a corrida). Convidado vê o seletor desabilitado refletindo a escolha do anfitrião. A escolha da tela inicial é enviada ao criar a sala; revanche mantém a escolha (e `aleatorio` sorteia novamente a cada largada).
- **Solo:** `aleatorio` resolve uma vez por corrida na largada (e sorteia de novo na revanche/reinício).
- **Chuva:** céu cinza, chuva caindo em traços diagonais e respingos leves na pista, faixa mais escura com reflexo especular mais forte e aviso claro durante a contagem (“Pista molhada e escorregadia — freie antes e cuidado nas curvas!”). Física ajustada com os mesmos valores para humano e IA (sem alterar colisão): resposta lateral com inércia/deslize (`latAccel: 5.8`, `latFriction: 3.1`, `driftFriction: 2.2`), drift lateral maior (`driftLatMult: 1.72` vs `1.5`), frenagem mais longa (`brakeDecel: 6.4` vs `9.5`), embalo ao soltar (`coastDecel: 1.9` vs `2.4`) e força centrífuga nas curvas (`curvePushMult: 1.24`). Nos demais climas a física permanece exatamente a original.
- **Entardecer:** céu/haze quentes e sol baixo com disco visível próximo ao horizonte.
- **Noite:** céu escuro com lua e estrelas, postes com halo e cone de luz acesos, janelas acesas nos prédios e faróis com halo no trânsito lateral, mantendo a pista e obstáculos legíveis.
- **Regressão:** novo arquivo `v4/testes/clima.test.js` incluído no script `test` de `v4/package.json`.

## Testes
- `cd v4 && npm test`: suíte completa verde (11 arquivos, incluindo `clima.test.js` com cenários `ca`–`cf`: seletores/padrões, funções puras/paletas/física da chuva × seca, criação com clima da tela inicial, bloqueio do convidado/inválido/em corrida, `aleatorio` igual para todos, reconexão com clima da corrida, revanche mantendo escolha e promoção de anfitrião preservando clima).
- `node --check` em `v4/server.js` e no `<script>` principal extraído de `v4/jogo/index.html`: sem erros de sintaxe.
- Servidor local (`node server.js`, porta 3415): `GET /` retornou 200 (554.517 bytes, com `weather-select` e `lobby-weather-select`) e `GET /healthz` retornou 200 `ok`.
- Conferência visual renderizada feita dos quatro climas (ensolarado, chuva, entardecer e noite) e do seletor; ajuste aplicado na tela inicial para `Clima:` ocupar a linha inteira abaixo de `Direção`/`Tela` sem truncar `Direção` em 420px.
- Pendente só validação no celular da Michele (sensação da pista molhada e legibilidade à noite).
