# V4-06 — Direção e tela como combobox (só V4, teste de formato)

Status: concluída e publicada em 2026-12-20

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

## Implementação

- Na tela inicial da V4, Direção e Tela viraram comboboxes (`select`) rotulados com `<label for>`, no estilo da tela (fundo azul translúcido, borda clara, seta dourada, altura tocável de 44px e 38px na paisagem, opções legíveis). Botões antigos e o CSS deles removidos.
- Comportamento idêntico: padrões Setinhas/Retrato no HTML; troca no combobox chama as mesmas escolhas de antes (evento `change`, gesto válido para a permissão do sensor); escolha salva no aparelho; sem sensor/permissão negada o fallback volta para setinhas e o combobox reflete; paisagem continua forçando a apresentação deitada girando o palco, sem tela cheia nem trava; escolhas locais por jogador.
- A sincronização de UI agora escreve o `value` do combobox, então escolha salva ao abrir e fallback aparecem certos.
- Só a V4 mudou; V3 mantém os botões. Fácil de reverter se a Michele preferir os botões.
- Testes: cenário ac atualizado e novos bn–bo em `v4/testes/paisagem.test.js` (comboboxes rotulados/padrões/sem botões antigos; troca, persistência e sincronização no fallback). Suíte completa da V4 verde, JS embutido conferido, servidor local 200/`/healthz` ok. Performance não executado.
- Pendente: validação visual da Michele (combobox × botões) no celular.
