# V4-12 — Detalhes visuais do HUD e da tela inicial

Status: aberta em 2026-12-22, aprovação da Michele após conferência visual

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
