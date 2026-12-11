# Plataforma de adoção: Painel — DESIGN.md

Design system do painel. É a fonte única de identidade visual e de padrões de interface: o `/frontend-design` e o `/impeccable` leem este arquivo antes de gerar UI. Regras globais em `~/.claude/CLAUDE.md` valem; aqui só o que é deste repo.

Status do design system: provisório, pendente de revisão (2026-12-08).

Mudança em token ou componente atualiza este arquivo no mesmo PR. Telas e protótipos em [design/telas.md](design/telas.md).

## 1. Brand

- Produto: **Plataforma de Adoção**, painel em que a equipe de cada ONG cadastra animais, atende interessados e cuida das doações.
- Público: equipe e voluntários de ONG, com pouco tempo e familiaridade variada com sistemas. Uso frequente no celular (no abrigo) e no computador (coordenação e financeiro).
- Personalidade: calma, direta, acolhedora, confiável.
- Conceito visual: base neutra e quieta para a cor e o nome da ONG serem o destaque.
- Referências: Linear (densidade sem ruído), GOV.UK Design System (formulários e mensagens de erro claras), shadcn/ui (componentes sóbrios).
- Anti-referências: painel cheio de gráficos decorativos, visual infantil com patinhas por toda parte, degradês.
- Logo e ícone: [design/brand/](design/brand/), com regras de uso no [README da marca](design/brand/README.md).

## 2. Princípios de design

1. Texto antes de ícone: toda ação tem rótulo escrito.
2. Uma ONG por vez, sempre visível: o nome e a cor da ONG ficam no topo de toda tela dela (do menu lateral no computador, da barra superior no tablet e no celular).
3. Consequência antes da ação: o que sai do catálogo, avisa por e-mail ou apaga dado é dito antes de confirmar.
4. Nunca esconder erro: diz o que houve e o que fazer.
5. Funciona no celular com uma mão.

## 3. Tokens

Valores em [design/brand/tokens.css](design/brand/tokens.css), usados pelos protótipos. Na implementação viram o tema do Tailwind em `app/globals.css`, mapeados para as variáveis do shadcn/ui. Componente nunca usa valor literal, só token.

### 3.1 Cor

Tema claro por padrão e modo escuro automático pela preferência do sistema (`prefers-color-scheme: dark`), alinhado aos tokens aprovados no Figma (`ong-docs/docs/design-system.md`, ADR-0001 e ADR-0008).

