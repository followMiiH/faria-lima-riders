# V4-03 — Itens estilo kart: casca de banana e capacete

Status: aberta em 2026-12-18

## Pedido da Michele

"Vamos colocar outros objetos na pista, estilo Mario kart. Por exemplo, para começar, quem está mais na frente pega casca de banana para colocar na pista, quem está mais atrás pega um capacete e joga no jogador da frente."

## Comportamento esperado

- **Caixas de item** na pista em pontos definidos da corrida. Quem passa por uma caixa recebe um item conforme a posição: **na frente → casca de banana**; **atrás → capacete** (limiar inicial para teste: metade da frente banana, metade de trás capacete). Um item por vez; caixa reaparece após alguns segundos para os próximos.
- **Botão de item** na tela (e tecla no computador) mostrando o item guardado; tocar usa o item.
- **Casca de banana**: soltada atrás do corredor, fica na pista; quem passar por cima escorrega (perde velocidade/rodopia brevemente, sem eliminação). Visível de longe, some após atingir alguém ou após um tempo.
- **Capacete**: jogado para a frente na direção da pista; se acertar o jogador da frente, ele perde velocidade brevemente (estrela/impacto leve, sem tela tremendo). Se errar, some.
- Bots também pegam e usam itens com comportamento simples e justo; multiplayer consistente (item, banana na pista e acerto iguais em todos os aparelhos). Quem estiver de foguete (V4-02) não é afetado.
- Colisão justa e leitura clara (regras do projeto): itens vistos com antecedência, sempre há como desviar da banana. "Como jogar" atualizado.
- Só a V4 muda; padrões e retrato mantidos.

## Testes

- Cenários automatizados novos: item por posição (frente banana, atrás capacete), uso da banana e escorregão de quem passa, capacete acertando e errando, foguete imune, consistência multiplayer.
- Suíte completa da V4 verde; site publicado e conferido; V1/V2/V3 intactas.
- Teste de performance não é executado nesta issue.
- Validação de equilíbrio/diversão pela Michele/Rubão.
