# design/ — protótipos e revisão

Artefatos de design de Plataforma de adoção: Painel. O sistema de design (tokens, componentes, regras) está em [../DESIGN.md](../DESIGN.md).

## Estrutura

| Caminho              | Conteúdo                                                                                                    |
| -------------------- | ----------------------------------------------------------------------------------------------------------- |
| [telas.md](telas.md) | Inventário de telas e status                                                                                |
| `prototypes/`        | Um HTML estático por tela, com os estados empilhados na mesma página; `painel.css` é o estilo compartilhado |
| `screenshots/`       | Capturas de cada protótipo em 1280 px e 390 px                                                              |
| `brand/`             | Logo, paleta ([tokens.css](brand/tokens.css)) e tipografia                                                  |
| `capturar.cjs`       | Recaptura as telas e roda o axe nos protótipos                                                              |

## Como ver e recapturar

Abrir o arquivo `.html` no navegador (a fonte Geist vem do Google Fonts). Para recapturar, com as dependências fora do repo:

```bash
mkdir -p /tmp/cap && echo '{"private":true}' > /tmp/cap/package.json
yarn --cwd /tmp/cap add playwright @axe-core/playwright
NODE_PATH=/tmp/cap/node_modules node design/capturar.cjs
```

O script falha se houver violação de WCAG A ou AA no axe, rolagem horizontal ou fonte não carregada. Usa o Chrome instalado.

## Regra

Todo status é `provisório, pendente de revisão (data)` até o Lucas revisar. Pelo plano do MVP (`ong-api/docs/plano-mvp.md`), isso não bloqueia a implementação deste produto. Mudança visual relevante atualiza o protótipo, a captura e o `DESIGN.md` no mesmo PR.

## Aprovação (vale após o MVP)

IDV primeiro: a linha B00 de `telas.md` precisa estar `aprovada` antes de prototipar a primeira tela. Tela sem status `aprovada` não é implementada, nem mudança visual relevante em tela existente. Fluxo: `rascunho` -> `em revisão` -> `aprovada` -> `implementada`; só o Lucas aprova.

A exceção do plano do MVP (`ong-api/docs/plano-mvp.md`) dispensa essa espera apenas até a revisão final.
