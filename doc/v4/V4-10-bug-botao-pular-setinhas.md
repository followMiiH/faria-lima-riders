# V4-10 — Bug no botão de pular jogando pelas setinhas

Status: aberta em 2026-12-22, relato da Michele

## Relato

"A v4 está com um bug no botão de pular quando joga pelas setinhas."

## Comportamento esperado

- Jogando com direção pelas **setinhas**, o botão **PULO** responde sempre: toque rápido, toque segurando uma setinha com outro dedo (multi-touch direção + pulo), alternando direção e pulando, em retrato e paisagem (inclusive tela cheia).
- Diagnosticar a causa antes de corrigir (registro de toque, sobreposição de botões ITEM/especial, ordem de eventos, latch do pulo) e registrar na issue.
- Sem regressão: setinhas última-direção-vence, turbo/freio, item/especial, inclinar, multiplayer.
- Cenário automatizado novo cobrindo a sequência que reproduz o bug, incluído na suíte regressiva (ver roteiro de testes regressivos).
- Só a V4 muda; V1 congelada, V2/V3 intactas.

## Testes

- Suíte regressiva completa da V4 verde (roteiro em `doc/testes-regressivos.md`).
- Site publicado conferido visualmente no fluxo (tela inicial monta, escolha, largada, pulo respondendo em simulação).
- Validação no celular da Michele jogando pelas setinhas.

## Diagnóstico e correção (2026-12-22)

Causa: com as setinhas visíveis, a soma dos três clusters de botões (direção + item/especial + FREIO/TURBO/PULO ≈ 439 px) passava da largura do celular (360–412 px). Os clusters tinham `pointer-events: auto` e o cluster de item, levantado no meio, invadia a área das ações e interceptava/roubava toques do PULO (e o PULO podia ficar comprimido/fora). No modo inclinar as setinhas somem, por isso o bug só aparecia jogando pelas setinhas.

Correção: clusters com `pointer-events: none` (só os botões recebem toque) e cluster de item/especial posicionado acima das ações, fora da linha principal — direção + ações cabem em 360 px sem sobreposição, em retrato e paisagem. Cenário regressivo `br` em `v4/testes/toque.test.js`.
