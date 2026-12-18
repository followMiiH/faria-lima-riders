# V3-03 — Corrigir o controle por inclinação no modo paisagem

Status: aberta em 2026-12-18

## Problema relatado

Teste em celular real (Michele, 2026-12-18): **no display em paisagem, o giroscópio se perdeu** — o controle por inclinação não responde direito com a tela deitada, embora funcione em retrato.

## Investigação esperada

Diagnosticar antes de corrigir, considerando pelo menos:

- O eixo usado em paisagem (`beta` com sinal por lado, desde a V3-01): perto da posição deitada, `beta` pode saturar/perder sensibilidade (limite do eixo) e a virada deixa de ser proporcional.
- A calibração do neutro: se o neutro é capturado antes de a tela terminar de girar/travar em paisagem (largada → tela cheia → trava → rotação), o neutro fica de outra orientação e a direção nasce torta/saturada.
- A recalibração no `orientationchange`: conferir se ela acontece depois que a rotação assenta e se não é consumida por um evento intermediário.
- O sinal da virada nos dois lados da paisagem (deitado para um lado e para o outro): inclinar para a esquerda tem que virar para a esquerda nos dois casos.

Se o eixo atual for o problema, avaliar trocar a leitura para um vetor estável nas duas orientações (ex.: gravidade via `devicemotion`/`accelerationIncludingGravity`, calculando a inclinação em relação à tela), mantendo permissão, fallback e sensação equivalentes em retrato.

## Comportamento esperado

- Em paisagem + inclinar: virada proporcional e previsível para os dois lados, neutro na posição confortável de largada já deitado, zona morta e virada máxima equivalentes às do retrato (3°/22° ou equivalente calibrado), sem nascer virando sozinho nem saturado.
- Trocar retrato ↔ paisagem com o controle por inclinação ativo recalibra o neutro depois que a tela assenta.
- Retrato + inclinar continua como está (sem regressão de sensação), setinhas continuam padrão de direção e retrato padrão de tela.
- Solo e multiplayer; só a V3 muda. V1 congelada, V2 intacta.

## Testes

- Cenários automatizados novos reproduzindo o defeito em paisagem (eventos de sensor simulados nas duas paisagens e na transição retrato→paisagem com calibração) e provando a correção; os cenários de inclinação existentes continuam verdes.
- Suíte completa da V3 (`npm test` em `v3/`) verde.
- Site publicado conferido após o deploy; V1/V2 intactas.
- Teste de performance não é executado nesta issue.
- Validação final em celular físico pela Michele, que relatou o problema.