| Token                      | Claro                                   | Escuro                                  | Uso                                                |
| -------------------------- | --------------------------------------- | --------------------------------------- | -------------------------------------------------- |
| `background`               | `#FAFAFA`                               | `#0A0A0A`                               | Fundo da página                                    |
| `surface`                  | `#FFFFFF`                               | `#111111`                               | Cartões, painéis, diálogos                         |
| `neutral-soft`             | `#F4F4F5`                               | `#1A1A1A`                               | Fundo sutil, selo neutro                           |
| `foreground`               | `#0A0A0A`                               | `#FAFAFA`                               | Texto principal                                    |
| `muted`                    | `#52525B`                               | `#A1A1AA`                               | Texto secundário e metadados                       |
| `border`                   | `#E4E4E7`                               | `#27272A`                               | Divisórias e bordas decorativas                    |
| `border-strong`            | `#71717A`                               | `#71717A`                               | Borda de campo e de botão secundário (3:1 ou mais) |
| `accent` (`primary`)       | cor da ONG (padrão `#18181B`)           | cor da ONG (padrão `#FAFAFA`)           | Ação principal e destaque da ONG                   |
| `accent-hover`             | derivado (ADR-0008)                     | derivado (ADR-0008)                     | Hover da ação principal                            |
| `accent-pressed`           | derivado (ADR-0008)                     | derivado (ADR-0008)                     | Pressionado da ação principal                      |
| `accent-foreground`        | `#0A0A0A` ou `#FFFFFF`                  | `#0A0A0A` ou `#FFFFFF`                  | Texto sobre a cor da ONG (>= 4,5:1)                |
| `accent-soft`              | 88% `surface` + 12% base                | 82% `surface` + 18% base                | Fundo suave da marca (item ativo do menu)          |
| `accent-border`            | derivado >= 3:1 sobre `surface`         | derivado >= 3:1 sobre `surface`         | Borda de destaque da marca                         |
| `accent-text`              | derivado >= 4,5:1 sobre `surface`/suave | derivado >= 4,5:1 sobre `surface`/suave | Texto de destaque da marca                         |
| `focus-ring`               | derivado >= 3:1 sobre página/superfície | derivado >= 3:1 sobre página/superfície | Anel de foco, 2 px com afastamento de 2 px         |
| `success` / `success-soft` | `#15803D` / `#F0FDF4`                   | `#4ADE80` / `#052E16`                   | Confirmação                                        |
| `warning` / `warning-soft` | `#A16207` / `#FEFCE8`                   | `#FACC15` / `#422006`                   | Atenção: em análise, devolvido, sai do catálogo    |
| `danger` / `danger-soft`   | `#B91C1C` / `#FEF2F2`                   | `#F87171` / `#450A0A`                   | Erro e ação destrutiva                             |
| `info` / `info-soft`       | `#1D4ED8` / `#EFF6FF`                   | `#60A5FA` / `#172554`                   | Informação do sistema                              |
| `overlay`                  | `rgb(10 10 10 / 0.6)`                   | `rgb(0 0 0 / 0.7)`                      | Fundo de diálogo; na gaveta, 83% deste valor       |
| desabilitado               | fundo `neutral-soft`, texto `muted`     | fundo `neutral-soft`, texto `muted`     | Controle desabilitado, a 60% de opacidade          |

- Dark mode: segue `prefers-color-scheme: dark` (sem chave manual).
- Contraste: texto >= 4,5:1; texto grande, ícones e limites de controle >= 3:1 nos dois temas. Cor nunca é o único sinal de estado.
- Gráficos: N/A. A única barra é a de progresso de campanha, sempre com valor e percentual escritos.

#### Cor da ONG (ADR-0008)

- A cor-base informada pela ONG nunca é alterada; vale no selo com a inicial, nos botões primários e na barra de campanha.
- Todos os papéis derivados (`accent-hover`, `accent-pressed`, `accent-soft`, `accent-border`, `focus-ring`, `accent-text`, `accent-foreground`) são calculados por `lib/contraste.ts` para claro e escuro, e alternam via CSS (`.ong-brand`).
- Antes de ir para `style`, o valor é validado com `^#[0-9a-fA-F]{6}$`; inválido cai no padrão (`#0f766e`).
- `accent-foreground`: escolhe `#0a0a0a` ou `#ffffff` (o de maior contraste sobre a base; se ambos ficarem abaixo de 4,5:1 numa faixa intermediária, cai em `#000000`).
- A tela Marca exibe a prévia ao vivo nos temas claro e escuro.

### 3.2 Tipografia

- Geist Sans em tudo, via `next/font` (servida do próprio domínio). Fallback `ui-sans-serif, system-ui, sans-serif`.
- Mono (`ui-monospace`) só para chave Pix.

| Estilo    | Tamanho / linha | Peso                  | Uso                      |
| --------- | --------------- | --------------------- | ------------------------ |
| `display` | 32 / 40         | 600                   | Reservado; o MVP não usa |
| `h1`      | 24 / 32         | 600                   | Título de página         |
| `h2`      | 18 / 28         | 600                   | Título de cartão         |
| `h3`      | 18 / 28         | 600                   | Título dentro da prévia  |
| `body`    | 14 / 20         | 400                   | Texto e campos           |
| `body-sm` | 14 / 20         | 500 em rótulo e botão | Rótulos e botões         |
| `caption` | 12 / 16         | 400                   | Selos, ajuda e erro      |
| `code`    | 16 / 24         | 400                   | Chave Pix                |

