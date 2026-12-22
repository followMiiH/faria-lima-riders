# Testes regressivos — roteiro

Este roteiro vale para **toda nova implementação** do Faria Lima Riders, em qualquer versão. Uma implementação só é considerada concluída com a regressão verde e o site publicado conferido no fluxo alterado.

## Regra principal

1. Antes de concluir, rode a **suíte regressiva completa da versão alterada** (não só o arquivo do que mudou).
2. **Bug novo vira cenário automatizado** junto da correção, reproduzindo a sequência que falhava — assim ele não volta sem a suíte acusar.
3. Se a mudança toca mais de uma versão (ex.: V3 e V4), rode a suíte de **cada** versão tocada.

## Passo a passo a cada implementação

1. **Suíte automatizada** na pasta da versão alterada:
   ```bash
   cd v4   # ou v3, v2
   npm test
   ```
   Todos os cenários precisam passar (saída final de cada arquivo de teste sem erro).
2. **Sintaxe do JavaScript embutido**: extraia o `<script>` principal de `jogo/index.html` e rode `node --check` nele (e em `server.js`, se alterado).
3. **Servidor local**: suba com `npm start` e confira `GET /` retornando 200 com a tela inicial e `GET /healthz` respondendo ok.
4. **Publicação**: commit na `develop`, Pull Request para a `main`, merge (ver `AGENTS.md`). O Render publica da `main`.
5. **Conferência visual do site publicado**, no fluxo que a implementação mudou, do jeito que o jogador abre (incluindo tamanho de celular quando a mudança é de tela/toque):
   - a tela inicial monta de verdade (título, capa, labels, controles populados, canvas desenhado);
   - a ação principal do fluxo responde (escolher jogador, largar, o botão/comportamento novo);
   - marcador de código presente no HTML, HTTP 200 ou `/healthz` ok, sozinhos, **não** provam que o fluxo funciona.
6. **Registro**: anote na issue o que foi rodado e o resultado (suíte, conferência visual, o que ficou para validação em aparelho real).

## Mapa das suítes

Cada versão tem sua pasta `testes/`; `npm test` roda os arquivos na ordem do `package.json` da versão. A V1 é congelada e não tem suíte.

| Arquivo | O que cobre | V2 | V3 | V4 |
|---|---|---|---|---|
| `servidor.test.js` | Servidor de salas: criar/entrar por código, tamanho da sala, bots/ajustar, largada sincronizada, reconexão, promoções, dedupe de coletas/itens | ✅ | ✅ | ✅ |
| `resultado.test.js` | Tela de resultado com todos os jogadores reais, vencedor, layout | ✅ | ✅ | ✅ |
| `inclinacao.test.js` | Controle inclinando o celular: padrões, zona morta, calibração, eixos retrato/paisagem | — | ✅ | ✅ |
| `paisagem.test.js` | Retrato × paisagem: escolha salva, paisagem forçada, comboboxes (V4), tela cheia (V4) | — | ✅ | ✅ |
| `toque.test.js` | Botões de toque: multi-touch por dedo, pulo rápido, setinhas última-direção-vence, PULO alcançável com setinhas em 360 px | — | ✅ | ✅ |
| `elenco.test.js` | Elenco alfabético, sem pré-seleção, destaque/cards da seleção | — | ✅ | ✅ |
| `energeticos.test.js` | Latas que não somem, energia equilibrada pela posição | — | — | ✅ |
| `foguete.test.js` | Item especial: um por pessoa, guardado, botão próprio, 10 s invulnerável | — | — | ✅ |
| `itens.test.js` | Caixas de item, banana, capacete, foguete imune, multiplayer | — | — | ✅ |
| `bots.test.js` | Tempo de chegada dos bots dentro da faixa esperada | — | — | ✅ |

## Checklist manual (o que a automação não cobre)

Em aparelho real, quando a mudança tocar essas áreas:

- [ ] Setinhas + PULO ao mesmo tempo (multi-touch direção e pulo), retrato e paisagem
- [ ] Inclinar o celular: permissão do sensor, neutro confortável, virar para o lado certo
- [ ] Paisagem: apresentação deitada com a rotação do aparelho travada; tela cheia na V4
- [ ] Multiplayer entre dois aparelhos (criar sala, código, largada, resultado igual nos dois)
- [ ] iPhone: setinhas alternando rápido sem travar as duas
- [ ] Sensação/equilíbrio de valores novos (energia, itens, tempos) em corrida real

## Como adicionar um cenário novo

1. Prefira testar o **código real**: extraia a função do `jogo/index.html` (padrão dos arquivos existentes) em vez de copiar a lógica para o teste.
2. Nomeie o cenário com a próxima letra da sequência do arquivo e uma frase curta do comportamento.
3. Se criar arquivo novo em `testes/`, inclua-o no script `test` do `package.json` da versão.
4. O cenário de um bug deve falhar no código antigo e passar no corrigido.

## Teste de performance (separado)

O teste de performance de jogadores simultâneos **não** faz parte desta regressão: tem roteiro próprio em `doc/v2/roteiro-teste-performance.md` e só é executado quando solicitado pela responsável pelo projeto, nunca automaticamente a cada implementação.
