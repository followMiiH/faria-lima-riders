# V4-03 — Itens estilo kart: casca de banana e capacete

Status: concluída e publicada em 2026-12-18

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

## Implementação

- **Caixas de item**: seis pela pista (âncoras em 150/330/470/640/790/920 m, posições validadas longe de obstáculos, latas, foguetes, cruzamentos e da ilha), cubo ciano com "?" flutuando e anel no chão. Quem passa guarda um item pela posição no momento da coleta: metade da frente (1º–3º de 6) recebe **casca de banana**, metade de trás (4º–6º) recebe **capacete**. Um item por vez — quem já guarda passa sem pegar — e a caixa reaparece após **6 s**.
- **Uso**: botão **ITEM** na tela (mostra 🍌/🪖 do item guardado, levantado no meio sem apertar direção/ação, retrato e paisagem) e tecla **Q** no computador (2P local: vírgula). O item guardado também aparece em pill no HUD e no rótulo dos rivais.
- **Casca de banana**: soltada 2,2 m atrás, amarela e grande com anel suave, visível de longe. Quem passa por cima escorrega: velocidade cai para **38%** e rodopia por **1,1 s** (sem eliminação, sem tela tremendo). Contato justo no trecho varrido; dá para desviar (faixa de 3,2 m) ou **pular por cima**. Some ao atingir alguém ou após **25 s** (pisca nos 3 s finais); o dono tem 1 s de graça ao soltar.
- **Capacete**: arremessado para a frente a partir de 1,6 m à frente, velocidade do corredor + 11 m/s (mínimo 23 m/s), alcance de **42 m**. Acertando o jogador da frente, ele cai para **45%** da velocidade e atordoa 1,1 s, com estrelas/partículas e sem tremida. Errando, some no fim do alcance.
- **Foguete imune**: quem está de foguete (V4-02) atravessa banana e capacete sem efeito; o capacete segue e pode acertar o próximo. Quem já está rodopiando não leva outro acerto em cadeia.
- **Bots**: buscam caixa quando não guardam item, desviam de banana na pista e usam o item com critério simples (banana com alguém atrás a 5–24 m, capacete com alguém à frente alinhado a 5–30 m, ou após guardar por 9 s), com decisão espaçada por corredor.
- **Multiplayer consistente**: como nas latas/foguete, o anfitrião decide coleta (com o item já definido pela posição), uso e acerto, e avisa a sala (`itembox`/`itemuse`/`itemhit`, com dedupe por sequência no servidor). O convidado pede o uso (`itemreq`) e o item só sai da mão na confirmação do anfitrião, com banana/capacete nascendo na mesma posição em todos os aparelhos; a vítima remota aplica o efeito no aparelho dela, e item guardado/rodopio viajam no estado de rede para os rótulos. Sala continua com limite de 6.
- "Como jogar" atualizado; padrões retrato/setinhas e o modo retrato não foram alterados; V1/V2/V3 intactas.

## Testes realizados

- Novos cenários automatizados em `v4/testes/itens.test.js` (ax–be), extraindo as funções reais do `index.html`: item por posição (6, 4 e 2 corredores), efeito do escorregão/capacetada e foguete imune, contato justo com a casca (encosta/desvia/pula/foguete/graça do dono), capacete acertando o primeiro, errando e sumindo, atravessando o foguete; coleta por posição com um item por vez, respawn e aviso à sala, convidado sem decidir; uso banana atrás/capacete para a frente, pedido do convidado e validação do anfitrião; acertos em cena decididos pelo anfitrião e avisados, expiração; convidado aplicando caixa/uso/acerto iguais sem duplicar, botão/tecla/"Como jogar"/servidor.
- Suíte completa da V4 verde (`npm test` em `v4/`, incluindo servidor, resultado, inclinação, paisagem, toque, energéticos e foguete); sintaxe do JavaScript embutido conferida com `node --check`; servidor local respondendo 200 e `/healthz` ok.
- Site publicado conferido após o merge, com o código novo no ar; V3 intacta.
- Teste de performance não executado, conforme a regra do projeto.
- Pendente: validação de equilíbrio/diversão pela Michele/Rubão (frequência das caixas, força do escorregão/capacetada e do limiar metade/metade).
