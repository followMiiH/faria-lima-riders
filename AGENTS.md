# Faria Lima Riders — fluxo de desenvolvimento

Convenções do projeto para quem for contribuir, com qualquer ferramenta.

## Estrutura

- `v1/jogo/` — V1 jogável do Rubão (Rubens), com lobby multiplayer. **V1 congelada** (regra da Michele, 2026-12-17): o código dessa versão não é alterado. A única exceção é configuração do Render.
- `doc/v1/` — handover e documentação da V1. As regras e decisões do Rubens registradas no handover valem para o projeto e não devem ser revertidas sem ele pedir.
- V2, V3 e seguintes nascem em pastas próprias (`v2/`, `doc/v2/` etc.), separadas das versões anteriores, cada uma com seu serviço no Render (`faria-lima-riders-v2` etc.).

## Branches e publicação

- Todo commit de desenvolvimento vai para a branch `develop`. Nada é commitado direto na `main`, exceto o bootstrap inicial do repositório.
- Ao concluir uma issue/feature, com testes passando, abre-se um Pull Request de `develop` para `main` e faz-se o merge.
- O Render publica sempre a partir da branch `main`. A `develop` nunca vai ao ar sozinha.
- Depois do merge/publicação, conferir o site publicado no fluxo da issue antes de considerá-la concluída e de começar a próxima.

## Teste de performance

- Roteiro em `doc/v2/roteiro-teste-performance.md`; cenário permanente atual: sala com 20 jogadores simultâneos (`npm run teste:performance` em `v2/`, fora da suíte regressiva `npm test`).
- O teste de performance não faz parte da suíte regressiva e só é executado quando solicitado pela responsável pelo projeto, nunca automaticamente em rotinas ou issues seguintes.

## Contribuições e merge para a main

- A branch `main` é protegida: só entra código via Pull Request, com aprovação da mantenedora (`@followMiiH`, revisora obrigatória via `.github/CODEOWNERS`) e conversas resolvidas. Force push e exclusão da `main` são bloqueados.
- Quem contribui propõe as mudanças em Pull Request para a `develop` (ou para a `main`, quando for o caso); o merge do Pull Request da `develop` para a `main` é feito somente pela mantenedora.

## Testes regressivos

- Roteiro em `doc/testes-regressivos.md`: a cada nova implementação, rode a suíte regressiva completa da versão alterada (`npm test` na pasta da versão), confira a sintaxe do JS embutido e o servidor local, e depois do merge confira visualmente o site publicado no fluxo alterado.
- Bug novo vira cenário automatizado junto da correção. Implementação só é concluída com a regressão verde.
