# Faria Riders Condado — documento de handover

**“A corrida dos Faria Limers!” · São Paulo**

Documento principal para quem vai continuar o desenvolvimento do jogo sem ter acompanhado a conversa original. Estado registrado em **17 de dezembro de 2026**. O dono do projeto e diretor criativo é **Rubens** — ele aprova visual, sensação de jogo e escopo testando no aparelho dele. Decisões dele registradas aqui não devem ser revertidas sem ele pedir.

---

## 1. O que é o jogo

- **Título oficial:** Faria Riders Condado. Assinatura: “A corrida dos Faria Limers!”. O texto exato do logo é `FARIA RIDERS CONDADO`.
- **Conceito:** jogo de corrida multiplayer de patinete e patins numa ciclofaixa de canteiro central paulistana, inspirada na Avenida Faria Lima: faixa vermelha, grama dos dois lados, palmeiras, torres de vidro, cruzamentos com semáforo, ônibus e carros ao redor, e o prédio em arco da Faria Lima como marco de fundo.
- **Plataforma-alvo final:** PC e console. O que existe hoje é um **protótipo jogável 2D/2.5D** (sprites realistas recortados, câmera em terceira pessoa atrás e acima, estilo Mario Kart) rodando no navegador, inclusive no celular. Rubens decidiu manter o 2D por enquanto.
- **Plano 3D guardado:** existe um plano de versão 3D em engine (recomendação: **Godot 4**; Unity se console simultâneo/contratação travar; Unreal só com sócio/estúdio UE5), em `documentacao/03-plano-versao-3d.pdf`. Ele só deve ser retomado quando Rubens decidir sair do 2D. Atenção: o plano ainda cita a Marina como personagem-teste — ela saiu do projeto (ver seção 3); uma nova personagem-teste precisa ser definida quando o 3D retomar.
- **Tom visual:** realista e reconhecível, parecido com as fotos de referência enviadas por Rubens, mas com leitura imediata de jogo. Realismo no 2D vem de sprites recortados (2.5D pré-renderizado), luz, paleta e composição — não de camadas fotográficas sobre a pista.

## 2. Estado atual do protótipo

O protótipo incluído neste pacote (pasta `jogo/`) é a versão mais recente, **com o lobby multiplayer** (ver seção 5).

### Corrida

- Corrida **ponto a ponto de 1.000 m**, câmera em terceira pessoa atrás/acima do corredor.
- **Faixa jogável de 3,2 m** (reescalada em 13/12/2026; a medição que justificou está em `documentacao/06-medicao-fase1-escala-e-colisao.md`).
- **Colisão justa:** impacto só no contato visível, contra o núcleo desenhado de cada obstáculo, sem “folga fantasma” (medido: pior caso +0,02 m). Raspão de 0,35 m não pune e dá bônus de impulso. Impacto custa velocidade/ritmo, nunca elimina o corredor.
- **Pulo generoso** (aprovado por Rubens: “Esta ok.”): bunny hop com ápice de 0,65 m, ~0,68 s de ar, buffer de botão de 0,20 s, sombra marcando o pouso, sem salto duplo. Obstáculos baixos são puláveis ou desviáveis (rachadura, poça, tampa de bueiro, buraco, galho, cone); obstáculos altos colidem mesmo no ar. Pulo limpo e drift no ar dão impulso; encadear pulos/raspões sobe multiplicador de estilo até x5.
- **Turbo finito, sem tremida de tela** (nem no turbo nem no impacto): carga inicial de 40%, dreno manual de 0,30/s (carga cheia ≈ 3,3 s), sem regeneração passiva, sem carga não liga. Recarga principal por **14 latas de energético disputadas** (+45% de carga cada): todos podem pegar, **quem passa primeiro leva** e a lata some para todos — a IA pode roubar a do jogador e vice-versa. Recargas menores por raspão, pulo limpo e drift.
- **Drift** com mini-turbo, **contrafluxo** (ciclistas em sentido contrário com aviso visual), pedestres atravessando (se esquivam, sem atropelamento gráfico), bicicletas lentas, e-bikes em ritmo de disputa, carros cruzando em janelas do semáforo, ônibus longo cruzando ocasionalmente, ilha gramada com poste e chevron (duas rotas de ~1,7 m), cruzamentos/checkpoints a cada 250 m, totem na largada e arco quadriculado na chegada.
- Desafios de chão com imagens melhoradas (galho, carros, cone, poça, tampa, rachadura, buraco e ônibus com volume e sombra de contato) — entregues, ainda sem aprovação explícita de Rubens no aparelho.
- **Sorteio de grid:** toda corrida tem **sempre 6 players** — o personagem escolhido pelo jogador + 5 rivais sorteados entre os outros 19, sem repetir. O grid sorteado é mostrado na contagem da largada e cada revanche/reinício sorteia de novo. Decisão de Rubens em 15/12/2026.

