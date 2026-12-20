# V4-06 — Direção e tela como combobox (só V4, teste de formato)

Status: aberta em 2026-12-20, pedido da Michele

## Pedido

"Só falando de v4 agora, vamos testar como ficaria o botão de setinha ou inclinar, se fosse um combobox de escolha. A mesma coisa para retrato ou paisagem."

## Comportamento esperado (só na V4; V3 mantém os botões atuais)

- Na tela inicial da V4, os seletores **Direção** (Setinhas × Inclinar o celular) e **Tela** (Retrato × Paisagem) viram **comboboxes** (select) rotulados, em vez dos botões lado a lado.
- Comportamento idêntico ao atual: padrões Setinhas e Retrato; escolha salva no aparelho; inclinar pede permissão do sensor e cai para setinhas sem sensor; paisagem força a apresentação deitada girando o palco, sem tela cheia nem trava do sistema; escolhas locais por jogador, nunca impostas no multiplayer.
- Visual no estilo da tela inicial, legível e tocável no celular, retrato e paisagem.
- É um teste de formato para a Michele avaliar; fácil de reverter se ela preferir os botões.

## Testes

- Cenários atualizados/novos: comboboxes com padrões corretos, troca persiste, fallback do inclinar, paisagem forçada.
- Suíte completa da V4 verde; site publicado e conferido; V3 intacta. Performance não executado.
- Validação visual da Michele: combobox × botões.
