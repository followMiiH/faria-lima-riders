# V2-04 — Resultado mostra todos os jogadores reais para todos

Status: concluída e publicada na `main` em 2026-12-17; validação visual em celulares reais fica para a Michele/Rubão

## Pedido

Ao fim da corrida multiplayer, todos os jogadores reais da sala devem aparecer na tela de resultado para todos os jogadores.

Hoje, quem perde vê apenas o vencedor e o próprio personagem. Com três ou mais amigos na sala, os demais jogadores reais não aparecem no resultado de ninguém.

## Comportamento esperado

- Na corrida online, a cena de resultado inclui **todos os jogadores reais** da sala (você e os amigos remotos), cada um com seu personagem, nome e posição final.
- A mesma cena vale para todos os aparelhos: ninguém fica de fora por ter perdido, e o vencedor real comemora como hoje; os demais jogadores reais aparecem no clima de derrota proporcional à posição, como hoje.
- Se o vencedor for um bot (sala completada com bots), o bot vencedor continua aparecendo comemorando, acompanhado de todos os jogadores reais.
- Layout legível no celular com até 6 jogadores reais: personagens distribuídos sem sobreposição que esconda alguém, rótulos com posição legíveis, e o próprio jogador identificável ("você").
- Modo solo e demais modos fora da sala online não mudam.
- Revanche na mesma sala e retorno à sala/menu continuam funcionando.
- V1 congelada: nenhuma alteração em `v1/`.

## Testes

- Cenário automatizado novo cobrindo a montagem da cena de resultado online com 3+ jogadores reais (todos presentes, posições corretas), vencedor real e vencedor bot.
- Suíte regressiva completa (`npm test` em `v2/`) verde.
- Teste de performance não é executado nesta issue (só quando solicitado pela responsável pelo projeto).

## Implementação

A cena de resultado ganhou um ramo próprio para a sala online: entram todos os jogadores reais (local + remotos) em fileira por posição final, vencedor comemorando e demais no clima de derrota por posição; se o vencedor for bot, ele comemora junto de todos os reais. Rótulos com nome e posição ("você" no jogador local), fonte menor e duas fileiras alternadas de rótulo com 4+ atores para caber no celular. Solo, duelo e 2 jogadores locais inalterados. Cenários novos em `v2/testes/resultado.test.js` (incluídos no `npm test`), cobrindo vencedor real com 4 reais, vencedor bot com 3 reais, sala cheia com 6 reais e os modos locais.
