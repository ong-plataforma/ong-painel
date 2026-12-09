# Identidade — Plataforma de adoção: Painel

Status: provisório, pendente de revisão (2026-12-08).

Proposta neutra, igual à do catálogo, para a cor da ONG ficar em destaque. Nome do produto: **Plataforma de Adoção**.

## Logo

- [icone.svg](icone.svg): pata branca em quadrado `#1C1917` de raio 12. Favicon e espaços estreitos.
- [logo.svg](logo.svg): ícone e nome. Telas sem ONG escolhida (entrar, convite, escolher ONG).
- Área livre: um quarto da altura do ícone em volta. Tamanho mínimo: 24 px (ícone) e 160 px de largura (logo).
- Fundos permitidos: `#FFFFFF` e `#FAFAF9`. Não recolorir com a cor da ONG.
- O texto do `logo.svg` usa Geist se a fonte estiver disponível; na implementação o nome é texto HTML ao lado do ícone.

## Paleta

Valores em [tokens.css](tokens.css).

| Token                | Valor     | Contraste sobre `#FFFFFF` | Uso                               |
| -------------------- | --------- | ------------------------- | --------------------------------- |
| background           | `#FAFAF9` |                           | Fundo da página                   |
| surface              | `#FFFFFF` |                           | Cartões e painéis                 |
| foreground / primary | `#1C1917` | 17,5:1                    | Texto, ação principal, foco       |
| muted                | `#57534E` | 7,6:1                     | Texto secundário                  |
| border               | `#E7E5E4` | 1,3:1                     | Divisórias decorativas            |
| border-strong        | `#78716C` | 4,8:1                     | Borda de campo e botão secundário |
| accent (padrão)      | `#0F766E` | 5,5:1                     | Cor da ONG                        |
| success              | `#15803D` | 5,0:1                     | Confirmação                       |
| warning              | `#92400E` | 7,1:1                     | Atenção                           |
| danger               | `#B91C1C` | 6,5:1                     | Erro e ação destrutiva            |

## Cor da ONG

- Só entra como **preenchimento**: selo com a inicial da ONG, faixa do cabeçalho, marcador do item de menu ativo e barra de campanha.
- Nunca como cor de texto, link, borda de campo ou anel de foco: uma cor clara sumiria no fundo branco.
- Texto sobre ela é `#000000` ou `#FFFFFF`, o de maior contraste (luminância relativa da WCAG). Para qualquer cor, o escolhido passa de 4,5:1.
- Onde ela marca estado, há um segundo sinal (negrito, fundo, texto do percentual).

## Tipografia

- **Geist Sans** em tudo (licença SIL OFL). Protótipos carregam do Google Fonts; o app usa `next/font`, que serve a fonte do próprio domínio.
- Fallback: `ui-sans-serif, system-ui, sans-serif`. Valores técnicos (chave Pix) em `ui-monospace`.
- Escala em [../../DESIGN.md](../../DESIGN.md), seção 3.2.
