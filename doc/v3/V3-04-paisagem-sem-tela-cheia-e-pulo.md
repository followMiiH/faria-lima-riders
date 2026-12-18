# V3-04 — Paisagem forçado sem tela cheia + botão de pular confiável

Status: concluída e publicada em 2026-12-18

## Relato da Michele (teste em celular real)

1. **Não precisa deixar tela cheia.**
2. Com a **"orientação travada"** do aparelho ligada (rotação automática desligada), o jogo **não muda para paisagem**.
3. O jogo **não está forçando o modo paisagem** ao selecionar: começa em retrato se o celular estiver segurado assim.
4. O botão de **pular** tem algum bug: às vezes não funciona.
5. **Modo retrato está funcionando e não deve ser alterado** — layout, controles, inclinação e sensação do retrato ficam exatamente como estão; a correção só toca no caminho paisagem e no registro do toque dos botões.

## Causa provável a confirmar

No Chrome/Android, `screen.orientation.lock()` só funciona em tela cheia — e mesmo assim pode ser recusado; com a rotação do sistema travada, a página continua em retrato. Ou seja: depender de tela cheia + trava do sistema não força paisagem de verdade, e a Michele dispensou a tela cheia.

## Comportamento esperado

### Paisagem forçado pelo próprio jogo, sem tela cheia

- Remover a entrada em tela cheia do fluxo de paisagem (não pedir, não entrar).
- Com **Paisagem** selecionado, o jogo se apresenta deitado **independentemente** de como o celular está segurado e da rotação do sistema: se a janela estiver em retrato (inclusive com orientação travada no aparelho), o palco do jogo é **girado pelo próprio jogo** (rotação CSS do contêiner, com largura/altura trocadas) para ocupar a tela como paisagem — o jogador percebe e vira o celular, como pedido na V3-03. Se o aparelho já estiver deitado de verdade, usa a janela como está, sem giro duplo.
- Vale ao selecionar, ao iniciar (solo e multiplayer, anfitrião e convidado) e durante toda a corrida; voltar para **Retrato** desfaz o giro na hora.
- Tudo dentro do palco girado funciona igual: canvas/pista, HUD, botões de toque (toque nos botões no lugar visual certo), lobby, contagem, pausa, resultado e menus. Sem rolagem nem corte.
- Controle por inclinação continua virando para o lado certo também no palco girado pelo jogo (o eixo de referência é a tela do jogo, não a janela), com neutro calibrado já na posição deitada/assentada.
- A configuração continua **local por jogador/aparelho** (regra da V3-03): nada trafega pela sala; um pode jogar deitado e outro em pé.
- Padrões mantidos: retrato e setinhas.

### Botão de pular confiável

- Investigar por que o PULO às vezes não responde (hipóteses: multitoque com outro dedo segurando direção/turbo, `pointerleave`/`pointercancel` cancelando o toque, área de toque, borda do botão consumida sem efeito).
- Corrigir para o toque no PULO registrar sempre: captura do ponteiro por botão, rastreio por `pointerId` (um dedo não cancela o outro), sem cancelamento por sair da borda, e o pulo disparando na descida do dedo com o buffer existente. Revisar os demais botões de toque pelo mesmo defeito.
- Sem salto duplo e sem mudar a física do pulo.

## Testes

- Cenários automatizados novos: paisagem selecionado + janela em retrato → palco girado (plano de apresentação), janela já deitada → sem giro, retrato → sem giro, sem nenhuma chamada de tela cheia no fluxo; inclinação com palco girado virando para o lado certo; botão de pular com multitoque/cancelamento simulados registrando o toque.
- Suíte completa da V3 (`npm test` em `v3/`) verde.
- Site publicado conferido após o deploy; V1/V2 intactas. Só a V3 muda.
- Teste de performance não é executado nesta issue.
- Validação final no celular da Michele: paisagem forçado com orientação travada e segurando em retrato, sem tela cheia, e PULO respondendo sempre.

## Implementação

Causa confirmada: a trava de orientação do sistema exige tela cheia no Chrome/Android e é recusada com a rotação do aparelho travada, então depender dela não forçava o paisagem.

- **Sem tela cheia, sem trava do sistema**: removidas todas as chamadas de tela cheia/trava do fluxo. Com Paisagem selecionado e a janela em retrato, o próprio jogo gira o palco 90° (largura/altura trocadas, ocupando a tela toda) e se apresenta deitado — vale ao selecionar, ao abrir com a escolha salva, ao iniciar solo/multiplayer e durante a corrida, inclusive com a orientação do aparelho travada. Já deitado de verdade, sem giro duplo; voltar a Retrato desfaz na hora. No computador, Paisagem só adapta o layout.
- **Layout pelo palco**: o bloco de layout paisagem passou a consultar o tamanho do palco (container query, unidades do palco), então vale igual deitado de verdade e com o palco girado — menu, HUD, botões, lobby, contagem, pausa e resultado sem corte nem rolagem na corrida.
- **Inclinação no palco girado**: o ângulo de referência é o da tela do jogo (orientação física + giro do palco), seguindo o mapeamento já validado; o neutro é recapturado depois que a apresentação assenta. Configuração continua local por jogador/aparelho, fora das mensagens da sala.
- **Retrato intocado**: em retrato o giro é zero, a apresentação é a normal de sempre e nenhum caminho chama tela cheia; os cenários existentes de retrato/inclinação seguem verdes sem alteração de comportamento.
- **PULO confiável**: botões de toque rastreados por `pointerId` com captura do ponteiro — um dedo não cancela o outro no multitoque, deslizar para fora da borda não cancela, e a descida do dedo no PULO fica registrada até a próxima leitura do input, então toque rápido entre quadros não se perde (consumido uma vez, sem salto duplo, física inalterada). Revisão aplicada a todos os botões de toque.
- Testes novos: apresentação do palco (girar/deitado/normal), ausência de tela cheia/trava no fluxo, inclinação no palco girado para o lado certo e multitoque/registro do PULO; suíte completa da V3 verde. Validação final no celular da Michele: paisagem forçado com orientação travada segurando em retrato, sem tela cheia, e PULO respondendo sempre.
