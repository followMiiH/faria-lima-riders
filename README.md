# Faria Lima Riders

Jogo de corrida de patinete e patins na ciclofaixa da Avenida Faria Lima, São Paulo.
Título no jogo: **Faria Riders Condado — A corrida dos Faria Limers!**

Corrida ponto a ponto de 1.000 m com 20 corredores (13 de patinete e 7 de patins,
competindo em igualdade), turbo finito com latinhas disputadas, saltos, drift e
multiplayer em tempo real: uma pessoa cria a sala, compartilha o código e todo
mundo joga do próprio celular.

## Jogar

- **V3** (atual): https://faria-lima-riders-v3.onrender.com
- **V2**: https://faria-lima-riders-v2.onrender.com
- **V1**: https://faria-lima-riders-v1.onrender.com

## Versões

Cada versão vive em pasta própria, separada das anteriores, com documentação em
`doc/<versão>/` e serviço próprio de publicação a partir da branch `main`.

- **V1** (`v1/jogo/`): protótipo jogável 2D/2.5D iniciado pelo Rubens (Rubão),
  com lobby multiplayer via PeerJS. **Congelada**: o código dessa versão não é
  alterado, exceto configuração de publicação. Documentação e handover em
  `doc/v1/` — as regras e decisões registradas lá valem para o projeto.
- **V2** (`v2/`): multiplayer com servidor de salas próprio (WebSocket, sem
  dependências), código de sala e link de convite, até 6 humanos por sala. Quem
  cria a sala escolhe o tamanho dela (2 a 6); faltando gente, o jogo pergunta se
  completa com bots ou ajusta para os humanos presentes. O resultado final mostra
  todos os jogadores reais.
- **V3** (`v3/`): a V2 com escolha de controle de direção na tela inicial —
  setinhas (padrão) ou inclinar o celular — e escolha de tela em retrato (padrão)
  ou paisagem. As escolhas ficam salvas no aparelho de cada jogador.

## Rodar localmente

V3 (e V2, trocando a pasta), com Node.js 18 ou mais novo, sem instalar nada:

```bash
cd v3
npm start        # http://localhost:3000
npm test         # suíte regressiva
```

V1, com um servidor estático:

```bash
python3 -m http.server --directory v1/jogo
```

O multiplayer da V1 exige internet (CDN e broker do PeerJS) e dois aparelhos ou
contextos de navegador.

## Contribuir

- Faça um fork e proponha as mudanças em **Pull Request para a branch
  `develop`**. Não é necessário — nem esperado — ter acesso de escrita ao
  repositório para contribuir.
- A branch `main` é protegida: só entra código via Pull Request, com aprovação
  da mantenedora (`@followMiiH`, revisora obrigatória) e conversas resolvidas.
  **O merge do Pull Request da `develop` para a `main` é feito somente pela
  mantenedora**, e é esse merge que publica o jogo.
- Desenvolvimento novo vai na versão atual ou em pasta de versão nova, sem
  alterar as versões anteriores publicadas — em especial a V1, que é congelada.
- Antes de abrir o Pull Request, rode `npm test` na pasta da versão alterada.
  O teste de performance (`doc/v2/roteiro-teste-performance.md`) não faz parte
  da suíte regressiva e só é executado quando a mantenedora solicitar.
- As convenções completas do projeto estão em [`AGENTS.md`](AGENTS.md).