Entreletra: -0,4 px em `h1` e -0,2 px em `h2` e `h3`. Título de diálogo usa o estilo de `h1`. Medida de linha até 70 caracteres. Campos com 14 px, como no Figma; o Safari do iOS amplia a tela ao focar campo menor que 16 px.

### 3.3 Espaçamento e layout

- Escala de 4 px: 4, 8, 12, 16, 24, 32, 48, 64.
- Conteúdo com largura máxima de 1184 px (com o respiro de 64 px no computador); formulário de animal até 880 px; menu lateral de 256 px, na altura toda.
- Breakpoint principal `md` 768 px, mobile-first: abaixo dele as grades viram uma coluna. O menu lateral é fixo a partir de `lg` 1024 px; abaixo disso (tablet e celular) vira uma gaveta aberta pelo botão de três riscos.
- Densidade confortável. Alvo de toque mínimo de 44 x 44 px.

### 3.4 Forma e elevação

- Raio: 12 px em cartões; 8 px em campos e botões; total em selos. Borda de 1 px (2 px em campo com erro). Cartão com 24 px de respiro.
- Sombra só em diálogo, menu suspenso e toast.
- Z-index: menu suspenso 10, topo fixo 20, diálogo 30, toast 40.

### 3.5 Movimento

- Tokens da ADR-0009: 150 ms em hover e foco, 200 ms em abrir diálogo e menu, 300 ms em troca de tela; `cubic-bezier(0.4, 0, 0.2, 1)`.
- Gaveta do menu: desliza da esquerda com esmaecer em 200 ms (`--motion-base`; entra com `--ease-enter`, sai com `--ease-exit`), o fundo escurecido esmaece junto; com `prefers-reduced-motion`, aparece e some sem animação (teste em `e2e/menu.spec.ts`).
- Esqueleto pulsa em 1,2 s. Com `prefers-reduced-motion`, sem animação.

### 3.6 Iconografia e imagem

- Ícones: lucide (`lucide-react`, padrão do shadcn/ui), 16 px, traço 2, na cor do rótulo, sempre ao lado de texto; só os botões de abrir e fechar o menu usam o ícone sozinho (abrir com 20 px, fechar com 16 px; os dois com nome acessível). Menu: Animais `paw-print`, Análise `clipboard-check`, Interessados `heart`, Titulares `shield`, Pessoas `users`, Marca `palette`, Pix `qr-code`, Campanhas `megaphone`, Trocar de ONG `refresh-cw`, Sair `log-out`. Aviso: ícone do tom (`info` → `info`, `success` → `circle-check`, `warning` → `circle-alert`, `danger` → `circle-x`), 20 px, na coluna à esquerda do título, escondido de leitor de tela. `palette`, `qr-code` e `megaphone` usam o traço do Figma (`components/icons.ts`, componentes 39:10563); a seta da linha de ONG é o caractere `›`; o fechar da gaveta tem traço 3 e a marca da caixa de seleção, traço 2. Diálogo de confirmação: Cancelar `x`, confirmar `check` e, destrutivo, `trash-2`; ícone do botão também escondido de leitor de tela.
- Fotos de animal em 4:3 com `object-fit: cover`; a primeira é a capa. Texto alternativo: o que a equipe escreveu; sem ele, "Foto N de <nome>".
- Exemplos e testes usam ilustrações próprias, nunca imagem de terceiros.

## 4. Componentes

Estados obrigatórios: padrão, hover, foco visível, pressionado, desabilitado, carregando, erro e vazio, quando fizer sentido. Base: shadcn/ui em `components/ui/`.

