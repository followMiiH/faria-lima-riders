# V4-04 — Especial guardado com botão próprio e tempo dos bots

Status: aberta em 2026-12-18, após teste da Michele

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
