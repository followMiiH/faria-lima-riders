# V3-01 — V3 com opção de controle inclinando o celular

Status: aberta em 2026-12-18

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
