# V4-05 — Elenco em ordem alfabética, sem jogador pré-selecionado (V4)

Status: concluída e publicada em 2026-12-20 (mesma mudança da V3-06)

## Pedido

"Ordene os jogadores por ordem alfabética, na v3 e v4. Não deixe um jogador selecionado automaticamente, o jogador tem que escolher."

## Comportamento esperado

- Grade de escolha com os 20 corredores em **ordem alfabética pelo nome** (acentos naturais em português), também nos filtros Patinete/Patins.
- **Nenhum jogador selecionado automaticamente**: JOGAR e "Jogar com seus amigos" desabilitados até o jogador escolher um card, com indicação clara.
- Após escolher, fluxo atual intacto (multiplayer, itens, especial, revanche mantém escolha).
- Só a V4 muda nesta issue (a V3 tem a V3-06); V1 congelada, V2 intacta.

## Testes

- Cenários novos: ordem alfabética nos filtros; sem seleção inicial; botões desabilitados/habilitados.
- Suíte completa da V4 verde; site publicado e conferido. Performance não executado.

## Implementação (2026-12-20)

- Grade e seletor do lobby em ordem alfabética pt-BR (`castOrder`), sem reordenar o CAST interno; filtros alfabéticos. Sem card em destaque; Manu/Rubens em destaque só na capa.
- Ninguém pré-selecionado: JOGAR e "Jogar com seus amigos" desabilitados até escolher; Enter, sala e convite `?sala=` exigem a escolha (convite espera e entra após escolher). Revanche/itens/especial intactos.
- Mesma mudança da V3-06. Cenários bk–bm em `testes/elenco.test.js`; suíte completa verde; site publicado e conferido. Performance não executado.
