# V3-02 — Modo paisagem opcional na V3

Status: concluída e publicada em 2026-12-18

## Pedido

Ainda na V3 (última versão), incluir o modo paisagem para o jogador escolher: além do formato atual em retrato (celular em pé), o jogador pode optar por jogar com a tela deitada (paisagem).

## Comportamento esperado

- Seletor de tela visível antes de correr, junto do seletor de controle de direção da V3-01: **Retrato** × **Paisagem**. O padrão é o formato atual (retrato); quem não alterar joga como hoje. A escolha fica salva no aparelho (`localStorage`) para as próximas corridas.
- Ao escolher Paisagem e largar (solo ou multiplayer), o jogo tenta deixar a tela deitada de verdade: tela cheia + trava de orientação (`screen.orientation.lock("landscape")`) a partir do toque do jogador, onde o navegador permitir (Android/Chrome).
- Onde a trava não existir ou for recusada (ex.: iPhone/Safari), o jogo não trava nem quebra: mostra um aviso curto pedindo para virar o celular e adapta o layout quando o aparelho estiver deitado. Se o jogador voltar para Retrato, destrava a orientação e sai do modo paisagem.
- Layout de paisagem de verdade, não só esticado: pista/canvas aproveitando a largura, HUD, botões de toque (setinhas ou inclinação, pulo, turbo, freio), lobby, contagem, pausa e tela de resultado legíveis e sem sobreposição em tela deitada de celular. Sem barra de rolagem durante a corrida.
- Combina com os dois controles: setinhas em paisagem e inclinar o celular em paisagem (o eixo de inclinação em paisagem já é tratado desde a V3-01; conferir que continua virando para o lado certo).
- No computador, escolher Paisagem apenas adapta o layout à janela larga, sem forçar tela cheia de forma agressiva.
- "Como jogar" explica a opção.
- Só a V3 muda: V1 congelada e V2 publicada intactas. Publicação no mesmo serviço `faria-lima-riders-v3` (deploy automático da `main`).

## Testes

- Cenários automatizados novos para a lógica de escolha (padrão retrato, escolha salva/restaurada, valor inválido volta ao padrão) e para a decisão de orientação (quando tentar travar, quando só avisar).
- Suíte completa da V3 (`npm test` em `v3/`) verde.
- Conferência do site publicado após o deploy: seletor presente com retrato como padrão, `/healthz` ok; V1 e V2 intactas.
- Teste de performance não é executado nesta issue (só quando solicitado pela responsável pelo projeto).
- Validação visual em celular físico (deitar, travar, botões e resultado em paisagem) fica para a Michele/Rubão.

## Implementação

- Seletor **Tela: Retrato × Paisagem** na tela inicial, junto do seletor de direção, com retrato pré-selecionado (padrão) e escolha salva no aparelho (`localStorage`, chave `faria-riders-tela`); valor inválido ou ausência de escolha volta para retrato.
- Ao escolher Paisagem ou ao largar (solo e multiplayer, pelo mesmo caminho de contagem), o jogo tenta tela cheia + `screen.orientation.lock("landscape")` a partir do toque; onde não há trava (ex.: iPhone/Safari) ou o pedido é recusado, mostra aviso curto para virar o celular e o layout se adapta quando o aparelho deita. Voltar para Retrato destrava a orientação e sai da tela cheia apenas se foi o jogo que entrou nela.
- Layout de paisagem para celular deitado (orientação paisagem com altura baixa): menu aproveitando a largura, HUD e botões de toque nos cantos sem cobrir o centro, contagem, grid de largada, lobby, pausa, ajuda, ranking e resultado legíveis, sem rolagem durante a corrida. No computador, Paisagem só adapta o layout à janela larga, sem forçar tela cheia.
- Combina com setinhas e com inclinar o celular (eixo de inclinação em paisagem já tratado desde a V3-01, com recalibração do neutro ao girar).
- Testes novos em `v3/testes/paisagem.test.js` (cenários aa–ac: padrão retrato, decisão travar × avisar × destrancar × só layout, seletor com retrato pré-selecionado), incluídos no `npm test` da V3.
