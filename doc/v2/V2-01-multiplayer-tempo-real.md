# V2-01 — Multiplayer em tempo real com sala e código

Status: concluída e publicada na `main` em 2026-12-17 (delegada a pedido da Michele); criação do serviço `faria-lima-riders-v2` no Render e validação entre dois celulares físicos pendentes

## Pedido

Uma pessoa gera uma sala e um código, passa esse código para outras pessoas
e elas jogam a mesma corrida, cada uma em seu celular, em tempo real.

## Estado atual

A V1 já traz um MVP disso via PeerJS/WebRTC (botão "Jogar com seus amigos",
sala com código de 6 caracteres e link de convite, até 6 humanos com a IA
completando o grid, largada sincronizada), entregue pelo Rubão. Porém nunca
foi validado entre dois celulares físicos em redes diferentes, e algumas
redes móveis/Wi-Fi de empresa bloqueiam WebRTC direto entre aparelhos.

A V1 está congelada: nada aqui altera `v1/jogo/`. A V2 nasce em `v2/`,
partindo da V1 como base, com serviço próprio no Render
(`faria-lima-riders-v2`).

## Escopo da V2-01

Implementar o multiplayer da V2 de forma confiável entre celulares em redes
diferentes, sem depender de conexão direta entre aparelhos: servidor de
salas próprio (WebSocket) servindo também o jogo, para o código da sala
funcionar em qualquer rede (Wi-Fi, 4G/5G).

- Criar sala e gerar código curto, com link de convite.
- Entrar na sala digitando o código em outro celular.
- Até 6 humanos; a IA completa o grid até 6 corredores.
- Escolha de corredor refletida para todos, sem duplicados.
- Largada sincronizada e posições em tempo real durante os 1.000 m.
- Latas de energético disputadas decididas de forma consistente.
- Resultado igual em todos os aparelhos e revanche na mesma sala.
- Reconexão e queda de um jogador sem travar a sala dos demais.
- Modo solo da V1 preservado, sem regressões nas regras do handover
  (colisão justa, turbo finito, patins iguais ao patinete, sem screen
  shake, Manu principal com card do mesmo tamanho, tela inicial simples).

## Critérios de aceite

1. Dois clientes em redes diferentes entram na mesma sala pelo código.
2. Ambos veem o mesmo grid, largam juntos e veem as posições um do outro
   em tempo real até o fim dos 1.000 m.
3. O resultado final é o mesmo nos dois aparelhos.
4. Revanche na mesma sala funciona sem gerar novo código.
5. Testes automatizados do servidor de salas e do fluxo de corrida
   passando; site publicado da V2 conferido após o merge na `main`.
6. Validação final entre dois celulares físicos fica registrada como
   pendente para a Michele/Rubão, sem bloquear a publicação.

## Entrega (2026-12-17)

- A V2 nasceu em `v2/` a partir da V1 (cópia de `v1/jogo` para `v2/jogo`;
  nada em `v1/` foi alterado). O único arquivo do jogo que difere da V1 é
  `v2/jogo/index.html`, e só no transporte do multiplayer.
- Servidor de salas próprio em `v2/server.js`: Node puro, zero
  dependências (WebSocket RFC 6455 implementado no próprio servidor),
  servindo o jogo e as salas em `/ws` no mesmo domínio, porta via
  `process.env.PORT`. Sem depender de conexão direta entre aparelhos,
  o código da sala funciona em Wi-Fi e 4G/5G.
- O servidor é a autoridade do lobby (código de 6 caracteres, até 6
  humanos, corredor sem duplicados, grid com IA até 6, largada
  sincronizada, latas decididas uma única vez); o anfitrião continua
  simulando a IA e decidindo as latas, como na V1. Posições a ~12 Hz
  com interpolação, resultado e revanche na mesma sala preservados.
- Reconexão com token (lugar guardado por 45 s, retomada do grid se a
  corrida estiver andando) e promoção do próximo amigo se o anfitrião
  sair de vez — queda de um jogador não trava a sala dos demais.
- Testes automatizados em `v2/testes/servidor.test.js` (`npm test` em
  `v2/`): HTTP/healthz/traversal, criar/entrar, rejeições (código
  inexistente, sala cheia, corrida andando), corredor duplicado/troca,
  largada e grid idêntico, posições, latas, revanche, reconexão, queda
  sem travar a sala, saída de convidado e promoção de anfitrião —
  todos verdes, incluindo conferência com o servidor local de verdade
  (jogo carregando, sala criada e corrida simulada entre dois clientes).
- `render.yaml` ganhou o serviço `faria-lima-riders-v2` (Node, branch
  `main`, root `v2`, `npm start`, health check `/healthz`), sem mexer
  no serviço da V1.

## Pendências honestas

1. Criar o serviço `faria-lima-riders-v2` no Render a partir da `main`
   e conferir o site publicado (a V2 só fica jogável online depois
   disso).
2. Validação final entre dois celulares físicos em redes diferentes
   (Wi-Fi contra 4G/5G), pela Michele/Rubão — critério 6, não bloqueia
   a publicação.
