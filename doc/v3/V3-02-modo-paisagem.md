# V3-02 — Modo paisagem opcional na V3

Status: aberta em 2026-12-18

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
