# Faria Lima Riders

Jogo de corrida de patinete e patins na ciclofaixa da Avenida Faria Lima, São Paulo.
Título no jogo: **Faria Riders Condado — A corrida dos Faria Limers!**

## Versões

- **V1** (`v1/jogo/`): protótipo jogável 2D/2.5D iniciado pelo Rubens (Rubão), com lobby multiplayer via PeerJS, 20 corredores e corrida ponto a ponto de 1.000 m. Documentação e handover em `doc/v1/`.
- V2, V3 e seguintes serão desenvolvidas em pastas próprias, sem alterar a V1 publicada.

## Rodar a V1 localmente

Sirva a pasta `v1/jogo/` com um servidor estático e abra o endereço no navegador:

```bash
python3 -m http.server --directory v1/jogo
```

O multiplayer exige internet (CDN e broker do PeerJS) e dois aparelhos ou contextos de navegador.