| Componente                                          | Variantes                                                                                                                                                                                                  | Estados próprios                                                                                                                                                            | Código previsto                                         | Teste                |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | -------------------- |
| Botão                                               | primário, secundário (fundo `neutral-soft`), contorno (`outline`, ações de linha), destrutivo (sólido, `bg-danger`), fantasma (sem borda; voltar e rodapé do menu)                                         | carregando troca o rótulo ("Salvando…") com ícone girando (parado com `prefers-reduced-motion`), mantém a cor da variante, ignora cliques e mantém o foco (`aria-disabled`) | `components/ui/button.tsx`                              | componente + a11y    |
| Campo de texto, área de texto                       | com ajuda, com erro                                                                                                                                                                                        | erro ligado por `aria-describedby` e mostrado no lugar da ajuda; área de texto cresce com o conteúdo, sem alça de redimensionar                                             | `components/ui/field.tsx`, `input.tsx`                  | componente + a11y    |
| Campo de senha nova                                 | senha com botão mostrar dentro do campo; lista de requisitos, com a contagem anunciada a leitor de tela; repetição                                                                                         | requisito pendente (círculo, cinza), cumprido (✓, verde), não cumprido após enviar (×, vermelho); erro nos dois campos                                                      | `components/password-fields.tsx`                        | integração + E2E     |
| Diálogo de sessão                                   | Sair e Continuar                                                                                                                                                                                           | aberto (faltam 5 minutos ou menos), renovando, erro ao renovar; Esc continua; no fim do prazo vai à entrada                                                                 | `components/session-warning.tsx`                        | integração + E2E     |
| Seleção (select, checkbox, seletor de cor, arquivo) | select nativo com o `▾` do Figma (`components/ui/input.tsx`); checkbox desenhado de 20 px com rótulo clicável de 44 px de altura                                                                           | marcado, foco, desabilitado, erro                                                                                                                                           | `components/ui/` (`checkbox.tsx`)                       | componente + a11y    |
| Cartão e linha de lista                             | cartão, linha                                                                                                                                                                                              |                                                                                                                                                                             | `components/ui/card.tsx`                                | visual               |
| Lista paginada                                      | com "Carregar mais" ou paginação (`Anterior`/`Próxima` e resumo)                                                                                                                                           | vazio, filtro sem resultado, carregando, erro, primeira/última página                                                                                                       | `components/data-list.tsx`, `components/pagination.tsx` | integração           |
| Navegação                                           | menu lateral; gaveta abaixo de 1024 px                                                                                                                                                                     | item ativo (peso, fundo `accent-soft`, `aria-current`); rodapé com nome, perfil, "Trocar de ONG" (só com mais de uma) e "Sair"; pular menu                                  | `components/app-shell.tsx`                              | integração + E2E     |
| Filtros                                             | seleção (`Field` + `Select`)                                                                                                                                                                               | ativo                                                                                                                                                                       | nas telas (`Field` + `Select`)                          | integração           |
| Diálogo de confirmação                              | neutro, destrutivo, com campo; "Cancelar" à esquerda e a ação à direita, com ícone                                                                                                                         | carregando (não fecha), erro, confirmar desabilitado enquanto falta preencher (`confirmDisabled`)                                                                           | `components/ui/alert-dialog.tsx`                        | componente + a11y    |
| Aviso (inline) e toast                              | informação (`info`), sucesso, atenção, erro; ícone preenchido (círculo cheio com o sinal em negativo, como no Figma "Aviso"); título e texto na cor `foreground`, o tom fica no fundo, na borda e no ícone |                                                                                                                                                                             | `components/ui/alert.tsx`; toast com `sonner`           | componente           |
| Selo                                                | neutro, sucesso, atenção, erro, informação (`info`); sempre com ponto e contorno na cor do tom                                                                                                             |                                                                                                                                                                             | `components/ui/badge.tsx`                               | visual               |
| Esqueleto                                           | linha, bloco                                                                                                                                                                                               |                                                                                                                                                                             | `components/ui/skeleton.tsx`                            | visual               |
| Selo da ONG                                         | logo ou inicial                                                                                                                                                                                            | sem logo                                                                                                                                                                    | `components/ong-mark.tsx`                               | unitário (contraste) |
| Envio de fotos                                      | até 10, uma por linha com miniatura de 96 px, texto alternativo, capa e remover; em telas de até 360 px os campos ficam sob a imagem                                                                       | vazio (quadro tracejado), enviando, erro por arquivo, capa (borda de 2 px e selo), limite atingido                                                                          | `components/photo-grid.tsx`                             | integração + E2E     |
| Barra de campanha                                   |                                                                                                                                                                                                            | 0% a 100% (a barra não passa de 100%)                                                                                                                                       | `components/campaign-progress.tsx`                      | unitário             |

