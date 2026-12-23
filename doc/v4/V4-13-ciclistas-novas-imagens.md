# V4-13 — Substituir imagens dos ciclistas da pista

Status: aberta em 2026-12-23, pedido da Michele com 8 imagens enviadas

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
