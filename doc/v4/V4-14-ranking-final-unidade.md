# V4-14 — Ranking final: unidade da diferença confusa

Status: implementada em 2026-12-23 — coluna TEMPO / DISTÂNCIA, quem não terminou mostra "+X mt"; cenário regressivo `bu` em `v4/testes/resultado.test.js`; suíte completa verde

## Relato

"O ranking final mostra o tempo de diferença em minutos, deveria ser segundos, não? Isso jogando contra os bots"

Na captura: vencedora 1:11.2; demais "+32 m", "+75 m" etc. sob a coluna TEMPO. O "m" é metros atrás no momento da chegada (os bots ainda não tinham terminado, então não há tempo final deles), mas a coluna TEMPO faz ler como minutos.

## Comportamento esperado

- Diferença legível sem ambiguidade: quem terminou mostra o tempo; quem não terminou mostra a distância com a unidade "mt" (ex.: "+32 mt" — formato definido pela Michele em 2026-12-23: "coloque como 'mt'. Porque senão ainda vai causar confusão") e o cabeçalho da coluna deixa isso claro (TEMPO / DISTÂNCIA).
- Vale para bots e multiplayer (jogador real que ainda não terminou idem).
- Sem mudar apuração, posições ou tempos. Só a V4 muda; V1 congelada, V2/V3 intactas.
- Cenário regressivo cobrindo a formatação (tempo de quem terminou × metros atrás de quem não terminou).

## Testes

- Roteiro de `doc/testes-regressivos.md` executado por completo.
- Site publicado conferido visualmente na tela de resultado.
- Validação no celular da Michele.
