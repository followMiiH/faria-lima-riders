# V3-06 — Elenco em ordem alfabética, sem jogador pré-selecionado (V3 e V4)

Status: aberta em 2026-12-20, pedido da Michele

## Pedido

"Ordene os jogadores por ordem alfabética, na v3 e v4. Não deixe um jogador selecionado automaticamente, o jogador tem que escolher."

## Comportamento esperado (aplicar igual na V3 e na V4)

- A grade de escolha de jogador exibe os 20 corredores em **ordem alfabética pelo nome** (considerando acentos de forma natural em português), também nos filtros Patinete/Patins (alfabética dentro de cada filtro).
- **Nenhum jogador vem selecionado automaticamente** ao abrir a tela inicial: o jogador precisa escolher. Sem escolha, JOGAR e "Jogar com seus amigos" ficam desabilitados (com indicação clara de que falta escolher), e só habilitam após tocar num card.
- Depois de escolher, tudo funciona como hoje (destaque visual, detalhes, multiplayer sem duplicados, revanche mantém a escolha da corrida).
- A capa/tela inicial mantém Manu e Rubens em destaque visual na arte, sem selo de seleção.
- Só V3 e V4 mudam; V1 congelada, V2 intacta. Padrões retrato/setinhas mantidos.

## Testes

- Cenários novos nas duas versões: ordem alfabética nos três filtros; nenhum selecionado ao abrir; JOGAR desabilitado sem escolha e habilitado após escolher.
- Suítes completas da V3 e da V4 verdes; sites publicados e conferidos. Performance não executado.
