# V4-04 — Especial guardado com botão próprio e tempo dos bots

Status: concluída e publicada em 2026-12-18

## Retorno da Michele

"O item especial cada pessoa só pode pegar um por jogo, mas na corrida pode ter 3 (para pessoas diferentes pegarem). Além disso, a pessoa pode usar esse especial quando quiser (vale adicionar mais um botão do lado do item?) O tempo dos bots está certo? Levaram 'minutos' para terminar o percurso?"

## Comportamento esperado

### Item especial (foguete) guardado

- Continuam existindo **3 itens especiais por corrida**, mas cada um é **consumido ao ser pego** (some para todos) e **cada pessoa pode pegar no máximo um por corrida** — quem já pegou um não coleta outro, mesmo que passe por cima.
- Pegar **não ativa na hora**: o especial fica guardado e a pessoa usa **quando quiser**.
- **Botão próprio do especial ao lado do botão de item** (banana/capacete), mostrando o foguete guardado; tocar ativa os 10 segundos de invulnerabilidade da V4-02. Tecla no computador também (ex.: E ou Shift+Q — escolher sem conflito, documentar no "Como jogar").
- Bots também guardam e usam com critério simples (ex.: trecho com muitos obstáculos ou quando atrás), no máximo um por bot.
- Multiplayer consistente: coleta consome para todos, limite de um por pessoa vale para reais e bots, ativação vista por todos. Quem já usou o seu não pega outro.
- Retrato sem alteração de layout além do botão novo ao lado do item, sem apertar direção/ação; paisagem idem.

### Tempo dos bots

- Investigar com medição (simulação automatizada de corrida completa só com bots, várias sementes): tempo de chegada de cada bot nos 1.000 m.
- Referência: velocidade máxima de bot ~14,3 × skill (0,965–1,01) sugere chegada em torno de 75–95 s sem incidentes; se a medição mostrar "minutos" (ex.: acima de ~120 s) por colisões/itens/ficar preso, corrigir a causa (desvio, recuperação de velocidade, itens em cadeia) para os bots terminarem em tempo compatível com um jogador humano, sem ficarem rápidos demais.
- Registrar os tempos medidos antes/depois na issue.

## Testes

- Cenários novos: item consumido some para todos; segundo item não é coletado por quem já pegou; guardar não ativa; botão ativa 10 s; bots usam; multiplayer consistente; tempos de chegada dos bots dentro da faixa esperada.
- Suíte completa da V4 verde; site publicado e conferido; V1/V2/V3 intactas. Performance não executado.
- Validação pela Michele: botão do especial e tempo dos bots em jogo real.

## Implementação

- Especial consumido ao ser pego (`rk.taken`, some para todos e não desenha), trava de um por pessoa (`rocketTaken`, reais e bots; quem já usou não pega outro), guardado sem ativar (`rocketHeld`).
- Botão próprio 🚀 ao lado do botão ITEM (dourado quando guardado, apagado sem especial), tecla **R** no computador (E já era pulo; 2P local: `/`), pill dourada no HUD e 🚀 no rótulo de quem guarda.
- Bots buscam o especial só se ainda não pegaram o deles e usam com critério espaçado: trecho com 3+ ameaças à frente, mais de 45 m atrás do líder, guardando há muito tempo ou reta final.
- Multiplayer: anfitrião decide a coleta e avisa a sala (servidor deduplica só pelo item); convidado pede o uso (`rocketreq`) e ativa na confirmação do anfitrião (`rocketuse`, deduplicado por pessoa); guardado viaja no estado de rede (`ri`), tempo ativo em `rk`.

## Tempo dos bots — medição

Simulação automatizada de corrida completa só com bots (script real do jogo, 60 passos/s), 8 sementes × 6 bots = 48 chegadas:

- **Antes** (especial ativando na coleta, coletável por todos): chegadas entre **72,5 s e 79,6 s**.
- **Depois** (especial consumido/guardado, um por pessoa): chegadas entre **72,5 s e 81,8 s** — um pouco mais lento porque o foguete deixou de ser para todos, como esperado pelo equilíbrio novo.

Conclusão: o tempo dos bots está certo (referência 75–95 s; nada perto de "minutos" — 1:16 no relógio é 76 segundos). Nenhuma mudança de velocidade dos bots foi feita. O cenário `bj` em `v4/testes/bots.test.js` guarda a faixa (65–105 s) na suíte regressiva.

## Testes executados

- Novos/atualizados: `foguete.test.js` as–aw revisados + bf–bi (um por pessoa, botão/tecla, critério dos bots, confirmação do anfitrião); `servidor.test.js` h2 (consumido, pedido e uso confirmado); `bots.test.js` bj (tempos de chegada).
- Suíte completa da V4 (`npm test`) verde; JS embutido conferido; servidor local 200/`/healthz` ok; site publicado conferido. Performance não executado.
- Pendente: validação pela Michele do botão do especial e do tempo dos bots em jogo real.
