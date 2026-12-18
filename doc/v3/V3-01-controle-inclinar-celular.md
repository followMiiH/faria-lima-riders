# V3-01 — V3 com opção de controle inclinando o celular

Status: concluída e mergeada na `main` em 2026-12-18; criação do serviço `faria-lima-riders-v3` no Render e conferência do site publicado em seguida; validação da sensação de inclinar em celular físico com a Michele/Rubão

## Implementação

- V3 em `v3/` a partir da cópia completa da V2 (mesmo servidor de salas); só mudam `jogo/index.html`, `README.md`, `package.json` e o teste novo `testes/inclinacao.test.js`.
- Seletor **Direção: Setinhas × Inclinar o celular** na tela inicial, setinhas como padrão (sem escolha salva vale setinhas), escolha salva em `localStorage`.
- Modo inclinar: `deviceorientation` com permissão pedida no toque quando o navegador exige (iOS), neutro calibrado a cada largada, zona morta de 3°, proporcional até a virada máxima em 22° (mesma velocidade lateral máxima das setinhas), suavização, retrato/paisagem tratados, setinhas somem da tela (pulo/turbo/freio ficam), teclado continua valendo, solo e multiplayer por aparelho.
- Sem sensor ou permissão negada: aviso na tela e volta para as setinhas, sem travar.
- Testes: cenários novos x–z (padrão setinhas, zona morta/proporcional/limite/neutro, orientação da tela e evento sem sensor) e suíte completa da V3 verde, incluindo os cenários herdados. Teste de performance não executado, conforme a regra.
- `render.yaml` ganhou o serviço `faria-lima-riders-v3` sem alterar V1/V2.

## Pedido

Gerar a V3 igual à V2, porém com outra opção de controle de direção. Hoje a direção no celular é só pelas setinhas na tela. O jogador deve poder escolher entre:

- **Setinhas** (controle atual) — é o **padrão**: quem não alterar nada joga pelas setinhas, como hoje.
- **Inclinar o celular** — controle por inclinação (giroscópio/acelerômetro, `deviceorientation`), como nos joguinhos de corrida: inclinar para a esquerda vira para a esquerda, inclinar para a direita vira para a direita.

## Comportamento esperado

- A V3 nasce em `v3/` (código) e `doc/v3/` (documentação), a partir de uma cópia da V2 completa: multiplayer com sala e código, tamanho da sala com bots/ajustar, resultado com todos os jogadores reais, servidor de salas próprio. V1 congelada e V2 publicada não são alteradas.
- Seletor de controle visível e fácil de achar antes de correr (tela inicial e/ou "Como jogar"), com as duas opções nomeadas de forma clara: setinhas × inclinar o celular. A escolha fica salva no aparelho (`localStorage`) para as próximas corridas; sem escolha salva, vale setinhas.
- No modo inclinar:
  - Pedir a permissão do sensor quando o navegador exigir (iOS: `DeviceOrientationEvent.requestPermission()` a partir do toque do jogador). Se a permissão for negada ou o aparelho/navegador não tiver sensor, avisar de forma clara e voltar para as setinhas, sem travar o jogo.
  - Calibração: a posição em que o jogador segura o celular ao largar (ou ao ativar) é o neutro; zona morta pequena para não virar sozinho; inclinação proporcional à virada, com limite, suave (sem tremida) e com a mesma velocidade lateral máxima das setinhas — nem vantagem nem desvantagem de desempenho.
  - As setinhas de direção somem da tela (o resto dos botões — pulo, turbo, freio/drift — continua). Teclado no computador continua funcionando como hoje.
  - Funciona no solo e no multiplayer online, para o jogador local de cada aparelho; a escolha de um jogador não afeta os outros.
  - Trocar de controle no meio da corrida não é obrigatório; se houver pausa, pode oferecer a troca ali também.
- "Como jogar" explica as duas opções.
- Publicação própria: serviço `faria-lima-riders-v3` no Render (web, Node, gratuito), branch `main`, pasta `v3`, deploy automático, health check `/healthz` — mesmo padrão da V2. `render.yaml` ganha o serviço da V3 sem alterar os da V1/V2.

## Testes

- Cenários automatizados novos para a lógica de inclinação (conversão inclinação → direção com zona morta, calibração/neutro, limite e suavização) e para o padrão setinhas/sem escolha salva.
- Suíte completa da V3 (`npm test` em `v3/`, incluindo os cenários herdados da V2) verde.
- Conferência do site publicado da V3 após o deploy: página carrega, seletor de controle presente com setinhas como padrão, `/healthz` ok; V1 e V2 intactas.
- Teste de performance não é executado nesta issue (só quando solicitado pela responsável pelo projeto).
- Validação da sensação de inclinar em celular físico fica para a Michele/Rubão.
