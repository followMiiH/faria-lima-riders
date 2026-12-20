# V3-07 — Mais destaque para o bloco de seleção de personagem (V3 e V4)

Status: aberta em 2026-12-20, retorno da Michele

## Retorno

"O bloco para selecionar o personagem está muito pequeno. Ele deveria ter mais destaque tanto na v3 quando na v4."

## Comportamento esperado (igual na V3 e na V4)

- O bloco "Escolha seu jogador" ganha **destaque visual claro** na tela inicial: título maior/mais legível, cards/retratos maiores, área de toque confortável, seleção evidente ao tocar.
- A tela inicial continua cabendo sem rolagem desnecessária no celular em retrato; capa, JOGAR, Ranking, "Jogar com seus amigos", seletores de direção/tela e "Como jogar" seguem acessíveis e legíveis (pode reorganizar tamanhos/espaçamentos, sem remover nada).
- Ordem alfabética e nenhum pré-selecionado (V3-06/V4-05) mantidos; JOGAR desabilitado até escolher.
- Paisagem também legível, sem sobreposição.
- Só V3 e V4 mudam; V1 congelada, V2 intacta.

## Testes

- Cenários de layout/estrutura nas duas versões (bloco presente, cards maiores que antes por medida de CSS, sem pré-seleção).
- Suítes completas da V3 e da V4 verdes; sites publicados e conferidos. Performance não executado.
- Validação visual da Michele no celular.

## Implementação (2026-12-20)

Aplicada igual na V3 e na V4, só CSS da tela inicial: título "Escolha seu jogador" 1.45→1.8rem (celular 1.3→1.6, paisagem 1.15→1.35); área rolável da grade min(338px,42dvh)→min(470px,56dvh) (celular 21→38dvh, paisagem 26→34cqh); retratos 104→134px (celular 86→112, paisagem 62→80); nomes e botão Detalhes maiores (toque 40px no celular); filtros 44px; capa reduzida para compensar (desktop 260→200px máx., celular 190→135, paisagem 110→84). Ordem alfabética, sem pré-seleção e JOGAR desabilitado mantidos. Cenário bn em `testes/elenco.test.js` nas duas versões; suítes completas verdes; sites publicados e conferidos. Validação visual da Michele pendente.
