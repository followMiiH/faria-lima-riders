# V4-02 — Item especial: foguete invulnerável por 10 segundos

Status: concluída e publicada em 2026-12-18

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

## Implementação

- Três itens especiais dourados por corrida (posições determinísticas validadas longe de obstáculos, latas, cruzamentos e da ilha; nasceram a 291 m, 532 m e 816 m), maiores e mais brilhantes que as latas, com foguetinho desenhado e anel no chão. Como as latas, o item não some: cada corredor coleta uma vez (translúcido na tela de quem já pegou), para o líder não monopolizar.
- Ao coletar, ativa na hora por **10 segundos** (`ROCKET_TIME`): o corredor flutua sobre um foguete brilhando (halo, corpo, aletas e chama), com subida e pouso suaves e piscada nos 2 segundos finais. Sem ganho de velocidade; direção continua respondendo (setinhas/inclinar/teclado). Pegar outro item durante o efeito renova os 10 segundos.
- Sem colisão durante o efeito: obstáculos fixos e dinâmicos são atravessados (marcados para o pouso não punir se o efeito acabar sobre eles), a ilha não empurra nem freia, e a separação entre jogadores é ignorada — não perde velocidade nem derruba ninguém. Sem tela tremendo.
- Contagem regressiva em pill dourada no HUD de quem está de foguete (com barra dos 10 s) e no rótulo de nome dos outros corredores.
- Bots incluídos: a IA busca o item e, de foguete, ignora ameaças. Multiplayer: anfitrião decide cada coleta e avisa a sala (servidor deduplica por item+corredor, só aceita do anfitrião) e o tempo restante viaja no estado de rede (`rk`), para todos verem o foguete brilhando.
- "Como jogar" e README da V4 atualizados. Só a V4 mudou; V1 congelada, V2/V3 intactas, padrões retrato/setinhas e sala de 6 mantidos.
- Testes novos `v4/testes/foguete.test.js` (as–aw: ativação/duração/renovação/pouso, coleta por corredor com bots, ausência de colisão, multiplayer, item raro/visual/contagem) e cenário de servidor h2 (rocket por corredor, idempotente, só anfitrião); suíte completa da V4 verde. Teste de performance não executado.
- Pendente: validação visual/sensação pela Michele/Rubão (brilho, flutuação, contagem e os 10 segundos em jogo real).