### Telas e interface

- **Tela inicial** (avaliada por Rubens como “ficou melhor”): faixa laranja **só no título**, foto limpa logo abaixo sem véu/gradiente nem sobreposição (hoje é a capa v04, Manu e Rubens na frente — ver `artes-referencia/`), “Escolha seu jogador”, botão grande **JOGAR** em verde, **Ranking** e **“Jogar com seus amigos”** lado a lado, “Como jogar” discreto. Sem opção de 2 pessoas/1x1 e sem botão “Arte para Gemini” nessa tela (o código antigo de 1x1 pode existir dormente; não deve aparecer).
- **Seleção de jogador:** 20 cards, filtro Todos/Patinete/Patins e busca. Cada card tem botão **Detalhes** com ficha: retrato grande de frente, nome e idade, modalidade, visual/equipamento, estilo com barras de Equilíbrio/Turbo/Drift e botão “Correr com [nome]”.
- **Botão Menu** no canto superior direito durante contagem, corrida, pausa e resultado, preservando jogador escolhido e ranking. Sair no meio não registra tempo.
- **Ranking** de melhores tempos por corredor, salvo no navegador (localStorage), para os 20. Corredores novos começam zerados; tempos antigos são preservados; registros de quem saiu do elenco são purgados.
- **Tela final:** personagens de frente pelos retratos dos cards — vencedor comemorando (pulinhos, troféu, raios dourados, confete) e perdedor triste (postura caída, cores apagadas, nuvenzinha de chuva). Entregue, ainda sem aprovação explícita de Rubens. (Ele abandonou a ideia de GIF/quadros de comemoração por não conseguir enviar os arquivos.)
- **Controles:** no celular, botões PULO e TURBO; no teclado, WASD + Shift (pulo Espaço/E). Há medidor de FPS/qualidade e **resolução adaptativa** para segurar a fluidez em aparelhos fracos.

### Cenário

- Piso terracota liso com grão fino; só linha amarela tracejada e bordas brancas. Pictograma de bicicleta raro (~1 a cada 150 m), menor, translúcido, com teto de tamanho, fade-out perto da câmera e distância mínima garantida de 12 m de qualquer obstáculo fixo.
- Céu de manhã, fachadas de torres, texturas de grama/asfalto, copas com folhagem, palmeiras, totem legível na largada, prédio em arco no eixo da pista, trânsito lateral discreto.
- Correção conhecida: a grama verde “piscava” por causa da iluminação repetida do ladrilho da textura; foi corrigida achatando a iluminação do padrão, suavizando com a distância e defasando os lados. **Rubens ainda não confirmou no aparelho que parou de piscar.**

## 3. Elenco atual — 20 corredores

Todos têm card, ficha Detalhes, sprite de costas correndo e retrato de frente integrados. São **13 de patinete e 7 de patins**. Patins é modalidade de disputa igual (ver seção 4).

