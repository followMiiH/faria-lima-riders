# V4-12 — Detalhes visuais do HUD e da tela inicial

Status: concluída em 2026-12-22 (publicada; validação no celular pendente)

## Itens observados no site publicado

1. Linha amarela de depuração (FPS/céu) sobreposta ao selo de posição, ao botão ITEM e ao velocímetro durante a contagem regressiva.
2. Botões ITEM e especial (foguete) sobrepostos ao círculo do velocímetro e à barra de TURBO no canto inferior direito.
3. Nomes dos rivais sobrepostos ao número grande da contagem na largada.
4. Faixa vazia marrom-avermelhada acima da seção "Como jogar" na tela inicial, parecendo espaço não preenchido.
5. Seletores Direção/Tela abaixo da dobra na tela inicial (rolagem necessária para alcançá-los), se couber ajuste sem apertar o bloco de personagens.

## Comportamento esperado

- Nenhuma informação de depuração visível para o jogador (ou atrás de parâmetro explícito de depuração).
- ITEM/especial sem cobrir velocímetro/barra; todos os botões tocáveis sem sobreposição em retrato e paisagem, inclusive 360 px.
- Contagem legível, sem nomes por cima do número.
- Tela inicial sem faixa vazia; seletores acessíveis sem rolagem excessiva, mantendo destaque da escolha de personagem, ordem alfabética e ninguém pré-selecionado.
- Sem regressão de controles (setinhas + PULO multi-touch), itens, especial, multiplayer.
- Cenários regressivos novos/atualizados cobrindo geometria/ausência de depuração onde automatizável.
- Só a V4 muda; V1 congelada, V2/V3 intactas.

## Testes

- Roteiro de `doc/testes-regressivos.md` executado por completo.
- Site publicado conferido visualmente: tela inicial, contagem e corrida.
- Validação no celular da Michele.

## Correções aplicadas

1. Depuração só explícita (tecla F ou `?debug=1`); removida a exibição automática na contagem e nos primeiros segundos.
2. ITEM/especial acima do velocímetro/barra de TURBO (bottom 208 px no celular, subindo em telas maiores), sem cobrir o HUD.
3. Nomes dos rivais escondidos durante a contagem (o grid sorteado já identifica todos).
4. Causa da faixa vazia: faltava a regra de ocultação do aviso de inclinação; `.tilt-warning.hidden` agora some de verdade.
5. Seletores Direção/Tela lado a lado numa linha, logo após o JOGAR e antes de Ranking/Amigos.

Cenário regressivo `bs` em `v4/testes/toque.test.js`; roteiro de `doc/testes-regressivos.md` executado por completo e verde.
