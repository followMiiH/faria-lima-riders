# Roteiro de teste de performance — jogadores simultâneos

No espírito do roteiro dos testes regressivos: documento próprio, passo a
passo repetível, para medir quantos jogadores simultâneos uma sala do
multiplayer sustenta sem degradar a corrida.

## Quando este roteiro roda

Este teste não faz parte da suíte regressiva e não roda automaticamente:
só é executado quando solicitado pela responsável pelo projeto, por
exemplo após mudança no servidor de salas, no protocolo de posições ou
no plano de hospedagem.

## Objetivo

Encontrar o maior número de jogadores simultâneos na mesma sala que o
servidor sustenta com a corrida saudável, e manter esse número como
cenário permanente de teste, para restringir o limite publicado com
margem de segurança.

**Número atual do cenário: 20 jogadores simultâneos** (fechado na V2-02,
2026-12-17: passou de primeira na busca binária, que tinha 20 como
teto — ver `doc/v2/V2-02-teste-performance-jogadores.md`).

## Quando executar

- Quando a responsável pelo projeto solicitar. Exemplos do que pode
  justificar: alteração no servidor de salas ou no fan-out de
  posições, mudança de plano/região de hospedagem, relato de
  travamento com sala cheia, proposta de subir o limite publicado de
  jogadores.

Não faz parte da suíte regressiva (`npm test`): é comando separado,
justamente para a regressão continuar rápida e para a regra acima valer.

## Pré-requisitos

- Node ≥ 18, sem dependências npm (harness usa só módulos nativos).
- Estar na pasta `v2/` do repositório.
- Nenhum segredo/token envolvido. O teste sobe o servidor local como
  processo filho com `LIMITE_JOGADORES=N` só para esse processo; o
  limite publicado (padrão 6, sem a variável) não muda.
- **Nunca** fazer teste de carga pesado contra o site publicado
  (produção). No máximo uma checagem leve de `/healthz`, declarada à
  parte.

## Passo a passo

### A. Cenário permanente (número já fechado)

Simula a sala com o número atual do cenário (hoje 20) por 30 s:

```bash
cd v2
npm run teste:performance
```

Equivale a `node testes/carga.js 20`. Para uma rodada mais curta ou
longa: `DURACAO_MS=60000 node testes/carga.js 20`.

O harness sobe o servidor limpo, conecta N clientes WebSocket
simulados na mesma sala pelo código (corredores distintos), o anfitrião
larga, todos trocam posições a ~12 Hz com payload parecido com o do
jogo, e imprime um JSON com entradas, largada, entregas, latência
mediana/p95, quedas, CPU e memória do servidor.

### B. Busca binária (redescobrir o número)

Só quando o objetivo for fechar um número novo (ex.: teto maior, ou o
cenário atual começar a falhar):

```bash
cd v2
npm run teste:performance:busca
```

Desenho da Michele: começa em 20; se falhar, metade (10); se passar,
sobe metade do intervalo (15, depois ~18); se falhar, desce metade
(~13); continua até o maior que passa e o menor que falha ficarem
adjacentes — ou o teto passar de primeira, sem extrapolar além dele
sem ela pedir. Cada rodada reinicia o servidor e dura 30 s
(`DURACAO_MS` ajusta).

## Critério de passar/falhar

Definido antes da primeira busca (V2-02) e mantido: **não afrouxar
depois de ver resultado**. Uma rodada passa se, ao mesmo tempo:

- todos os N entram na sala e recebem a largada, grid de `max(6, N)`;
- zero quedas/desconexões durante a rodada;
- ≥ 99% das posições entregues (cada posição chega aos outros N−1;
  contagem pelo enviado real, 500 ms de drenagem no fim);
- latência de entrega p95 ≤ 250 ms (posição a cada ~83 ms; 250 ms são
  3 ticks — teto generoso para rede local simulada).

Código de saída 0 = passou; 1 = falhou.

## Como interpretar

- **Latência mediana/p95**: tempo entre um cliente enviar a posição e
  os outros receberem, mesmo relógio (loopback). Mede o servidor e o
  fan-out, não a internet. p95 perto do teto em rede local significa
  que, somando a rede real dos celulares, a interpolação vai mostrar
  rivais atrasados — trate como sinal de reduzir o número.
- **Entregas < 100%**: posições perdidas no caminho (servidor
  descartando por taxa, socket lento, processo saturado). Abaixo de
  99% a rodada falha mesmo sem quedas.
- **Quedas**: qualquer desconexão reprova a rodada; investigar se foi
  o servidor (timeout de heartbeat, erro) ou o harness.
- **CPU do servidor** (`cpuPctUmNucleo`): fração de um núcleo durante a
  rodada. O fan-out cresce com N×(N−1); dobrar jogadores quase
  quadruplica as mensagens. CPU local baixa não garante o Render free
  (CPU compartilhada, Oregon): é teto do servidor, não da experiência.
- **Memória (RSS)**: acompanhar crescimento entre rodadas; salto grande
  sugere vazamento (ex.: fila de mensagens acumulando).

Limitação de ambiente, sempre declarar no registro: teste local
(clientes e servidor na mesma máquina) não mede Render free nem rede
real de celular. A recomendação de limite publicado aplica margem
sobre o número local e pede validação no ar com aparelhos reais antes
de subir o limite.

## Como registrar o resultado

1. Na issue que autorizou a execução: tabela de rodadas (jogadores,
   passou/falhou, latência mediana/p95, % de entregas, quedas, CPU),
   maior número estável e recomendação com margem.
2. Se o número mudar, atualizar este roteiro (número do cenário,
   abaixo) e o script `teste:performance` em `v2/package.json` no
   mesmo commit, citando a issue e a data.
3. Reportar à Michele em português com a tabela e a recomendação —
   mudar o limite publicado é decisão posterior dela ("depois vamos
   restringir"), nunca automática a partir do teste.

## Como atualizar o número do cenário

Quando uma busca autorizada fechar número novo:

1. Trocar o N em `teste:performance` (`v2/package.json`) e o número
   neste roteiro e no cabeçalho de `v2/testes/carga.js`.
2. Rodar o cenário novo uma vez (`npm run teste:performance`) e
   registrar o resultado na issue.
3. Se o novo número passar de 6, registrar as pendências para aplicar
   como limite publicado: tela/grid do jogo acima de 6 corredores,
   elenco de 20 corredores sem duplicar (teto natural), validação no
   Render e entre celulares reais em redes diferentes.