Selos de domínio: publicação (Rascunho neutro; Em análise atenção na lista de animais e informação nas telas de análise; Publicado sucesso); situação do pedido (Novo info, Em conversa atenção, Aprovado sucesso, Recusado erro); status do animal publicado (Disponível sucesso, Em tratamento atenção, Adotado info).

## 5. Padrões de interface

- Formulários: rótulo sempre visível; validação ao enviar; erro ao lado do campo; foco no primeiro erro. Erros 422 da API aparecem no campo correspondente de `errors`.
- Diálogo de confirmação: "Cancelar" à esquerda, ação confirmada à direita (Figma "Excluir este animal?" e "Convidar"). Ação de convite ("Enviar convite") e de apagar ("Apagar") usam o mesmo diálogo.
- Feedback: toast no topo para sucesso de ação rápida; quando o Figma desenha o aviso (convite, Pix, marca, titular, publicação), ele aparece no topo da página, abaixo do título, no sucesso e no erro; aviso inline para erro e para consequência permanente; diálogo para apagar, remover, trocar Pix, e aprovar adoção. Devolver um animal tem o motivo na própria tela de análise.
- Carregamento: esqueleto em lista e tela (`Loading`, cinco linhas); rótulo do botão em ação. Nada aparece antes de 300 ms.
- Vazio: explica a área e oferece a próxima ação, quando o perfil pode fazê-la.
- Erro: o que houve, o que fazer e "Tentar de novo" (`ErrorState`: aviso de erro e botão primário na largura toda). Sessão expirada (401, 419 repetido) leva a `/entrar` e volta depois; 5 minutos antes, o diálogo de sessão avisa.
- Navegação: um nível de menu. Cada perfil vê só o que pode usar; acesso direto pela URL mostra a mensagem de 403.
- Listas: mais recentes primeiro, exceto a fila de interessados (quem chegou antes aparece antes), 24 por vez com cursor (`Anterior` e `Próxima` com pilha de cursores e resumo; com total da API em animais e pedidos; enquanto a página nova carrega ou falha, sem resumo e sem `Próxima`). Busca e ordenação só quando a API oferecer.
- Responsividade: linhas quebram em blocos; nada de rolagem horizontal.

## 6. Acessibilidade

- Meta: WCAG 2.2 AA (a LBI exige acessibilidade em sites).
- Navegação completa por teclado, ordem de foco lógica, foco sempre visível; diálogo prende e devolve o foco.
- Landmarks e títulos em ordem; HTML nativo antes de `aria-*`.
- Botão repetido em lista tem nome acessível com o item ("Remover Rafa Exemplo").
- Texto redimensionável até 200% sem perda; reflow em 320 px.
- Verificação: axe no CI em componentes e telas, mais passada manual de teclado e leitor de tela antes de release (ver [docs/TESTING.md](docs/TESTING.md)). Checklist e revisão em [docs/acessibilidade.md](docs/acessibilidade.md).

## 7. Conteúdo e microcopy