| # | Nome | Idade | Modalidade | Visual |
|---|------|-------|-----------|--------|
| 1 | **Manu** | 8 | Patinete | Vestido rosa de borboletas, capacete rosa, óculos vermelhos, patinete rosa. **Personagem principal** |
| 2 | **Rubens** | 40 | Patinete | Camiseta preta, calça oliva, barba cheia, capacete preto/oliva. Único casual do elenco original, exceção deliberada |
| 3 | Mário | 40 | Patinete | Colete azul de trader, camisa branca de manga dobrada, barba grisalha, capacete azul/branco |
| 4 | Carlos M | 36 | Patinete | Terno grafite, gravata verde voando de lado, capacete grafite/verde |
| 5 | Camila | 35 | Patinete | Mulher asiática, camisa social branca, calça preta, coque, capacete/patinete branco/preto |
| 6 | Michele | 30 | Patins | Terno preto, capacete preto/laranja, crachá laranja, patins preto/laranja |
| 7 | Ricardinho | 26 | Patinete | Camiseta preta, calça grafite, óculos, barba, capacete grafite, patinete preto/amarelo |
| 8 | Spera | 40 | Patins | Polo azul-marinho, calça marrom, barba, capacete azul-marinho, patins azul/branco |
| 9 | Vini | 32 | Patinete | Camiseta bordô, jeans, capacete bordô/preto, patinete preto/vermelho |
| 10 | Adrianinho | 30 | Patins | Camiseta terracota, calça preta, barba, tatuagens nos braços, capacete preto/vermelho, patins preto/vermelho |
| 11 | Matheus | 26 | Patinete | Camiseta preta, calça oliva, óculos, capacete oliva, patinete preto/oliva |
| 12 | Belinthanos | 45 | Patins | Polo verde-petróleo, jeans, capacete verde-petróleo, patins verde/preto |
| 13 | Neticia | 22 | Patinete | Camiseta azul-claro, calça preta, óculos, capacete azul-claro, patinete branco/azul |
| 14 | Anna | 25 | Patins | Macacão preto, crachá laranja, cabelo loiro curto, capacete preto/dourado, patins preto/dourado |
| 15 | Julia | 25 | Patinete | Cabelo ruivo longo, roupa preta, tatuagens nos braços, capacete preto/cobre, patinete preto/cobre |
| 16 | Beatriz | 25 | Patins | Blusa floral, jeans claro, óculos, crachá laranja, capacete coral/creme, patins creme/coral |
| 17 | Allison | 35 | Patinete | Camiseta preta, calça cáqui, óculos, barba grisalha, tatuagem no braço, capacete cáqui/preto |
| 18 | Breda | 35 | Patinete | Camiseta terracota, bermuda jeans, capacete azul-marinho/laranja, patinete azul-marinho/laranja |
| 19 | Diego | 35 | Patinete | Camiseta bege, jeans claro, cabelo cacheado, capacete verde/bege, patinete verde-escuro/bege |
| 20 | Serafim | 40 | Patins | Camiseta preta, calça bege, óculos, barba, capacete grafite/bege, patins grafite/bege |

Regras do elenco:

- **Manu é a personagem principal** (decisão de Rubens): primeira da grade, pré-selecionada, destaque **só visual** (borda/brilho rosa). O card dela tem **o mesmo tamanho** que os outros — Rubens corrigiu um card maior em 15/12/2026. **Sem selo escrito “Principal”** — ele pediu tirar em 16/12/2026. O sprite dela é um pouco menor que os adultos, com a mesma física.
- **Rubens é o segundo da grade** e, com a Manu, é a frente do jogo (foto da tela inicial e seleção). Decisão de 16/12/2026.
- **Marina foi removida do projeto** em 16/12/2026 (“não compõe mais o projeto” / “Remova a Marina”). Era a corredora de capacete azul/amarelo, terno azul-marinho, colete azul e lenço amarelo, antiga referência oficial de estilo. **Não usar Marina em arte nova, prompt, capa ou referência de estilo/escala.** Ela ainda aparece nos PDFs antigos de especificação (ver seção 7) — isso é resíduo, não elenco atual.
- **Beatriz original** (blazer coral, cabelo cacheado volumoso) foi substituída pela Manu e saiu do jogo. A **Beatriz atual (25, patins, blusa floral)** é uma personagem nova, enviada em 15/12/2026 — não confundir as duas.
- Nomes antigos: Mário chamava-se **Ricardo, 47** até 14/12/2026; Carlos M chamava-se **André** até 14/12/2026. Os nomes de arquivo internos dos sprites ainda usam `ricardo` e `andre` (ex.: `assets/ricardo_front_v01.jpg`) para preservar referências e histórico — na interface só aparecem Mário e Carlos M. Não “corrigir” os nomes de arquivo sem atualizar todas as referências.
- Idades de Carlos M (36) foram ajuste de trabalho a partir da leitura da imagem; as dos 15 novos e da Manu foram dadas por Rubens.

