# V4-13 — Substituir imagens dos ciclistas da pista

Status: implementada em 2026-12-23, aguardando validação no celular da Michele

## Implementação

- 14 sprites em `v4/jogo/assets/sprites/ciclista_frente_1..4.webp` e `ciclista_costas_1..10.webp`: fundo magenta removido (transparência sem halo, sombra magenta fora), folhas 2×2 recortadas em quadros, altura 512, 17–33 KB cada.
- Registro em `SPRITE_SRC.cyclists` (`front`/`back`); escolha estável por seed do ciclista (`cyclistSprite`), com os 4 contrários usando as 4 artes de frente e costas variadas entre bicicleta/e-bike.
- Pré-carregamento das variantes no menu; desenho vetorial só como reserva de carregamento; sombra de contato, selo de mão dupla e marcador de e-bike mantidos; escala 1,72 m e física/colisão inalteradas.
- Cenário regressivo `bt` em `v4/testes/toque.test.js` (arquivos, registro, uso frente/costas, estabilidade/variedade das seeds).

## Pedido

"Quero substitua as imagens dos ciclistas que estão andando pela pista por essas imagens na v4"

Imagens enviadas (fundo magenta uniforme, bicicleta laranja compartilhada):
- Frente: homem de terno de frente; homem de terno em 3/4; mulher de blazer em 3/4; mulher de blazer de frente.
- Costas: folha 2×2 do homem de terno de costas (mochila / sem mochila / bolsa transversal); folha 2×2 da mulher de costas (idem); mulher de costas em 3/4; homem de camiseta e mochila de costas em 3/4.

## Comportamento esperado

- Ciclistas dinâmicos da pista na V4 usam as novas imagens: sentido contrário (oncoming) com vistas de frente; bicicleta/e-bike no mesmo sentido com vistas de costas. Variedade entre encontros (não repetir sempre a mesma imagem), escolha estável por ciclista (sem trocar no meio do encontro).
- Fundo magenta removido (transparência limpa, sem halo rosa), recorte justo, folhas 2×2 separadas em quadros individuais, arquivos otimizados para celular.
- Escala/ancoragem no chão coerentes com a colisão justa atual; selo de mão dupla e marcador de e-bike mantidos; desenho vetorial só como reserva enquanto a imagem carrega.
- Sem mudança de física, velocidades, posições ou dificuldade. Só a V4 muda; V1 congelada, V2/V3 intactas.
- Cenário regressivo cobrindo presença/uso das novas imagens onde automatizável.

## Testes

- Roteiro de `doc/testes-regressivos.md` executado por completo.
- Site publicado conferido visualmente em corrida: ciclista contrário de frente e bicicleta de costas reconhecíveis, sem fundo magenta.
- Validação no celular da Michele.
