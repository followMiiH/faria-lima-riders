# V4-08 — Banner sem cortar rostos e cards de personagem alinhados (V4)

Status: concluída em 2026-12-20, retorno da Michele (mesma mudança da V3-08, na V4)

## Retorno

Banner com enquadramento ruim cortando os rostos; cards um pouco melhores, mas diminuir a altura de cada bloquinho; foto quadrada e alinhada ao topo, para nomes grandes não desalinharem as fotos.

## Comportamento esperado

- Capa mostrando os rostos (object-position/altura ajustados), bloco de escolha com destaque mantido.
- Cards mais baixos, foto quadrada no topo, todas alinhadas; nome abaixo com altura consistente.
- Alfabética, sem pré-seleção, comboboxes mantidos; retrato/paisagem legíveis.
- Só a V4 nesta issue; V1 congelada, V2 intacta.

## Testes

- Cenários de CSS/estrutura; suíte completa da V4 verde; site publicado e conferido. Performance não executado.
- Validação visual da Michele.

## Implementação (2026-12-20)

Mesma mudança da V3-08: capa com `object-position` mirando a faixa dos rostos (desktop 28%, celular 22%, paisagem 18% com altura maior), foto quadrada alinhada ao topo, nome com altura consistente, cards mais baixos, comboboxes mantidos. Cenário bo em `testes/elenco.test.js`; suíte completa verde. Status: concluída e publicada; validação visual da Michele pendente.
