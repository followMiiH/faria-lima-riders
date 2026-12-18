# V3-05 — Setinhas travadas no iPhone durante a corrida

Status: concluída e publicada em 2026-12-18 (reteste no iPhone pendente)

## Relato da Michele (teste em iPhone real)

"No iPhone existe um bug que os dois botões ficam selecionados e não vira para os lados" — confirmado por ela: são as **setinhas ◀ ▶ durante a corrida**. As duas ficam marcadas como pressionadas ao mesmo tempo e o personagem não vira para nenhum lado (esquerda + direita se cancelam).

## Hipóteses a investigar

- No Safari/iOS, o fim do toque (`pointerup`/`pointercancel`) pode se perder com captura de ponteiro, deixando o botão "segurado" para sempre no rastreio por `pointerId` (V3-04); ao tocar na outra setinha, as duas ficam ativas e a direção zera.
- Estado visual `:active` "grudado" no iOS reforça a impressão de selecionado.
- Identificadores de toque reaproveitados ou eventos de toque sem equivalente de ponteiro.

## Comportamento esperado

- No iPhone, tocar ◀ vira para a esquerda e soltar para de virar; o mesmo para ▶. Nunca as duas ativas ao mesmo tempo por toque perdido.
- **Última direção vence**: pressionar uma setinha libera a outra (são mutuamente exclusivas), mesmo se algum evento de soltar se perder.
- Soltar é garantido por mais de um caminho: fim/cancelamento do toque (ponteiro e toque), perda de foco/visibilidade da página e fim da corrida limpam os botões.
- Visual acompanha o estado real: nenhum botão fica "selecionado" sem dedo nele.
- Multitoque preservado: direção + PULO/TURBO/FREIO ao mesmo tempo continuam funcionando (correção da V3-04 não pode regredir), sem salto duplo.
- Modo retrato continua sem alteração de layout/sensação (regra da Michele); a correção é só no registro do toque. Paisagem e inclinação também sem regressão. Padrões mantidos.

## Testes

- Cenários automatizados novos simulando a sequência do iPhone: pressionar ◀, perder o `pointerup`, pressionar ▶ → só ▶ ativa e direção vira; soltar limpa tudo; limpeza em perda de foco/visibilidade; multitoque direção + PULO intacto.
- Suíte completa da V3 (`npm test` em `v3/`) verde.
- Site publicado conferido após o deploy; V1/V2 intactas. Só a V3 muda.
- Teste de performance não é executado nesta issue.
- Validação final no iPhone por quem relatou.

## Implementação (2026-12-18)

- Causa: o fim do toque podia se perder no iPhone, deixando a setinha registrada como segurada; ao tocar na outra, as duas ficavam ativas e a direção zerava. O visual `:active` também podia ficar "grudado".
- Correção só no registro do toque, sem alterar layout/sensação do retrato:
  - Setinhas mutuamente exclusivas: a última direção pressionada vence e libera a outra na hora.
  - Soltar por vários caminhos: fim/cancelamento do ponteiro, fim/cancelamento do toque quando nenhum dedo resta no botão, perda de foco/visibilidade da página, largada e fim da corrida limpam os botões.
  - Visual acompanha só o estado real registrado (sem `:active`).
  - Multitoque direção + PULO/TURBO/FREIO preservado, sem salto duplo.
- Testes: cenários ak–am em `v3/testes/toque.test.js` simulando a sequência do iPhone; suíte completa da V3 verde.
- Pendência: reteste no iPhone por quem relatou.
