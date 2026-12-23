# V4-18 — Compartilhar foto do campeão

Status: implementada em 2026-12-23, ideia aprovada pela Michele

## Comportamento esperado
- Na tela de resultado, botão Compartilhar foto gera uma imagem do campeão (pódio/personagem, nome, tempo, título do jogo) pronta para compartilhar pelo compartilhamento do celular; onde não houver, baixa a imagem.
- Funciona solo e multiplayer, para o campeão da corrida (e do campeonato, se existir). Sem enviar nada para servidor: imagem gerada no aparelho.
- Só a V4 muda. Cenário regressivo da geração da imagem onde automatizável.

## Implementação
- Botão dourado **📸 COMPARTILHAR FOTO DO CAMPEÃO** na tela de resultado, logo acima da revanche (solo, 2 jogadores locais e sala online — cada aparelho gera a sua foto do mesmo campeão).
- A imagem é um PNG 1080×1350 (retrato, pronto para compartilhar) desenhado em canvas no próprio aparelho: título do jogo, selo do título conquistado, personagem de frente no pódio dourado (sprites `*_frente.webp` same-origin, sem canvas tainted), troféu, confetes, nome, tempo e data. Nada é enviado para servidor.
- A foto é pré-gerada ao abrir o resultado, para o toque abrir o compartilhamento na hora: com Web Share API de arquivo (`navigator.canShare({files})` + `navigator.share`) manda pelo compartilhamento do celular; onde não houver (ou se o compartilhamento falhar), baixa o PNG. Cancelar o compartilhamento não baixa a foto.
- **Campeão do campeonato:** quando o campeonato (V4-17) termina, o botão vira **COMPARTILHAR FOTO DO CAMPEÃO DO CAMPEONATO** e a foto mostra o campeão com os pontos e o número de corridas — inclusive quando a classificação final chega depois do resultado na sala online. Empate gera foto dos co-campeões.
- **Equipes 3x3 (V4-16):** a foto é do time campeão, com os 3 membros no pódio, a soma de posições (corrida) ou os pontos do time (campeonato); empate de times coloca os dois times na foto. Clima (V4-15) e demais padrões preservados.

## Testes
- Novo `v4/testes/foto-campeao.test.js` (na suíte `npm test` da V4): decisão pura da foto extraída do `index.html` — campeão da corrida com nome/tempo, campeonato em andamento mantendo a foto da corrida, campeão do campeonato com pontos, empate de co-campeões, time campeão da corrida e do campeonato, empate de times, compartilhar com arquivo × baixar, e fiação do botão/canvas local sem servidor.
- Roteiro de `doc/testes-regressivos.md` completo: suíte regressiva inteira da V4 verde, sintaxe do JS embutido e servidor local (`GET /` 200, `/healthz` ok). Foto gerada e inspecionada visualmente (corrida e campeonato em equipes) e botão conferido na tela de resultado em tamanho de celular, incluindo o clique caindo no download onde não há Web Share.
- Pendente: validação no celular da Michele compartilhando de verdade (Web Share com arquivo) e a foto do campeão do campeonato ao fim de um campeonato real.

## Publicação
- Publicada em 2026-12-23 (PR #24, merge na `main`); site da V4 conferido com HTTP 200, `/healthz` ok e o HTML publicado idêntico ao testado localmente (botão e geração da foto no ar). A conferência visual do fluxo (tela de resultado em tamanho de celular, foto da corrida e do campeonato em equipes geradas e inspecionadas, clique caindo no download sem Web Share) foi feita localmente com o mesmo código.
- Pendente: validação no celular da Michele compartilhando de verdade pelo compartilhamento do aparelho.
