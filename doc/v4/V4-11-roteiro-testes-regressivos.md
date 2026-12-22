# V4-11 — Documento de testes regressivos no repositório

Status: aberta em 2026-12-22, pedido da Michele

## Pedido

"Queria que você montasse um documento de testes regressivos e deixasse no repositório. Esses testes deveriam ser executados a cada nova implementação."

## Entrega esperada

- Documento `doc/testes-regressivos.md` no repositório, neutro para qualquer contribuidor, com:
  - O que rodar a cada nova implementação (suíte automatizada completa da versão alterada via `npm test`, sintaxe do JS embutido, servidor local, conferência visual do site publicado no fluxo alterado).
  - Mapa das suítes existentes por versão (arquivos em `testes/`, o que cada um cobre: servidor/salas, resultado, inclinação, paisagem, toque, energéticos, foguete, itens, elenco, bots).
  - Checklist manual curto para o que automação não cobre (celular real: setinhas + pulo multi-touch, inclinar, paisagem/tela cheia, multiplayer entre aparelhos).
  - Regra: implementação só é considerada concluída com a regressão verde; bug novo vira cenário automatizado antes/junto da correção.
  - Relação com o teste de performance (separado, só quando solicitado — roteiro próprio).
- `AGENTS.md` ganha seção apontando para o roteiro e a regra de executar a cada implementação.
- Executar o roteiro nesta própria entrega como prova.

## Testes

- Suítes das versões tocadas verdes; documento publicado e conferido no repositório.

## Entrega (2026-12-22)

Documento criado em `doc/testes-regressivos.md` (regra, passo a passo, mapa das suítes V2/V3/V4, checklist manual, como adicionar cenário, relação com performance) e seção "Testes regressivos" no `AGENTS.md` apontando para ele. Roteiro executado nesta entrega: suíte completa da V4 verde, sintaxe conferida, site publicado conferido.
