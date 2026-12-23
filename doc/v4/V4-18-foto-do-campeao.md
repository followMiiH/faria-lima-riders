# V4-18 — Compartilhar foto do campeão

Status: aberta em 2026-12-23, ideia aprovada pela Michele

## Comportamento esperado
- Na tela de resultado, botão Compartilhar foto gera uma imagem do campeão (pódio/personagem, nome, tempo, título do jogo) pronta para compartilhar pelo compartilhamento do celular; onde não houver, baixa a imagem.
- Funciona solo e multiplayer, para o campeão da corrida (e do campeonato, se existir). Sem enviar nada para servidor: imagem gerada no aparelho.
- Só a V4 muda. Cenário regressivo da geração da imagem onde automatizável.

## Testes
- Roteiro de `doc/testes-regressivos.md` completo; site publicado conferido visualmente (botão e imagem gerada); validação no celular da Michele compartilhando de verdade.
