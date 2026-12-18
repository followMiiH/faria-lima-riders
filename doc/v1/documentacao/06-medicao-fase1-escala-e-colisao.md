# Faria Riders Condado — Medição da Fase 1: escala e colisão

**Data:** 13/12/2026 · **Método:** medição das constantes e da lógica de colisão do protótipo atual (build do polish clean), sem nenhuma alteração no jogo. Valores de colisão são exatos a partir do código; legibilidade é estimativa declarada a partir da projeção da câmera. Não foram executadas corridas ao vivo nesta medição — a lógica determina o comportamento de forma determinística, e os limites estão declarados no fim.

**Por que esta medição existe:** o plano de revisão entregue hoje assumia a faixa de 4,0 m da especificação e marcava vários parâmetros como “a medir”. Esta medição fecha esses “a medir” — e corrige uma premissa importante do plano.

---

## O achado que muda o plano

**A faixa jogável tem 10,0 m no mundo do jogo, não 4,0 m.** A especificação dizia 4,0 m, mas o código mapeia a faixa para ±5 m (`ROAD_HALF = 5`). Na ilha, ela alarga para 11,0 m; fora da faixa ainda dá para trafegar até ±6,5 m com penalidade de velocidade.

Isso explica as duas queixas ao mesmo tempo:

- **“Postes e árvores muito grandes”** — o tronco desenhado é fino (0,15 m, 1,5% da faixa), mas a **caixa de colisão** do poste bloqueia 2,9 m (29% da faixa) e a da árvore 3,6 m (36%). A escala que o jogador sente é a da caixa invisível, não a do desenho.
- **“Impacto mesmo passando longe”** — confirmado por construção: o impacto dispara **0,45 a 1,37 m além do toque visível**, dependendo do obstáculo, e custa 36–72% da velocidade.

Estreitar para 3,2 m, portanto, não é um ajuste de 20% (4,0 → 3,2): é uma redução de **68%** (10,0 → 3,2). É a mudança certa para a proporção da ciclovia real (2,5–3,0 m), mas precisa ser tratada como reescala completa — cenário, grid e câmera acompanham — e não como um número trocado.

![Folga fantasma medida](folga-fantasma-medida.png)

![Escala medida × proposta](escala-medida-vs-proposta.png)

---

## 1. Faixa e corredores

| Item | Medido hoje |
|---|---|
| Largura da faixa terracota | **10,0 m** (ilha: 11,0 m; trafegável com penalidade: 13,0 m) |
| Corredor desenhado | 1,78 m de altura; guidão 0,71 m; tronco 0,47 m; patinete/pés ~0,25 m |
| Corredor na colisão | bloco de **1,6 m** de largura (0,8 m para cada lado) — ~6× os pés/patinete |
| Quantos cabem lado a lado | ~14 pelo desenho; ~6 pela caixa atual |
| Grid real | 3 fileiras × 2 colunas (±2,4 m; fileiras a −2, −5,5 e −9 m) — nunca 6 lado a lado |
| Separação entre corredores | empurra com menos de 1,75 m entre centros (folga fantasma de ~1,04 m entre corredores) |

Com a faixa de 3,2 m e a caixa de corredor proposta (0,44 m), 6 lado a lado exigiriam ~2,75 m entre centros extremos — viável, mas a recomendação é **manter o grid escalonado 2×3** como padrão e só testar 6 lado a lado se a separação entre corredores cair para ~0,5 m.

## 2. Postes e árvores: desenho × colisão

| Objeto | Desenho (base) | Colisão hoje | Leitura |
|---|---|---|---|
| Poste | fuste 0,14 m; base 0,20 m; placa 0,68 m a ~2,9 m de altura | **1,30 m** (9,3× o fuste) | placa acima da cabeça colide como se estivesse no chão |
| Árvore-obstáculo | tronco ~0,15 m; canteiro 1,1 m; copa 2,5–2,7 m a partir de ~2,0 m | **2,00 m** (13× o tronco) | valor próximo da copa, embora a copa esteja acima do corredor |
| Cone | base 0,68 m | 1,10 m | 1,6× o desenho |
| Lixeira | 0,80 m | 1,70 m | 2,1× o desenho |
| Tampa / buraco | 2,00 m / 2,50 m | 2,00 m / 2,50 m | únicos em que caixa = desenho |
| Árvores de cenário | plantadas a ±7,1 m, 4,7–6,8 m de altura | sem colisão | copas invadem o espaço aéreo da borda em até ~0,7 m — leitura de “árvore grande” no topo da tela |

Posição dos altos: entre 2,1 e 4,2 m do centro. A copa de uma árvore a 2,1 m do centro alcança até ~0,75 m do centro da faixa em projeção.

## 3. Impacto fantasma, obstáculo a obstáculo

Distância entre centros em que o impacto dispara, folga além do toque visível e custo:

| Obstáculo | Dispara a | Folga fantasma | Custo |
|---|---|---|---|
| Árvore (tronco) | 1,80 m | **1,37 m** | −68% da velocidade |
| Poste | 1,45 m | **0,99 m** | −64% |
| Carro cruzando | 3,30 m | **1,05 m** | −72% (carro fixo) |
| Bicicleta / e-bike / contrafluxo | 1,80 m | **0,97 m** | — |
| Pedestre | 1,50 m | **0,95 m** | — |
| Lixeira | 1,65 m | **0,90 m** | −60% |
| Cone | 1,35 m | 0,66 m | −40% |
| Ônibus | 6,20 m | 0,55 m | — |
| Galho | 2,20 m | 0,50 m | −44% |
| Tampa / buraco | 1,80 / 2,05 m | 0,45 m | −36% / −48% |

