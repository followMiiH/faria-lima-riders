# Faria Lima Riders V4 — servidor de salas

A V4 é a V3 com itens e equilíbrio novos. As **latas de energético não somem** (V4-01): cada corredor coleta a mesma lata uma vez, e a carga escala pela distância até o líder (+15% para quem lidera, até carga cheia para quem está bem atrás), com micro-impulso proporcional. Há também **três itens especiais de foguete** por corrida (V4-02/V4-04): cada um é consumido ao ser pego (some para todos) e cada pessoa pega no máximo um por corrida, bots incluídos. Pegar guarda o especial; o botão 🚀 ao lado do botão ITEM (ou a tecla R) ativa quando a pessoa quiser: 10 segundos de foguete brilhando, flutuando e sem colidir com obstáculos, objetos nem outros jogadores, com contagem na tela e pouso suave ao fim. Bots guardam e usam com critério simples. E há **caixas de item estilo kart** (V4-03): seis pela pista; quem passa guarda um item conforme a posição — metade da frente recebe casca de banana (solta atrás, quem passa por cima escorrega e rodopia), metade de trás recebe capacete para jogar no jogador da frente; um item por vez, caixa reaparece em 6 s, botão ITEM na tela ou tecla Q, bots também pegam/usam/desviam, e de foguete ninguém é afetado. O servidor de salas é o mesmo da V3, com a decisão de coleta por corredor.

Servidor Node.js puro para o lobby e retransmissão da corrida multiplayer. Não há dependências npm nem segredos. O processo serve a pasta `jogo/` na raiz HTTP e aceita WebSocket RFC 6455 em `/ws`.

## Como rodar

Coloque o `index.html` e os assets em `jogo/` e execute:

```bash
node server.js
# ou
npm start
```

A porta é `process.env.PORT || 3000`; o bind é `0.0.0.0`. O endpoint `GET /healthz` responde `ok`. Para testar, use `npm test`.

No Render, crie um serviço **Web Service** chamado `faria-lima-riders-v4`, ambiente Node, root directory `v4`, build `npm install --omit=dev` (não existem dependências) e start `npm start`, health check `/healthz` (configuração já declarada no `render.yaml` da raiz do repositório). O Render fornece `PORT` automaticamente.

## Arquitetura

`server.js` usa apenas módulos nativos (`http`, `net`, `fs`, `path` e `crypto`). O handshake WebSocket calcula `Sec-WebSocket-Accept`; o parser trata texto, máscaras obrigatórias do cliente, payloads 126/127, ping/pong, close e fragmentação por continuation. O cliente nunca precisa conhecer um pacote WebSocket externo.

As salas têm código de seis caracteres, no máximo seis humanos por padrão (limite publicado; a env `LIMITE_JOGADORES`, 2–20, só existe para o teste de performance local da V2-02 e não é definida no Render), anfitrião, seleção de elenco, estado de corrida e decisões de latas. Desde a V2-03, quem cria a sala escolhe quantos jogadores ela terá (2 a 6, padrão 6): o tamanho é o total da corrida e o teto de humanos, convidados veem o número em tempo real e só o anfitrião altera, nunca abaixo dos presentes. O servidor é autoridade do lobby: valida entrada, personagens, largada, reconexão e retransmissão. A simulação da IA permanece no anfitrião, conforme o protocolo da V1.

## Protocolo resumido

Cliente envia `create`, `join`, `rejoin`, `cast`, `roomSize`, `weather`, `raceMode`, `championship`, `champResult`, `start`, `startCancel`, `state`, `states`, `can`, `rocket`, `itemreq`, `itembox`, `itemuse`, `itemhit`, `raceEnd` ou `bye`. O servidor envia `welcome`, `lobby`, `castAssigned`, `notice`, `reject`, `confirmStart`, `start`, `championship`, `states`, `can`, `rocket`, `itemreq`, `itembox`, `itemuse`, `itemhit`, `left` e `hostChanged`; `welcome`/`lobby`/`hostChanged`/`confirmStart`/`start` carregam `roomSize`, `weather`, `raceMode`, `championship` (0, 3 ou 5) e `champ` (classificação acumulada do campeonato, ou `null`).

