# V4-07 — Mais destaque para o bloco de seleção de personagem (V4)

Status: aberta em 2026-12-20, retorno da Michele (mesma mudança da V3-07, na V4)

## Retorno

"O bloco para selecionar o personagem está muito pequeno. Ele deveria ter mais destaque tanto na v3 quando na v4."

## Comportamento esperado

- Bloco "Escolha seu jogador" com destaque: título maior, cards/retratos maiores, toque confortável, seleção evidente.
- Tela inicial cabendo no celular em retrato sem rolagem desnecessária; comboboxes de direção/tela (V4-06), JOGAR, Ranking, amigos e "Como jogar" acessíveis; paisagem legível.
- Ordem alfabética, nenhum pré-selecionado, JOGAR desabilitado até escolher.
- Só a V4 nesta issue; V1 congelada, V2 intacta.

## Testes

- Cenários de layout/estrutura; suíte completa da V4 verde; site publicado e conferido. Performance não executado.
- Validação visual da Michele.

## Implementação (2026-12-20)

Mesma mudança da V3-07 na V4, só CSS: título 1.45→1.8rem (celular 1.6, paisagem 1.35); grade min(470px,56dvh), celular 38dvh, paisagem 34cqh; retratos 134/112/80px; nomes/detalhes/filtros maiores; capa reduzida para compensar. Comboboxes, ordem alfabética e sem pré-seleção mantidos. Cenário bn; suíte verde; site publicado e conferido. Validação visual da Michele pendente.
