# V4-09 — Modo paisagem em tela cheia (só V4)

Status: aberta em 2026-12-20, pedido da Michele

## Pedido

"Quando o jogador escolher modo paisagem, vamos deixar em tela cheia na v4."

## Comportamento esperado (só na V4; V3 continua sem tela cheia)

- Ao escolher **Paisagem** no combobox de Tela (e ao iniciar a corrida solo/multiplayer com Paisagem escolhida), o jogo entra em **tela cheia** e apresenta a paisagem forçada como hoje (palco girado quando a janela está em retrato, sem trava de orientação do sistema — a apresentação deitada continua garantida mesmo com a rotação do aparelho travada).
- Tela cheia a partir do gesto do jogador (escolha no combobox/toque em JOGAR); onde o navegador não permite ou recusa (ex.: iPhone/Safari), o jogo **não quebra**: segue em paisagem forçada sem tela cheia, com aviso curto se necessário.
- Voltar para **Retrato** sai da tela cheia (se foi o jogo que entrou) e restaura a apresentação normal; sair da tela cheia pelo gesto do sistema não quebra nem volta o modo sozinho.
- Escolha continua local por jogador, salva no aparelho; padrões setinhas/retrato; retrato sem alteração de layout/sensação além de sair da tela cheia ao voltar.
- "Como jogar" atualizado mencionando a tela cheia no modo paisagem.

## Testes

- Cenários novos/atualizados: decisão de tela cheia ao escolher/iniciar em paisagem, saída ao voltar para retrato, recusa/sem suporte sem quebrar, paisagem forçada mantida.
- Suíte completa da V4 verde; site publicado e conferido; V3 intacta. Performance não executado.
- Validação no celular da Michele (Android entra em tela cheia; comportamento no iPhone).