`start` exige anfitrião e pelo menos dois humanos conectados. Com humanos igual ao tamanho da sala, larga direto. Faltando gente, o servidor não larga e responde `confirmStart` só ao anfitrião, que escolhe: `start` com `fill: 'bots'` completa o grid com IA até o tamanho; `fill: 'adjust'` larga só com os humanos presentes, sem bots, e o tamanho da sala vira esse número; cancelar (`startCancel` ou fechar a pergunta) não larga. Gera `seed`, embaralha os slots do grid com `mulberry32` (slots em duas colunas, fileiras a cada 3,5 m) e cria entradas humanas em ordem de entrada. A resposta inclui `startInMs: 400`.

Cada jogador recebe um token de reconexão no `welcome`. Uma queda sem `bye` mantém o lugar como `connected:false` durante `FARIA_GRACE_MS` (padrão de 45 s). `rejoin` com código e token restaura o mesmo id, personagem e papel de anfitrião. Quando o anfitrião sai definitivamente, o humano conectado mais antigo é promovido.

## Decisões e limites

- `castIdx` inválido ou ocupado recebe o primeiro personagem livre e uma mensagem genérica em português; não são expostos nomes do elenco.
- Durante a corrida, `cast` é ignorado e `join` é rejeitado.
- `state` força o `id` do remetente; números não finitos são descartados. O limite simples é 40 mensagens de `state` por segundo por conexão (a corrida usa ~12 Hz).
- `can` e `rocket` só são aceitos do anfitrião e a primeira decisão por item+corredor vence; repetidas são ignoradas (o item continua disponível para os outros corredores).
- Itens (V4-03): `itembox`/`itemuse`/`itemhit` só são aceitos do anfitrião, com dedupe pela sequência do evento; `itemreq` é o pedido de uso do convidado, repassado com o remetente para o anfitrião validar e confirmar no `itemuse` — caixa, banana/capacete em cena e acerto são iguais em todos os aparelhos.
- Campeonato (V4-17): `championship` 0 (corrida única, padrão), 3 ou 5, só o anfitrião muda e só no lobby; mudar o valor zera o campeonato em andamento. O anfitrião reporta a ordem de chegada em `champResult` e o servidor acumula os pontos por posição (10-8-6-4-2-1, bots iguais) e transmite `championship` com a classificação para todos; resultado repetido/fora de ordem é ignorado. Nas corridas seguintes os mesmos bots e times voltam ao grid; quem sai mantém os pontos na tabela sem travar a sala, e quem entra no meio começa zerado. Em equipes, o total do time soma os pontos dos membros. O modo não muda com campeonato em andamento.
- Salas só são removidas quando ficam sem jogadores (quem caiu mantém o lugar durante a graça, mesmo se todos caírem); o `raceEnd` libera a revanche quando todos os humanos conectados do grid terminaram — um jogador que termina antes não libera a sala no meio da corrida dos outros. Quem reconecta durante a corrida recebe de novo o `start` com o grid para retomar; se o anfitrião saiu de vez e ninguém estava conectado, quem reconectar primeiro vira anfitrião.
- A proteção contra path traversal resolve o caminho final e exige que ele permaneça dentro de `jogo/`. `index.html` não é armazenado em cache; assets têm cache de uma hora.
- O servidor não persiste salas em disco: reinício do processo encerra todas as salas, por desenho e para manter o servidor sem dependências.

## Teste de performance

Cenário permanente: sala com **20 jogadores simultâneos** (número fechado na V2-02), fora da suíte regressiva para ela continuar rápida:

```bash
npm run teste:performance        # cenário de 20 jogadores, 30 s
npm run teste:performance:busca  # busca binária a partir de 20
```

Roteiro completo em `../doc/v2/roteiro-teste-performance.md`. O teste de performance só é executado quando solicitado pela responsável pelo projeto — nunca automaticamente em rotinas/issues seguintes.
