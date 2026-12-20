# V3-08 — Banner sem cortar rostos e cards de personagem alinhados (V3 e V4)

Status: aberta em 2026-12-20, retorno da Michele após a V3-07/V4-07

## Retorno

"O banner ficou com um enquadramento ruim, porque não está mostrando mais o rosto dos personagens. O quadro dos personagens ficou um pouco melhor, mas podemos diminuir a altura do bloquinho que cada personagem fica. A foto do personagem deve ser quadrada e alinhada ao topo, porque se o nome fica muito grande, algumas ficam no topo enquanto outras não."

## Comportamento esperado (igual na V3 e na V4)

- **Banner/capa**: enquadramento que **mostra os rostos dos personagens** (ajustar object-position/altura da capa para não cortar cabeças), mantendo o bloco de escolha com destaque.
- **Cards de personagem mais baixos** que os atuais, com a **foto quadrada alinhada ao topo** do card: todas as fotos começam na mesma linha, independente do tamanho do nome (nome abaixo da foto, área de nome com altura consistente, sem empurrar a foto).
- Seleção evidente, ordem alfabética, nenhum pré-selecionado, JOGAR desabilitado até escolher — mantidos.
- Tela inicial cabendo no celular em retrato; paisagem legível; V4 mantém comboboxes, V3 mantém botões.
- Só V3 e V4 mudam; V1 congelada, V2 intacta.

## Testes

- Cenários de CSS/estrutura nas duas versões (foto quadrada aspect-ratio 1, alinhada ao topo, card mais baixo, capa com object-position que preserva rostos).
- Suítes completas da V3 e da V4 verdes; sites publicados e conferidos. Performance não executado.
- Validação visual da Michele.
