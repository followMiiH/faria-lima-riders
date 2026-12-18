# V4-01 — Energéticos que não somem, com energia equilibrada pela posição

Status: concluída e mergeada em 2026-12-18 (serviço Render da V4 em criação)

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

## Implementação

- V4 criada em `v4/` como cópia completa da V3; `render.yaml` ganhou o serviço `faria-lima-riders-v4` sem alterar V1/V2/V3.
- Lata não some: coleta registrada por corredor (`takenBy`), uma vez por corredor por lata, inclusive bots e remotos; translúcida só na tela de quem já pegou.
- Carga equilibrada pela distância ao líder na coleta: +15% para o líder, curva suave até +100% (carga cheia) a 120 m atrás, teto na carga cheia; micro-impulso proporcional com teto. Valores em constantes ajustáveis (`CAN_CHARGE_MIN`, `CAN_CHARGE_MAX`, `CAN_GAP_FULL`).
- Multiplayer: anfitrião decide cada coleta e avisa a sala com carga/impulso calculados; servidor deduplica por lata+corredor e repassa os valores, para o aparelho do coletor aplicar exatamente o mesmo.
- IA busca latas que ainda não pegou; "Como jogar" e textos internos atualizados.
- Testes novos `v4/testes/energeticos.test.js` (an–ar) e cenário de servidor atualizado; suíte completa da V4 verde. Teste de performance não executado.
- Pendente: criação do serviço Render da V4 e validação de equilíbrio em jogo real.
