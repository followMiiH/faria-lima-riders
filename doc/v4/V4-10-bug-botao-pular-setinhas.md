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