## 4. Regras que não podem regredir

Estas são correções e decisões explícitas de Rubens. Quebrar qualquer uma é regredir o projeto:

1. **Piso clean.** Marcações e pictogramas no chão nunca podem parecer obstáculos nem gerar excesso de informação visual. Sem rachaduras, remendos, manchas, folhas, hachuras ou anéis decorativos no piso.
2. **Nada fotográfico passando por cima da pista.** Camadas de árvores/copas em parallax foram rejeitadas e removidas. Texturas realistas nas laterais/fundo são aceitas, desde que nada cruze a faixa.
3. **Colisão justa, estilo California Games.** Impacto só no contato visível, sem folga fantasma; obstáculos reconhecíveis, sem escala exagerada para a faixa; desafios vistos com antecedência, padrão previsível, rota de desvio sempre possível; colisão custa só velocidade/ritmo, nunca elimina.
4. **Fluidez no celular acima de enfeite visual.** Toda melhoria visual precisa continuar leve e ser validada também pela sensação no aparelho de Rubens. Simulação/captura não substitui o teste dele.
5. **Animação só fica se parecer natural.** Pés sempre no deck no patinete; patinadores com balanço de patinação. **Agachadinha uma vez só** ao acionar o turbo ou na largada; segurando o botão, postura inclinada de velocidade, sem agachar repetidamente. O **empurrão com o pé foi rejeitado** e saiu da fila de artes — não reintroduzir.
6. **Sem screen shake**, nem no turbo nem no impacto. Velocidade se lê por FOV suave, linhas de vento e chama.
7. **Turbo finito** com carga e latas disputadas (quem passa primeiro leva). Não voltar a turbo infinito.
8. **Patins em disputa igual ao patinete:** mesma física, velocidade, turbo, pulo e colisão; muda só visual/animação. Nunca tratar patinador como enfeite ou categoria inferior.
9. **Manu principal com card do mesmo tamanho** e sem selo escrito; Rubens segundo. Destaque não autoriza ampliar elemento nem quebrar a igualdade da grade.
10. **Tela inicial simples como aprovada:** laranja só na faixa do título, foto limpa sem véu/gradiente/sobreposição, JOGAR verde, Ranking e “Jogar com seus amigos” lado a lado, sem 1x1/2 pessoas nem “Arte para Gemini” nessa tela.
11. **Correção visual só é declarada pronta/publicada com certeza visual conferida na superfície que o jogador vai abrir**, inclusive no link publicado — conferir a build local não prova o que o link serve. Sem certeza, não prosseguir. (Houve um episódio em que o link serviu versão antiga com degradê laranja sobre a capa.)
12. **Não confundir versões** (Muse, link público, arquivo do PC, hospedagem externa) e dizer qual versão cada lugar serve. Link público e arquivo do PC só são atualizados quando Rubens pede; aprovação anterior não é permissão permanente.
13. **Rubens de camiseta** é exceção deliberada; se uma arte nova “socializar” o Rubens, descartar a variação.
14. **Fotos de referência** servem para ambiente/composição: não copiar marcas, anúncios, textos legíveis de placas nem a imagem das pessoas fotografadas. Logos de console/selo em artes antigas são marcas de terceiros, só para uso interno até licenciamento.
15. **Não instalar ferramentas/pacotes** sem explicar a necessidade antes — Rubens já negou uma instalação e preferiu resolver com o que existia.

## 5. Multiplayer — MVP com lobby

Entregue em 17/12/2026, a pedido de Rubens (“Siga com o mvp”). Está incluído neste pacote, na pasta `jogo/`.

### Como funciona