- Idioma: pt-BR, tratamento por "você", informal e respeitoso.
- Mensagens curtas, na voz ativa, sem culpar a pessoa e sem código de erro na tela.
- Formatos: data `dd/mm/aaaa`, hora `HH:mm` no fuso do navegador (a API envia UTC); dinheiro `R$ 1.250,00` (a API usa centavos); telefone `(DD) NNNNN-NNNN`.
- Botões e títulos com maiúscula só no início.
- Vocabulário fixo: Coordenação, Cuidado e saúde, Financeiro; Rascunho, Em análise, Publicado; Disponível, Em tratamento, Adotado; Novo, Em conversa, Aprovado, Recusado (situação do pedido de adoção).
- Internacionalização: só pt-BR no MVP.

## 8. Regras (anti "AI slop")

- Sem degradê, emoji decorativo ou glassmorphism.
- Sem cartão decorativo dentro de cartão, sem sombra em tudo, sem ícone para preencher espaço.
- Uma ação primária por bloco de tarefa; as demais secundárias.
- Espaçamento só da escala.
- Sem painel de indicadores no MVP: a primeira tela é a lista de trabalho.

## Fluxo de protótipo e revisão

1. Definir a tela a partir de uma história do [docs/PRD.md](docs/PRD.md).
2. Prototipar em HTML estático em `design/prototypes/`, só com tokens e componentes deste arquivo, cobrindo os estados e as larguras de 1280 e 390 px.
3. Registrar em [design/telas.md](design/telas.md) e capturar com `design/capturar.cjs`.
4. Lucas revisa. Pelo plano do MVP, a revisão acontece no fim e não bloqueia a implementação; ajustes viram issues.
5. A implementação é comparada com o protótipo.

## Histórico

- 2026-12-11: paridade com o Figma nas telas Titulares (T08), Pessoas (T09) e Marca (T10) (#33): diálogo com "Cancelar" à esquerda e ícone de aviso preenchido, botão destrutivo sólido, convite em diálogo próprio, "Trocar logo" com envio imediato.
- 2026-12-11: revisão do PR #34: diálogo de confirmação aceita formulário (Enter envia), foco inicial e reset ao fechar; o convite mostra o 422 do e-mail só no campo; Marca mostra miniatura do logo atual no card Logo (fora do Figma 41:28489, que não desenha o logo atual); Salvar espera o envio ou a exclusão do logo.
- 2026-12-08: primeira proposta de identidade, tokens, componentes e protótipos.
- 2026-12-10: modo escuro por preferência do sistema, tokens alinhados ao Figma aprovado e derivação da cor da ONG nos dois temas (ADR-0001, ADR-0008, ADR-0009).
- 2026-12-10: menu do Figma aprovado: ícones, rodapé com a pessoa e "Trocar de ONG", gaveta no tablet e no celular, itens por perfil com Titulares; saiu a faixa colorida do topo (#22).
- 2026-12-10: campo de senha nova com requisitos e botão mostrar, e diálogo de sessão (P-T02, P-T13 a P-T15 do Figma aprovado, #23).
- 2026-12-11: paridade de desenho com o Figma aprovado em T01, T02, T04, T05, T07, T12, T13 e T14: cartão centrado com marca e título nas telas sem sessão, tabela com `total` e `Pagination` (`Anterior`/`Próxima`), selo `info` e variante `dot`, fila com seletor e tela própria de pedido, e cartão de campanha com edição do arrecadado no formulário (#31).
- 2026-12-11: conferência de todas as telas contra o Figma aprovado em claro, escuro, 390 e 320 px (#35): tipografia de 14 px, raio de 8 px em controles, botão `outline`, selo sempre com ponto, link de voltar como botão fantasma e diálogo de 480 px.
- 2026-12-11: conferência dos quadros de estado do Figma (página 2:80) (#35): textos de erro, vazio e confirmação, avisos no topo da página, botão carregando com ícone e ícones com o traço do Figma.
