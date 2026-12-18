# V2-03 — Anfitrião escolhe quantos jogadores na sala

Status: concluída e mergeada na `main` em 2026-12-17 (delegada a pedido da Michele); conferência do site publicado após o deploy e validação entre celulares físicos ficam com a agente principal/Michele

## Decisão

A Michele decidiu **manter o limite de 6 jogadores por sala**, mesmo com o
teste de performance da V2-02 aprovando 20 simultâneos. Em compensação,
quem cria a sala passa a escolher o tamanho dela.

Nas palavras dela: "deixe a opção do jogador que está criando a sala
selecionar quantos jogadores terão na sala. Se não tiver jogadores o
suficiente, pergunte se deve completar com bots ou se ele quer ajustar?"

## Escopo

- No lobby, o anfitrião tem um seletor de quantos jogadores terão na sala:
  de **2 a 6**, padrão 6. Convidados veem o número escolhido, sem poder
  alterar, atualizado em tempo real quando o anfitrião muda.
- O número escolhido é o tamanho total da corrida e também o teto de
  humanos da sala: com a sala no número escolhido, novo humano é recusado
  com mensagem clara de sala cheia.
- O anfitrião não consegue reduzir o número para menos do que os humanos
  já presentes na sala.
- Ao largar com menos humanos do que o número escolhido, o jogo pergunta
  ao anfitrião, antes de largar:
  - **Completar com bots**: a IA fecha o grid até o número escolhido
    (comportamento atual, agora explícito e escolhido).
  - **Ajustar**: a corrida larga só com os humanos presentes, sem bots,
    e o tamanho da sala passa a ser esse número.
  - Voltar/cancelar para esperar mais gente, sem largar.
- Com humanos igual ao número escolhido, larga direto, sem pergunta.
- Revanche na mesma sala mantém o tamanho escolhido; se alguém saiu entre
  corridas, a pergunta bots/ajustar vale de novo na nova largada.
- Servidor é a autoridade: valida seletor, teto de humanos e a escolha
  bots/ajustar; cliente adulterado não fura o limite de 6 nem o tamanho
  da sala.
- Textos do lobby/help atualizados para explicar a escolha, sem quebrar as
  regras do handover (tela inicial simples, Manu principal etc.).
- Modo solo inalterado. V1 congelada, intocada.

## Critérios de aceite

1. Anfitrião escolhe 2–6 no lobby; convidados veem a mudança em tempo
   real e não conseguem alterar.
2. Sala com tamanho 4 recusa o 5º humano com mensagem de sala cheia.
3. Largar com 3 humanos numa sala de 6 pergunta bots ou ajustar;
   completar com bots gera grid de 6 (3 humanos + 3 bots).
4. Ajustar com 3 humanos numa sala de 6 gera grid de 3, sem bots, e o
   tamanho da sala vira 3.
5. Cancelar a pergunta não larga e mantém todo mundo na sala.
6. Testes automatizados novos cobrindo os itens acima, suíte regressiva
   verde, site publicado conferido após o merge na `main`.
7. Teste de performance **não** é executado nesta issue (regra da Michele:
   só quando ela pedir, ou com pergunta prévia).

## Entrega (2026-12-17)

- Limite publicado mantido em 6. No lobby, o anfitrião tem o seletor
  "Jogadores na sala" (2 a 6, padrão 6); convidados veem o número em
  tempo real, com o seletor desabilitado. O servidor valida tudo: só o
  anfitrião muda, faixa 2–6, nunca abaixo dos humanos presentes e nunca
  durante a corrida; o tamanho nunca passa do limite do ambiente
  (`LIMITE_JOGADORES` da V2-02 continua existindo só para o teste de
  performance, padrão 6 no Render).
- O tamanho é o total da corrida e o teto de humanos: sala cheia nesse
  número recusa novo humano com mensagem clara ("A sala está cheia
  (4/4)…").
- Largar com menos humanos que o tamanho pergunta ao anfitrião antes de
  largar (no lobby e também na revanche): **completar com bots** (IA
  fecha o grid até o tamanho), **ajustar** (larga só com os presentes,
  sem bots, e o tamanho da sala vira esse número) ou **esperar mais
  gente** (não larga, todos seguem na sala). Sala cheia no tamanho
  escolhido larga direto, sem pergunta. O servidor é a autoridade: sem
  escolha válida ele responde `confirmStart` e não larga; convidado não
  muda tamanho nem força bots/ajuste.
- Revanche mantém o tamanho e pergunta de novo se alguém saiu; promoção
  de anfitrião preserva o tamanho e o novo anfitrião ganha o
  seletor/pergunta. Textos do lobby, do "Como jogar" e do botão da tela
  inicial explicam a escolha; modo solo inalterado; V1 intocada.
- Testes: cenários existentes adaptados ao novo fluxo (confirmStart +
  bots) e cenários novos n–r em `v2/testes/servidor.test.js` cobrindo
  seletor só do anfitrião refletido, teto/recusa, não reduzir abaixo
  dos presentes, bots gerando grid cheio, ajustar gerando grid só de
  humanos e mudando o tamanho, cancelar sem largar, revanche e
  promoção — suíte inteira verde (a–r). Servidor local conferido
  servindo o lobby novo e `/healthz` ok. Teste de performance **não**
  executado nesta issue.