- Botão **“Jogar com seus amigos”** abre o lobby: **criar sala** gera código curto de 6 caracteres e link de convite clicável no formato `endereço-do-jogo/?sala=CODIGO`; ou **entrar com o código** de um amigo, sem conta. Abrir o endereço com `?sala=CODIGO` entra direto na sala.
- **Até 6 humanos** por sala; se faltar gente, a **IA completa o grid até 6**. O anfitrião larga com 2+ humanos.
- Cada jogador escolhe seu corredor na sala (troca refletida para todos; personagem duplicado é barrado/trocado automaticamente).
- **Largada sincronizada** na mesma pista (obstáculos/latas de semente fixa; trânsito alinhado por relógio), posições transmitidas a ~12 Hz com interpolação/suavização, IA simulada no anfitrião, latas decididas pelo anfitrião (quem passa primeiro leva e some para todos).
- **Resultado** com colocações de todos, **revanche na mesma sala** (novo sorteio), voltar à sala e sair para o menu. Se o anfitrião sai, o convidado volta ao menu.
- **Equipes (duplas/3x3) ainda não existem** — ficaram para a etapa seguinte, por cima do lobby. A estrutura tem gancho preparado (`team: null`), mas o MVP é todos contra todos.

### Tecnologia e limitação importante

- Conexão **WebRTC ponto a ponto via PeerJS** (biblioteca carregada de CDN, `peerjs@1.5.4`, só ao abrir o lobby), com o anfitrião como autoridade da sala (topologia em estrela). Não há servidor próprio do jogo; o broker público do PeerJS só apresenta os aparelhos um ao outro.
- **O link público do Muse recusou publicar esta versão** por usar serviço externo de conexão (PeerJS). Por isso o link público e o arquivo do PC **seguem na versão anterior, sem lobby** (ver seção 6). Para amigos jogarem o multiplayer, o jogo precisa ser **hospedado fora** (Netlify, GitHub Pages etc.) ou o lobby ser trocado por pareamento manual por código, sem serviço externo — decisão pendente de Rubens; a recomendação registrada é hospedar fora.
- Neste pacote, o convite da sala aponta para o **endereço onde o jogo estiver hospedado** (não para o link do Muse). Conferido: as imagens referenciadas estão no pacote e o link de convite foi testado para endereço externo e para o Muse.

### O que foi testado e o que falta

- **Testado** com duas instâncias reais do jogo (dois contextos de navegador separados, transporte fiel à API do PeerJS com relay local, porque o ambiente de teste não alcança o broker externo): criar sala, código errado com erro claro, entrar com código, duplicado trocado automaticamente, troca de corredor refletida, largada sincronizada, corrida completa de 1.000 m com classificação e tempos idênticos nos dois lados, revanche na mesma sala e saída do anfitrião devolvendo o convidado ao menu — sem erros de console. Modo solo regredido à parte (JOGAR, grid de 6, pausa e Menu). Lobby conferido em tela de celular sem overflow.
- **Não testado ainda:** WebRTC real entre dois celulares físicos (a CDN do PeerJS e o broker responderam via rede da máquina de desenvolvimento, mas a conexão ponto a ponto de verdade só se confirma com dois aparelhos no link hospedado) e 3–6 humanos simultâneos.
- **Risco conhecido:** algumas redes móveis e Wi-Fi de empresa bloqueiam conexão WebRTC direta. O jogo estático roda em qualquer hospedagem HTTPS (ex.: GitHub Pages), mas a conexão entre celulares pode falhar em certas redes. Plano honesto registrado: publicar, testar um celular no Wi-Fi contra outro no 4G/5G e, se falhar, ajustar a conexão (ex.: servidor de retransmissão/TURN) sem refazer o jogo. **Não há certeza absoluta de que funcionará em toda rede** — isso foi dito a Rubens em 17/12/2026.
- Roteiro de teste com dois celulares: celular 1 abre o link hospedado, cria a sala e manda o convite; celular 2 abre o convite (entra direto) e escolhe o corredor; celular 1 toca em LARGAR. Conferir largada junta, posições ao vivo, resultado igual nos dois e revanche na mesma sala. Se falhar, registrar em que passo parou e o que apareceu na tela.

## 6. Versões — onde está o quê

