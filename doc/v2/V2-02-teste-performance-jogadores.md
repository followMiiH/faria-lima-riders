# V2-02 — Teste de performance: jogadores simultâneos na sala

Status: concluída em 2026-12-17 (delegada a pedido da Michele); limite publicado segue 6 — restringir/aplicar número novo é decisão posterior dela

## Estado atual

O limite hoje é **6 humanos por sala** (`LIMITE_JOGADORES = 6` em
`v2/server.js`), com a IA completando o grid até 6 corredores — herdado do
desenho da V1.

## Pedido da Michele (2026-12-17)

Incluir um teste de performance com busca binária, sendo **20 o limite
inicial**:

- Começa com 20 jogadores simultâneos na mesma sala.
- Se não funcionar, metade: 10.
- Se funcionar, aumenta metade do intervalo: 10 + (20-10)/2 = 15.
- Se funcionar, aumenta metade: 15 + (20-15)/2 ≈ 18.
- Se não funcionar, diminui metade: 15 - (20-15)/2 ≈ 13.
- E assim por diante até fechar o maior número estável.

Depois do resultado, restringir a quantidade de jogadores simultâneos ao
limite que o teste sustentar, com margem de segurança.

## Escopo

1. Harness de carga: clientes WebSocket simulados entrando na mesma sala,
   largando juntos e trocando posições na frequência real do jogo
   (~12 Hz por jogador) durante uma corrida simulada.
2. Para testar acima de 6, o limite da sala precisa ser configurável no
   ambiente de teste **sem mudar o limite publicado** nesta issue. O grid
   acima de 6 também precisa ser tratado no servidor para a largada não
   quebrar (slots/corredores), registrando o que a tela do jogo ainda não
   acomoda.
3. Critério de "funcionar" definido **antes** de rodar e registrado aqui:
   todos conectam e entram na sala, largada recebida por todos, troca de
   posições sustentada sem quedas, latência de entrega dentro de um teto
   declarado e nenhuma mensagem essencial perdida.
4. Executar a busca binária na ordem da Michele e registrar cada rodada
   (jogadores, resultado, latência, quedas) neste documento.
5. Concluir com o maior número estável e a recomendação de limite.

## Critério de "funcionar" (definido antes de rodar a busca)

Registrado antes da primeira rodada da busca binária; não foi afrouxado
depois de ver resultado. Cada rodada: servidor reiniciado/limpo com
`LIMITE_JOGADORES=N` (env só do processo de teste; o limite publicado
segue 6), N clientes WebSocket simulados na mesma sala, largada do
anfitrião e troca de posições a ~12 Hz (frequência e payload parecidos
com os do jogo) por **30 s**. Passa se, ao mesmo tempo:

- todos os N entram na sala e recebem a largada, com grid de
  `max(6, N)` corredores (IA só completa até 6; acima disso, sem IA);
- zero quedas/desconexões durante a rodada;
- ≥ 99% das posições entregues (cada posição deve chegar aos outros
  N−1 jogadores; contagem pelo que foi realmente enviado, com 500 ms
  de drenagem no fim);
- latência de entrega p95 ≤ **250 ms** (carimbo no payload, mesmo
  relógio — rede local simulada). Justificativa: a posição sai a cada
  ~83 ms; 250 ms são 3 ticks, teto generoso para rede local — acima
  disso a interpolação já mostraria os rivais atrasados de forma
  perceptível, mesmo sem contar a rede real dos celulares.

Arredondamento da busca: metade do intervalo arredondada para cima ao
subir e para baixo ao descer, sempre testando número ainda não testado,
até o maior que passa e o menor que falha ficarem adjacentes — ou 20
passar de primeira, caso em que o teto da busca é 20, sem extrapolar.

Limitação de ambiente: o teste local mede o servidor nesta máquina
(clientes e servidor no mesmo processo/relógio, loopback), **não** o
Render free (CPU compartilhada, região Oregon) nem a rede real dos
celulares. O número estável local é teto do servidor, não garantia de
experiência no ar; a recomendação aplica margem e registra a validação
pendente no Render/celulares. Nenhum teste de carga pesado é feito
contra produção.

## Fora do escopo desta issue

- Mudar o limite publicado de 6: isso vem depois, com o resultado na mão
  ("depois vamos restringir", nas palavras da Michele).
- Adaptar a tela/grid do jogo para mais de 6 corredores visíveis: registrar
  como pendência se o limite recomendado passar de 6.
- Qualquer alteração na V1 congelada.

## Critérios de aceite

