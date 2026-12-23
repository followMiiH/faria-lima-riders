# V4-16 — Equipes 3x3

Status: publicada em 2026-12-23 (conferência visual renderizada do seletor, lobby, grid de largada e resultado feita; pendente só validação no celular/com amigos)

## Comportamento esperado
- Modo de sala Individual (padrão) ou Equipes 3x3, escolhido por quem hospeda; grade de 6 dividida em dois times de 3, bots completam mantendo 3x3, times visíveis no lobby (cores/nomes) e durante a corrida (identificação discreta).
- Resultado mostra ranking individual com selo/cor do time e placar completo dos dois times pela soma das posições (menor soma vence; empate declarado), com comemoração do time vencedor ou dos dois times no empate.
- Solo contra bots também pode jogar em equipes. Sem mudar física/itens; item/especial continuam individuais.
- Só a V4 muda. Cenários regressivos de divisão, soma e empate.

## Entrega
- Seletor `Modo:` na tela inicial e no lobby, com `Individual` como padrão e `Equipes 3x3` como opção. O anfitrião controla o modo; convidados apenas visualizam a escolha.
- Em Equipes 3x3, a sala é forçada para 6 e o grid sempre é completado com bots. O lobby mostra as vagas de bot de cada time. O anfitrião não pode reduzir o tamanho enquanto o modo estiver ativo; ao voltar para Individual, o seletor de tamanho é liberado.
- Times Azul e Laranja são atribuídos de forma determinística pela ordem de entrada, alternando humanos e preenchendo as vagas de cada time com bots. No solo, o corredor humano e os dois primeiros bots ficam no primeiro time, contra os três bots do segundo.
- O modo e os times seguem no `welcome`, `lobby`, `hostChanged`, `confirmStart`, `start` e na reconexão durante a corrida. Revanche e promoção de anfitrião preservam o modo.
- A corrida mantém ranking individual, acrescenta selo/cor de time, marcadores coloridos, identificação na contagem e placar completo pela soma das posições. Empates são declarados; a cena final comemora os membros do time vencedor — ou os dois times no empate — e o som segue o resultado coletivo.
- Física, traçado e itens permanecem inalterados e individuais. O “Como jogar” explica a escolha de modo, a grade fixa e o preenchimento por bots.

## Testes
- `cd v4 && npm test`: suíte completa verde, incluindo `equipes.test.js` com seletores, divisão solo/3x3, placar/empate, criação/rejeição de modo, bloqueios, sala 6, grid 3x3, reconexão durante corrida, promoção de anfitrião e tentativa de mudança durante corrida.
- `node --check v4/server.js` e validação do JavaScript principal extraído de `v4/jogo/index.html`: sem erros de sintaxe.
- `node v4/testes/equipes.test.js`: verde.
- Site publicado conferido: HTTP 200, `/healthz` ok e HTML idêntico ao publicado; conferência visual renderizada (420×900) do seletor Modo na tela inicial, lobby em Equipes 3x3 com selos e vagas de bots por time, grid de largada com selos Azul/Laranja e resultado com placar e comemoração do time vencedor.
- Pendente só validação no celular/com amigos (sala real com vários aparelhos e sensação do modo).
