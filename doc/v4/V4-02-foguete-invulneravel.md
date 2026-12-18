# V4-02 — Item especial: foguete invulnerável por 10 segundos

Status: aberta em 2026-12-18

## Pedido da Michele

"Tem que [ter] um item especial que deixa o jogador invulnerável por alguns segundos (vamos testar com 10 segundos). Durante esse tempo, o jogador troca o veículo por um foguete e ele aparece brilhando porque ele não se choca com outros objetos ou jogadores na pista, é como se ele estivesse flutuando."

## Comportamento esperado

- Item especial raro na pista (poucos por corrida, visível de longe, distinto das latas de energético e das caixas de item da V4-03). Quem passa por ele ativa na hora.
- Ao ativar, por **10 segundos**: o corredor troca o veículo por um **foguete brilhando**, flutuando sobre a pista; **não colide** com obstáculos, objetos nem outros jogadores (atravessa tudo sem perder velocidade nem derrubar ninguém); direção continua respondendo (setinhas/inclinar/teclado).
- Contagem regressiva visível para quem está de foguete; os outros jogadores veem o foguete brilhando também (multiplayer consistente, bots incluídos — bot também pode pegar e virar foguete).
- Ao fim dos 10 segundos, volta ao veículo normal pousando suave; se estiver sobre um obstáculo ao pousar, não pune (só volta a colidir dali em diante).
- Sem tela tremendo (regra do projeto). "Como jogar" atualizado.
- Só a V4 muda; padrões e retrato mantidos.

## Testes

- Cenários automatizados novos: ativação ao coletar, duração de 10 s, ausência de colisão durante o efeito, retorno ao normal, consistência multiplayer.
- Suíte completa da V4 verde; site publicado e conferido; V1/V2/V3 intactas.
- Teste de performance não é executado nesta issue.
- Validação visual/sensação pela Michele/Rubão.