| Lugar | Versão | Observação |
|-------|--------|------------|
| **Este pacote (`jogo/`)** | Mais recente, **com lobby multiplayer** | 20 corredores sem Marina, Manu/Rubens à frente, capa v04, patins igual, sorteio de grid, Detalhes |
| **Muse** (ambiente de desenvolvimento com Rubens) | Mesma versão com lobby | É onde as alterações são feitas e conferidas antes de publicar |
| **Link público do Muse** | Versão **sem lobby** (alinhada em 16/12/2026) | `https://muse.ai/s/corrida-de-patinete-prototipo-jogavel-xei7yxux02xb502/t1-R9jGVJTmGLncclJ-mZ8_Y2soQ31A6uyx2GBhYrHs` — conferido como visitante em 16/12/2026: Manu primeira, Rubens segundo, nenhuma Marina, capa v04. Não atualiza sozinho; a versão com lobby foi recusada nessa publicação por usar PeerJS |
| **Arquivo do PC** | Versão **sem lobby** (alinhada em 16/12/2026) | HTML único (~12 MB) que abre offline no navegador, sem instalar. `.exe` só se Rubens pedir |
| **Hospedagem externa** (Netlify/GitHub Pages) | **Nada publicado ainda** | Pacote pronto para hospedar é o conteúdo de `jogo/`; Rubens ainda não decidiu publicar nem pediu pacote em formato específico de GitHub Pages |

## 7. Estrutura do pacote e como rodar/hospedar

```
faria-riders-handover/
├── LEIA-ME-HANDOVER.md        ← este documento (Markdown)
├── LEIA-ME-HANDOVER.pdf       ← o mesmo documento em PDF
├── documentacao/              ← PDFs de especificação e medição (ver seção 8)
├── artes-referencia/          ← capa v04 atual e S-01 oficial + módulos
└── jogo/                      ← o jogo jogável com lobby
    ├── index.html             ← página única do jogo (HTML/CSS/JS)
    └── assets/                ← imagens: retratos, turnarounds, sprites, cenário
```

- **Rodar local:** sirva a pasta `jogo/` com qualquer servidor estático (ex.: `python3 -m http.server` dentro da pasta) e abra o endereço no navegador. Abrir o `index.html` direto do disco pode funcionar para o solo, mas o lobby e o carregamento de assets pedem HTTP/HTTPS. O multiplayer exige internet (CDN do PeerJS + broker) e dois aparelhos/contextos.
- **Hospedar fora (recomendado para o multiplayer):**
  - **Netlify Drop:** em `https://app.netlify.com/drop`, arrastar um zip contendo `index.html` + `assets/` na raiz. Sem conta, sobe com senha temporária; com conta gratuita, “reivindicar” (claim) o site para o link ficar aberto aos amigos.
  - **GitHub Pages:** subir `index.html` + `assets/` num repositório e ativar Pages. O jogo estático roda; a conexão WebRTC entre celulares é a parte a validar (ver seção 5).
  - Depois de hospedar: abrir o endereço, tocar em “Jogar com seus amigos”, criar sala e copiar o convite — ele já aponta para o endereço hospedado com `?sala=CODIGO`.
- **Gerar novo pacote:** compactar `index.html` + `assets/` mantendo essa estrutura na raiz do zip. Se o jogo for editado, conferir que toda imagem referenciada no `index.html` existe em `assets/` antes de compartilhar, e testar o link publicado como visitante (regra 11 da seção 4).
- **Nomes de arquivo internos** usam nomes antigos (`ricardo_*` = Mário, `andre_*` = Carlos M). Renomear exige atualizar todas as referências no `index.html`.
- O ranking fica no navegador de cada jogador (não há conta nem servidor de ranking).

## 8. Documentos de referência incluídos — e o estado de cada um

Na pasta `documentacao/`:

| Arquivo | O que é | Estado |
|---------|---------|--------|
| `01-especificacao-de-artes.pdf` | Especificação de artes para gerar no Gemini, 45 páginas: capa, galeria de turnarounds, fila de vistas de costas, prompts de desafios, logo com texto exato, STYLE LOCK realista | **Desatualizado quanto ao elenco:** ainda tem 108 menções à Marina, nenhuma à Manu, e não incorporou os 15 novos nem os patins. Nomes Mário/Carlos M já alinhados (14/12/2026). Usar para estilo/prompts com cautela; não usar como fonte de elenco atual |
| `02-especificacao-de-cenario.pdf` | Especificação de cenário, 30 páginas: referências R-1 a R-7 (vídeo da Ciclovia Faria Lima é a R-6), S-01 oficial, anatomia do canteiro, prompts S-01 a S-16 | Quase atual; tem 1 menção residual à Marina. Medidas são referência ajustável (a faixa de 4,0 m da especificação foi superada pelos 3,2 m do protótipo) |
| `03-plano-versao-3d.pdf` | Plano da versão 3D em engine, 11 páginas: Godot 4, pipeline turnarounds → 3D, vertical slice de 1.000 m, multiplayer em fases, estimativas | Guardado para a fase seguinte. Tem 11 menções à Marina, inclusive o passo “gerar a Marina em 3D” — obsoleto |
| `04-documento-do-prototipo.pdf` | Documento do protótipo, 8 páginas: hipótese de diversão, escopo mínimo | Histórico/fundação; recomenda circuito curto, mas Rubens não decidiu o formato final |
| `05-plano-revisao-desafios-e-escala.pdf` | Plano de revisão de desafios e escala, 8 páginas: famílias estilo California Games, faixa de 3,2 m, colisão no núcleo, 3 fases | Aplicado e aprovado no gameplay; a premissa de faixa de 4,0 m foi corrigida pela medição |
| `06-medicao-fase1-escala-e-colisao.md` | Medição que corrigiu o plano: faixa real de 10,0 m no código, impacto fantasma de 0,45–1,37 m | Registro técnico da Fase 1 |

Na pasta `artes-referencia/`:

- `capa-limpa-v04-tela-inicial.webp` — foto atual da tela inicial (Manu e Rubens na frente, Michele e Serafim de patins, Julia e Mário atrás; 6 no total, sem Marina, sem texto/logo).
- `S-01-reta-do-totem-oficial.jpg` — **S-01 oficial**, referência-mãe do cenário: anexar nas próximas artes de cenário.
- `S-01-modulo-gradis.jpg` e `S-01-modulo-ilha-poste.jpg` — módulos aprovados de borda/gradis e ilha com poste.

**Artes antigas que não são referência de elenco atual:** arte-chave antiga dos 6 e capa oficial gerada por Rubens mostram elenco anterior (Marina, Beatriz coral, sétima corredora duplicada; logos de console/selo só para uso interno até licenciamento). São histórico.

**Fila de artes (Gemini) registrada, ainda não executada:** ciclista em sentido contrário de frente primeiro, depois pedestre atravessando, lata de energético, ciclista comum e e-bike de costas. Carro e ônibus laterais saíram da prioridade porque já ganharam versão melhorada no jogo. Atenção: a fila antiga mandava anexar a Marina de costas como referência de estilo/escala — **não usar assim**; a proposta registrada é trocar a referência adulta pelo Rubens de costas (a Manu, criança, não serve de escala para obstáculos adultos), aguardando decisão de Rubens. Para sprites novos, o padrão registrado é fundo magenta puro `#FF00FF` ou transparente, sujeito inteiro com margem, sem texto/logo/marca. Palmeira, totem e obstáculos realistas adicionais e poses dedicadas de inclinação/drift/salto também são fila futura.

## 9. Pendências e decisões abertas

1. **Publicar o multiplayer:** decidir hospedar fora (recomendado; pacote pronto neste handover) ou trocar o lobby para pareamento manual sem serviço externo. Depois, testar com dois celulares reais em redes diferentes (Wi-Fi x 4G/5G).
2. **Equipes** (duplas/3x3) por cima do lobby — próximo passo do multiplayer após validar a conexão real.
3. **Confirmações no aparelho de Rubens ainda pendentes:** grama parou de piscar; elenco de 20 sem Marina com capa v04; patins; sorteio de grid; botão Detalhes; desafios de chão melhorados; tela final de frente; equilíbrio do turbo. Entrega verificada por simulação/captura não é aprovação dele.
4. **Atualizar especificações e fila de artes** removendo a Marina e incluindo Manu/15 novos/patins, com nova referência adulta de estilo/escala (proposta: Rubens de costas). Aguardando decisão de Rubens.
5. **Formato da corrida:** ponto a ponto (atual) vs. circuito fechado com voltas — em aberto.
6. **Patinete elétrico vs. impulso:** as artes assumem elétrico; Rubens não confirmou. A agachadinha atual convive com essa premissa.
7. **Rota 3D/PC/console:** engine final não escolhida (plano recomenda Godot 4); multiplayer final local/online não decidido; nova personagem-teste 3D a definir sem a Marina.
8. **Artes:** arte da chegada com arco aguardando aprovação; capa com título/logo é peça separada da foto limpa da tela inicial.
9. Papel de Rubens na construção, experiência com programação/arte/engines, tempo semanal, orçamento e prazo não foram informados — alinhar antes de estimar cronograma.

