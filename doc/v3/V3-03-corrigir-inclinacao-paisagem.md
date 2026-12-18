# V3-03 — Corrigir o controle por inclinação no modo paisagem

Status: concluída e publicada em 2026-12-18; validação final em celular físico pela Michele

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

## Complemento (2026-12-18)

Com Paisagem selecionado, ao iniciar o jogo **força** a tela para paisagem (tela cheia + trava de orientação), mesmo com o aparelho segurado em retrato — o jogador percebe a tela deitada e vira o celular. Vale para solo, anfitrião e convidado: como a largada do convidado vem da sala sem gesto, a trava é aplicada nos gestos anteriores (escolher Paisagem, entrar na sala) e reaplicada em qualquer toque seguinte se tiver caído. Só onde a plataforma não permite travar (ex.: iPhone/Safari) resta o aviso para virar na mão. A calibração do neutro acontece depois que a tela já está deitada e assentada, nunca ainda em retrato.

## Causa encontrada e correção

Simulação física dos ângulos do sensor (aparelho inclinado para trás, rolagem de direção) mostrou dois defeitos:

1. **Sinal invertido nos dois lados da paisagem**: inclinar a borda direita para baixo aumenta `beta` com a tela a 90° e diminui `beta` a 270°; o código usava o sinal contrário nos dois casos, então a direção respondia ao contrário. Corrigido: 90° usa `beta`, 270° usa `-beta`; retrato inalterado.
2. **Neutro capturado antes de a tela assentar**: a calibração era consumida pelo primeiro evento após a largada, mas tela cheia e trava de orientação são assíncronas — o neutro podia nascer em retrato ou no meio da rotação, e a recalibração dependia só de `orientationchange`. Agora a troca de orientação é detectada no fluxo de eventos, em `resize` e na mudança de orientação da tela; enquanto gira, a direção fica zerada e nenhum evento vira neutro; o neutro é capturado após ~400 ms de tela assentada (a contagem da largada dá tempo de sobra).

Cenários novos provando defeito → correção: paisagem proporcional nos dois lados, calibração só após assentar, e paisagem selecionado com aparelho em retrato forçando a trava (não apenas avisando). Suíte completa da V3 verde.

A configuração é **local**: tela (retrato/paisagem) e controle (setinhas/inclinar) valem só para o jogador/aparelho que selecionou. No multiplayer, cada jogador escolhe como segurar o celular — um deitado, outro em pé, na mesma corrida — sem que a escolha de um force ou altere a do outro. Nenhuma dessas preferências é enviada nas mensagens da sala nem passa pelo servidor (verificado por cenário automatizado); a força de paisagem ao iniciar vale só no aparelho de quem selecionou paisagem.
