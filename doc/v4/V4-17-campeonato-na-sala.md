# V4-17 — Campeonato na sala

Status: implementada em 2026-12-23, ideia aprovada pela Michele

## Comportamento esperado
- Na sala, opção Campeonato com 3 ou 5 corridas (padrão desligado/corrida única); tabela de pontos por posição exibida antes de começar.
- Entre corridas, classificação acumulada do campeonato e botão para a próxima corrida; ao final, campeão do campeonato com comemoração e classificação final.
- Revanche comum continua existindo fora do campeonato; sair no meio não trava a sala; bots pontuam igual.
- Solo contra bots também pode. Só a V4 muda. Cenários regressivos de pontos, acúmulo e campeão.

## Implementação
- Seletor **Campeonato** na tela inicial e no lobby: Corrida única (padrão), Campeonato · 3 corridas ou · 5 corridas. Tabela de pontos visível nos dois lugares antes de largar: **1º 10, 2º 8, 3º 6, 4º 4, 5º 2, 6º 1** — bots pontuam igual aos humanos.
- Na sala, o servidor é a autoridade do campeonato (mesmo padrão de tamanho/clima/modo): só o anfitrião escolhe, só fora de corrida, e a escolha chega a todos no `welcome`/`lobby`/`start`. Ao fim de cada corrida o anfitrião reporta a ordem de chegada e o servidor acumula os pontos e transmite a classificação igual para todos; resultado repetido ou fora de ordem é ignorado. O botão da próxima corrida só libera depois que a classificação chega.
- Os mesmos bots (e, em equipes, os mesmos times) voltam nas corridas seguintes, para os pontos acumularem nos mesmos corredores. Humano que entra no meio começa com 0 pontos e vê a classificação atual. Quem sai no meio mantém os pontos na tabela, fica fora das próximas corridas e não trava a sala; se um humano novo pegar o personagem de um bot do campeonato, um bot novo (0 pontos) completa o grid. Promoção de anfitrião preserva o campeonato.
- Entre corridas, a tela de resultado mostra a classificação acumulada (posição, corredor, pontos da corrida e total, vitórias) e o botão **PRÓXIMA CORRIDA (X DE Y)**; o lobby também mostra a classificação. Ao final, título de campeão com troféu, confetes e classificação final; o botão vira **NOVO CAMPEONATO** (zera e recomeça). Empate em pontos e vitórias gera co-campeões.
- **Interação com equipes 3x3:** o campeonato funciona também em equipes — cada corredor pontua individualmente pela posição e o total do time é a soma dos membros; o campeão é o time com mais pontos (empate declarado, os dois comemoram) e a classificação individual continua exibida. O modo (individual/equipes) não muda com um campeonato em andamento; para trocar, termine o campeonato ou desligue-o no lobby. O clima pode mudar entre corridas normalmente.
- Mudar o campeonato no lobby para outro valor abandona o campeonato em andamento e zera a tabela. Com o campeonato desligado, o fluxo é o de sempre: corrida única e revanche comum na sala.
- **Solo contra bots:** o mesmo seletor da tela inicial vale para o JOGAR; os mesmos 5 rivais disputam todas as corridas do campeonato, a classificação acumula localmente e sair para o menu abandona o campeonato solo.

## Testes
- Novo `v4/testes/campeonato.test.js` (na suíte `npm test` da V4): seletores/padrões/tabela de pontos; funções puras de pontos, acúmulo em 3 corridas, campeão, empate/co-campeões e soma por time; servidor real com criação, convidado sem poder mudar, valor inválido, acúmulo e transmissão igual para todos, resultado repetido idempotente, mesmos bots na corrida seguinte, sair no meio sem travar e mantendo pontos, humano novo zerado, final do campeonato, novo campeonato zerado, revanche comum com campeonato desligado e equipes com times preservados.
- Roteiro de `doc/testes-regressivos.md` completo; site publicado conferido visualmente num campeonato curto; validação com amigos no celular.

## Publicação
- Publicada em 2026-12-23 (PR #22, merge na `main`); site da V4 conferido com HTTP 200, `/healthz` ok e o código novo no ar. Campeonato curto de 3 corridas conferido visualmente de ponta a ponta (seletor, tabela de pontos, grid, classificação acumulada entre corridas, botão de próxima corrida e campeão com classificação final).
- Pendente: validação com amigos em celulares reais (campeonato na sala, sair no meio e equipes com campeonato).