1. Harness versionado em `v2/testes/` com instrução de como rodar.
2. Busca binária executada a partir de 20, com tabela de rodadas neste
   documento.
3. Recomendação de limite com margem, e o que falta para aplicá-la.
4. Testes existentes da V2-01 continuam verdes; limite publicado segue 6.

## Resultado (2026-12-17)

**20 passou de primeira** — a busca binária fechou na primeira rodada,
sem precisar descer para 10/15/18/13, e o teto da busca é 20 (não foi
extrapolado além, como combinado). Cada rodada: servidor reiniciado,
30 s de troca de posições a ~12 Hz.

| Rodada | Jogadores | Resultado | Latência mediana | Latência p95 | Entregas | Quedas | CPU servidor | Memória RSS |
|---|---|---|---|---|---|---|---|---|
| Busca binária nº 1 | 20 | **passou** | 2 ms | 6 ms | 136.021/136.021 (100%) | 0 | ~11,4% de 1 núcleo | ~76 MB |
| Simulação do cenário permanente (`npm run teste:performance`) | 20 | **passou** | 4 ms | 8 ms | 136.420/136.420 (100%) | 0 | ~10,3% de 1 núcleo | ~77 MB |

Todos os 20 entraram pelo código, receberam a largada com grid de 20
(sem IA, corredores sem duplicar) e sustentaram ~7.160 posições
enviadas virando ~136 mil entregas (fan-out N×(N−1)) sem perder
nenhuma. Folga grande contra o critério: p95 de 6–8 ms contra teto de
250 ms, entregas 100% contra piso de 99%.

Checagem leve em produção (sem carga): `GET /healthz` do site publicado
respondeu `ok`, HTTP 200 em 1,02 s / 0,29 s / 0,60 s em três tentativas
(a primeira inclui o despertar típico do Render free). Nenhum teste de
carga foi feito contra produção.

### Maior número estável e recomendação

- **Maior número estável medido: 20 jogadores simultâneos** — que é
  também o teto natural do elenco (20 corredores sem duplicar) e o
  teto que a Michele fixou para a busca. O servidor, nesta máquina,
  não é o gargalo: ~11% de um núcleo e p95 de um dígito.
- **Recomendação de limite para publicar, quando ela decidir
  restringir/aplicar: 12 jogadores**, com margem de 40% abaixo do
  teto medido. Motivos da margem: o teste local não mede o Render free
  (CPU compartilhada, Oregon) nem a rede real dos celulares; o fan-out
  cresce com N×(N−1) (12 jogadores = 132 mensagens/tick contra 380 com
  20, 65% menos); cada celular precisa desenhar/interpolar todos os
  rivais; e a pista tem 3,2 m de largura — 20 corredores em 10
  fileiras é outro jogo em termos de colisão e leitura visual. Subir
  de 12 para até 20 só depois de adaptar a tela e validar no ar com
  aparelhos reais.
- O limite publicado **continua 6** nesta issue. O servidor ganhou a
  env `LIMITE_JOGADORES` (2–20, padrão 6) só para o teste local; sem a
  variável no Render, nada muda no ar. O grid acima de 6 já é tratado
  no servidor (slots gerados para N, IA só completa até 6).

### Cenário permanente e roteiro (complemento da Michele)

- O número fechado virou cenário permanente nomeado: **sala com 20
  jogadores simultâneos**, em `npm run teste:performance` (em `v2/`),
  fora do `npm test` para a suíte regressiva continuar rápida. Foi
  simulado nesta issue e passou (segunda linha da tabela).
- Roteiro próprio em `doc/v2/roteiro-teste-performance.md`: objetivo,
  quando executar, pré-requisitos, passo a passo (cenário e busca
  binária em `v2/testes/busca-performance.js`), critério,
  interpretação de latência/quedas/CPU, registro e atualização do
  número.
- O teste de performance não faz parte da suíte regressiva e só é
  executado quando solicitado pela responsável pelo projeto (ver
  roteiro).

### Pendências para aplicar um limite acima de 6

1. Adaptar a tela do jogo: lobby, grid/largada e corrida foram
   desenhados para 6 corredores visíveis; acima disso precisa de
   desenho (lista da sala, fileiras de largada, leitura dos rivais).
2. Validar no Render publicado e entre celulares reais em redes
   diferentes com a sala cheia no número escolhido — o teste local não
   cobre CPU compartilhada nem rede móvel.
3. Decisão da Michele sobre o número final (recomendado: 12) e só então
   mudar o padrão/`LIMITE_JOGADORES` no Render, em issue própria.