## 10. Histórico resumido das decisões

- **12/12/2026:** Rubens estrutura jogo de corrida de patinete multiplayer para PC/console em ciclofaixa de canteiro central. Primeira versão do protótipo considerada fraca; refação em perspectiva tipo Mario Kart aprovada (“A perspectiva melhorou”). Personagens adultos de roupa social, alguns com colete azul de trader, estilo realista. Elenco inicial de 6 com turnarounds gerados por Rubens no Gemini (Marina, Ricardo, André, Beatriz coral, Rubens, Camila). Rubens de camiseta confirmado como exceção deliberada. Arte-chave dos 6 aprovada.
- **13/12/2026:** vídeo da Ciclovia Faria Lima vira referência R-6; reta do totem aprovada como **S-01 oficial**. Rubens pede cenário mais realista e piso clean. Título **Faria Riders Condado** adotado. Plano 3D entregue e guardado (“Pode manter o 2d por enquanto”). Camadas fotográficas de árvores sobre a pista rejeitadas; fundo clean restaurado. Feedback de escala/colisão estilo California Games gera plano de revisão; medição mostra faixa real de 10,0 m e impacto fantasma de até 1,37 m. **Fase 1** (faixa 3,2 m, colisão justa), **Fase 2** (pulo e obstáculos puláveis) e **Fase 3** (timing generoso) aplicadas; pulo aprovado (“Esta ok.”). Turbo vira finito, sem tremida, com latas de energético; empurrão com o pé rejeitado, fica só a agachadinha uma vez. Sprites realistas dos 6 integrados. Lentidão corrigida (resolução adaptativa; “Melhorou”). Desafios de chão e tela final melhorados. Tela inicial reformulada e aprovada (“Ficou melhor”); laranja só no título, com conferência do link publicado.
- **14/12/2026:** André vira **Carlos M**; Ricardo, 47 vira **Mário, 40**. Kits de prompts e as três especificações alinhados aos nomes novos. Grama piscando diagnosticada e corrigida (confirmação no aparelho pendente). Laranja confirmado certo no link por Rubens.
- **15/12/2026:** **Manu, 8** entra substituindo a Beatriz original; botão **Detalhes** em cada card. Rubens envia **15 novos personagens** com nome/idade; elenco vai a 21, **patins vira modalidade de disputa igual**, **sorteio de grid de 6** a cada corrida, Manu como personagem principal. Card da Manu corrigido para o mesmo tamanho dos outros.
- **16/12/2026:** selo escrito “Principal” removido do card da Manu. Capa v02/v03 geradas e rejeitadas por conterem a Marina; **Marina removida do projeto** e **Manu + Rubens colocados à frente** (capa v04 na tela inicial, Manu primeira e Rubens segundo na seleção). Elenco fecha em **20**. Link público e arquivo do PC atualizados a pedido de Rubens e conferidos como visitante.
- **17/12/2026:** **MVP multiplayer com lobby** entregue (sala por código/link, até 6 humanos + IA, largada sincronizada, revanche). Publicação no link do Muse recusada por usar PeerJS; link/PC seguem sem lobby. Pacote de hospedagem externa preparado; explicado a Rubens que GitHub Pages roda o jogo, mas a conexão entre celulares reais pode ser bloqueada em algumas redes. Decisão de publicar pendente.

---

*Fim do handover. Em caso de dúvida entre este documento e um PDF antigo de especificação, vale este documento para elenco, regras e estado atual; os PDFs valem como referência de estilo, cenário e plano, com as ressalvas da seção 8.*