Além do custo de velocidade: empurrão lateral de 0,75 m, tremida de câmera e cancelamento do drift. A zona de “raspando” (+impulso, sem punição) existe, mas começa só depois da zona fantasma — por exemplo, no poste, de 1,45 m a 3,15 m entre centros.

Dois agravantes:

- **Pares de obstáculos:** em ~32% dos casos há um segundo obstáculo 2,5 m adiante no lado oposto; as caixas dos dois lados podem se sobrepor no centro, fechando a janela segura real bem abaixo da janela que os olhos veem.
- **Profundidade nos dinâmicos:** pedestre, bicicletas, carro e ônibus colidem com profundidade longitudinal de 0,95–1,55 m — o impacto pode ocorrer até ~1–1,5 m antes ou depois do plano visual do objeto.

Exemplo concreto: passar a 1,0 m do fuste do poste, com ~0,55 m de ar visível entre o guidão e a base, ainda dispara impacto com velocidade ×0,36.

## 4. Legibilidade (estimativas declaradas)

- **Obstáculos de chão:** legíveis pelo desenho a ~20–35 m (cone ~14 px a 30 m em tela de 800 px); tampa/buraco, por serem elipses no chão, a ~15–30 m. O marcador de aviso (“!”) cobre de 10 a 75 m e tem tamanho mínimo em tela — hoje é ele, e não o desenho, que avisa.
- **Obstáculos altos:** silhueta legível a ~80–120 m; identificar o tipo (placa do poste) só abaixo de ~50 m; árvore reconhecível como massa verde até ~120–150 m.
- **Névoa:** começa aos 55 m (13% aos 100 m, 28% aos 150 m) — reduz contraste exatamente onde a antecipação importa.
- **Marcadores atuais:** baixos 10–75 m; pedestre 14–85 m; e-bike 6–90 m; contrafluxo 14–150 m; carro/ônibus 12–120 m.

Meta pós-Fase 1: chão legível pelo desenho a ≥35 m sem marcador; altos a ≥100 m. Só então reduzir os intervalos dos marcadores — não remover aviso antes de medir a nova legibilidade.

---

## Fase 1 corrigida pelos números

Ordem recomendada, cada passo verificável:

1. **Escala em metros explícitos.** Desacoplar a colisão das unidades de faixa: todas as meias-larguras em metros. Faixa de 3,2 m (`ROAD_HALF` 5 → 1,6) com reescala proporcional de cenário, ilha, cruzamentos e posições de cenário.
2. **Colisão justa (meias-larguras propostas).** Corredor: 0,80 → **0,22 m** (pés/patinete + margem). Poste: **0,10 m** (só fuste/base; placa acima de 2,5 m não colide). Árvore: **0,55 m** (o canteiro; copa não colide). Cone: **0,30 m**. Lixeira: **0,35 m**. Tampa, buraco, galho e carro: 0,9–1,0× o desenho. Dinâmicos na mesma regra, com profundidade casada ao desenho.
3. **Escala visual.** Tronco fino (~0,12 m), copa começando acima de 2,2 m ou reduzida para ~1,6 m; copas de cenário com borda a ≥0,5 m da borda da faixa em projeção; postes na grama, fora da borda.
4. **Grid.** Manter 2×3 escalonado; separação entre corredores recalibrada para a nova caixa (~0,5 m entre centros como ponto de partida de teste).
5. **Legibilidade.** Remedir alcances na nova escala antes de mexer nos marcadores.

**Critério de aceite mensurável:** folga fantasma ≤0,10 m em todos os tipos, verificada por **varredura lateral automatizada** (passar em incrementos de 0,05 m e registrar o limiar de impacto) — além do teste de 3 corridas com zero impacto fantasma percebido.

**Alternativa de sequenciamento (para decidir):** aplicar primeiro **só a colisão justa** (passo 2) mantendo a faixa de 10,0 m por uma build de teste. Isso isola a sensação de justiça: o bloqueio por poste cai de 2,9 m para ~0,64 m e o fantasma some, sem mudar câmera nem cenário. Depois, estreitar para 3,2 m e comparar a disputa. Custa uma build a mais; ganha uma comparação limpa de qual mudança fez o quê.

## O que preservar

Modos da capa (Ranking, Jogar 1x1, Jogar com seus amigos), grid de 6 com retratos, ranking local, pista de 1.000 m com cruzamentos a cada 250 m, ilha com poste de duas rotas, drift/mini-turbo, “raspando” com +impulso, regra de justiça dos dinâmicos, visual clean (piso liso, pictograma com fade-out, sombras rendilhadas na grama, torres com vidro e arco ao fundo, totem em branco, nenhuma camada sobre a pista) e a semântica “colisão só custa velocidade”.

## Limites desta medição

- Sem corridas ao vivo no ambiente de medição: as folgas são da lógica (exatas), não amostras de partidas; não há captura de impacto com velocímetro antes/depois.
- Legibilidade estimada por projeção para tela de 800 px de altura; em celular em retrato os alcances encolhem — remedir em dispositivo após a Fase 1.
- Proporções derivadas das constantes do código, com as capturas de auditoria como corroboração visual qualitativa, sem medição pixel a pixel.

## Decisões para Rubens

1. **Fase 1 completa** (escala 3,2 m + colisão justa) ou **colisão primeiro** (build de teste na faixa atual, depois estreitar)?
2. Largura final: **3,2 m** (recomendado para começar) ou 3,0 m?
3. Raspão: só estilo/pontos no início (recomendado) ou também impulso?
