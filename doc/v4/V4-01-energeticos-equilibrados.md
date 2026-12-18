# V4-01 — Energéticos que não somem, com energia equilibrada pela posição

Status: aberta em 2026-12-18

## Pedido da Michele

Nova versão V4, como a V3, com três features (esta é a primeira). Sobre os energéticos: "Quando os jogadores da frente pegarem os energéticos, eles não podem sumir. Na verdade, quanto mais atrás um jogador estiver, mais energia o energético precisa fornecer para deixar o jogo mais equilibrado e com mais chances para todos."

## Comportamento esperado

- A V4 nasce em `v4/` + `doc/v4/` como cópia completa da V3 (multiplayer com sala/código, tamanho da sala, resultado com todos os reais, direção setinhas/inclinar, retrato/paisagem, servidor próprio). V1 congelada, V2 e V3 intactas. Serviço próprio `faria-lima-riders-v4` no Render, publicado da `main`.
- As latas de energético **não somem** ao serem pegas: cada corredor pode coletar a mesma lata (uma vez por corredor por lata), inclusive bots e jogadores remotos. Visualmente a lata continua na pista para quem ainda não pegou; para quem já pegou, pode ficar translúcida/apagada só na tela dele.
- A energia fornecida escala pela **posição/distância para o líder** no momento da coleta: quem lidera recebe pouco; quanto mais atrás, mais carga, até um teto (carga cheia). Valores iniciais para teste, fáceis de ajustar: líder +15%, crescendo conforme a distância até +100% para quem estiver bem atrás. Micro-impulso imediato acompanha proporcionalmente.
- Vale igual para bots e multiplayer: a coleta é por corredor, sem disputa que apague a lata para os outros; estado consistente entre aparelhos (ninguém coleta a mesma lata duas vezes).
- "Como jogar" atualizado explicando a regra nova.
- Padrões mantidos: retrato e setinhas; retrato sem alteração de layout/sensação.

## Testes

- Cenários automatizados novos: lata coletável por dois corredores diferentes; mesmo corredor não coleta duas vezes; energia maior para quem está atrás e menor para o líder, com teto; multiplayer consistente.
- Suíte completa da V4 (`npm test` em `v4/`) verde.
- Site da V4 publicado e conferido; V1/V2/V3 intactas.
- Teste de performance não é executado nesta issue.
- Validação de equilíbrio em jogo real pela Michele/Rubão.
