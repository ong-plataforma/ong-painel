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
2. Uma ONG por vez, sempre visível: o nome e a cor da ONG ficam no topo de toda tela dela.
3. Consequência antes da ação: o que sai do catálogo, avisa por e-mail ou apaga dado é dito antes de confirmar.
4. Nunca esconder erro: diz o que houve e o que fazer.
5. Funciona no celular com uma mão.

## 3. Tokens

Valores em [design/brand/tokens.css](design/brand/tokens.css), usados pelos protótipos. Na implementação viram o tema do Tailwind em `app/globals.css`, mapeados para as variáveis do shadcn/ui. Componente nunca usa valor literal, só token.

### 3.1 Cor

| Token                      | Valor                         | Uso                                                |
| -------------------------- | ----------------------------- | -------------------------------------------------- |
| `background`               | `#FAFAF9`                     | Fundo da página                                    |
| `surface`                  | `#FFFFFF`                     | Cartões, painéis, diálogos                         |
| `foreground`               | `#1C1917`                     | Texto principal                                    |
| `muted`                    | `#57534E`                     | Texto secundário e metadados                       |
| `border`                   | `#E7E5E4`                     | Divisórias e bordas decorativas                    |
| `border-strong`            | `#78716C`                     | Borda de campo e de botão secundário (3:1 ou mais) |
| `primary`                  | `#1C1917`                     | Ação principal                                     |
| `primary-hover`            | `#44403C`                     | Hover e pressionado                                |
| `primary-foreground`       | `#FFFFFF`                     | Texto sobre o primário                             |
| `accent`                   | cor da ONG, padrão `#0F766E`  | Destaque da ONG, só como preenchimento             |
| `accent-foreground`        | `#000000` ou `#FFFFFF`        | Texto sobre a cor da ONG, o de maior contraste     |
| `success` / `success-soft` | `#15803D` / `#F0FDF4`         | Confirmação                                        |
| `warning` / `warning-soft` | `#92400E` / `#FFFBEB`         | Atenção: em análise, devolvido, sai do catálogo    |
| `danger` / `danger-soft`   | `#B91C1C` / `#FEF2F2`         | Erro e ação destrutiva                             |
| `neutral-soft`             | `#F5F5F4`                     | Item ativo, selo neutro                            |
| `focus-ring`               | `#1C1917`                     | Anel de foco, 2 px com afastamento de 2 px         |
| desabilitado               | fundo `border`, texto `muted` | Controle desabilitado                              |

- Dark mode: não no MVP.
- Contraste: texto >= 4,5:1; texto grande, ícones e limites de controle >= 3:1. Cor nunca é o único sinal de estado.
- Gráficos: N/A. A única barra é a de progresso de campanha, sempre com valor e percentual escritos.

#### Cor da ONG

- Entra como preenchimento: faixa do topo, selo com a inicial (quando não há logo), marcador do item de menu ativo e barra de campanha.
- Nunca é cor de texto, link, borda de campo ou foco.
- Antes de ir para `style`, o valor é validado com `^#[0-9a-fA-F]{6}$`; inválido cai no padrão.
- `accent-foreground`: calcular a luminância relativa `L` (WCAG) da cor; se `(L + 0,05) / 0,05 >= 1,05 / (L + 0,05)`, usar `#000000`, senão `#FFFFFF`. O resultado sempre passa de 4,5:1.

### 3.2 Tipografia

- Geist Sans em tudo, via `next/font` (servida do próprio domínio). Fallback `ui-sans-serif, system-ui, sans-serif`.
- Mono (`ui-monospace`) só para chave Pix.

| Estilo    | Tamanho / linha | Peso                        | Uso                       |
| --------- | --------------- | --------------------------- | ------------------------- |
| `display` | 32 / 40         | 600                         | Reservado; o MVP não usa  |
| `h1`      | 24 / 32         | 600                         | Título de página          |
| `h2`      | 20 / 28         | 600                         | Seção e título de diálogo |
| `h3`      | 16 / 24         | 600                         | Título de cartão          |
| `body`    | 16 / 24         | 400                         | Texto e campos            |
| `body-sm` | 14 / 20         | 400 (600 em rótulo e botão) | Apoio, rótulos            |
| `caption` | 12 / 16         | 500                         | Selos                     |
| `code`    | 16 / 24         | 400                         | Chave Pix                 |

Medida de linha até 70 caracteres. Campos com 16 px, para o iOS não ampliar a tela.

### 3.3 Espaçamento e layout

- Escala de 4 px: 4, 8, 12, 16, 24, 32, 48, 64.
- Conteúdo com largura máxima de 1040 px; menu lateral de 224 px.
- Breakpoint principal `md` 768 px, mobile-first. Abaixo dele o menu lateral vira o menu recolhível "Menu" e as grades viram uma coluna.
- Densidade confortável. Alvo de toque mínimo de 44 x 44 px.

### 3.4 Forma e elevação

- Raio: 12 px em cartões, campos e botões; total em selos e filtros. Borda de 1 px (2 px em campo com erro).
- Sombra só em diálogo, menu suspenso e toast.
- Z-index: menu suspenso 10, topo fixo 20, diálogo 30, toast 40.

### 3.5 Movimento

- 120 ms em hover e foco, 200 ms em abrir diálogo e menu; `ease-out`.
- Esqueleto pulsa em 1,2 s. Com `prefers-reduced-motion`, sem animação.

### 3.6 Iconografia e imagem

- Ícones: lucide (padrão do shadcn/ui), 20 px, traço 2, sempre ao lado de texto ou com nome acessível. Os protótipos não usam ícones.
- Fotos de animal em 1:1 com `object-fit: cover`; a primeira é a capa. Texto alternativo: "Foto N de <nome>".
- Exemplos e testes usam ilustrações próprias, nunca imagem de terceiros.

## 4. Componentes

Estados obrigatórios: padrão, hover, foco visível, pressionado, desabilitado, carregando, erro e vazio, quando fizer sentido. Base: shadcn/ui em `components/ui/`.

| Componente                                          | Variantes                                   | Estados próprios                                                                          | Código previsto                                 | Teste                |
| --------------------------------------------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------- | -------------------- |
| Botão                                               | primário, secundário, destrutivo (contorno) | carregando troca o rótulo ("Salvando…"), ignora cliques e mantém o foco (`aria-disabled`) | `components/ui/button.tsx`                      | componente + a11y    |
| Campo de texto, área de texto                       | com ajuda, com erro                         | erro ligado por `aria-describedby`                                                        | `components/ui/field.tsx`, `input.tsx`          | componente + a11y    |
| Seleção (select, checkbox, seletor de cor, arquivo) | nativa onde bastar                          | desabilitado, erro                                                                        | `components/ui/`                                | componente + a11y    |
| Cartão e linha de lista                             | cartão, linha                               |                                                                                           | `components/ui/card.tsx`                        | visual               |
| Lista paginada                                      | com "Carregar mais"                         | vazio, filtro sem resultado, carregando, erro                                             | `components/data-list.tsx`                      | integração           |
| Navegação                                           | lateral e "Menu" no celular                 | item ativo (negrito, fundo, marcador); pular menu                                         | `components/app-shell.tsx`                      | E2E                  |
| Filtros                                             | seleção ou pílulas                          | ativo                                                                                     | nas telas (`Field` + `Select`; pílulas na fila) | integração           |
| Diálogo de confirmação                              | neutro, destrutivo, com campo               | carregando, erro                                                                          | `components/ui/alert-dialog.tsx`                | componente + a11y    |
| Aviso (inline) e toast                              | informação, sucesso, atenção, erro          |                                                                                           | `components/ui/alert.tsx`; toast com `sonner`   | componente           |
| Selo                                                | neutro, sucesso, atenção, erro              |                                                                                           | `components/ui/badge.tsx`                       | visual               |
| Esqueleto                                           | linha, bloco                                |                                                                                           | `components/ui/skeleton.tsx`                    | visual               |
| Selo da ONG                                         | logo ou inicial                             | sem logo                                                                                  | `components/ong-mark.tsx`                       | unitário (contraste) |
| Envio de fotos                                      | grade de até 6                              | enviando, erro por arquivo, limite atingido                                               | `components/photo-grid.tsx`                     | integração           |
| Barra de campanha                                   |                                             | 0% a 100% (a barra não passa de 100%)                                                     | `components/campaign-progress.tsx`              | unitário             |

Selos de domínio: publicação (Rascunho neutro, Em análise atenção, Publicado sucesso); situação do pedido (Novo atenção, Em conversa neutro, Aprovado sucesso, Recusado erro); status do animal (neutro).

## 5. Padrões de interface

- Formulários: rótulo sempre visível; validação ao enviar; erro ao lado do campo; foco no primeiro erro. Erros 422 da API aparecem no campo correspondente de `errors`.
- Feedback: toast no topo para sucesso de ação rápida; aviso inline para erro e para consequência permanente; diálogo para apagar, remover, trocar Pix, aprovar adoção e devolver.
- Carregamento: esqueleto em lista e tela; rótulo do botão em ação. Nada aparece antes de 300 ms.
- Vazio: explica a área e oferece a próxima ação, quando o perfil pode fazê-la.
- Erro: o que houve, o que fazer e "Tentar de novo". Sessão expirada (401, 419 repetido) leva a `/entrar` e volta depois.
- Navegação: um nível de menu. Cada perfil vê só o que pode usar; acesso direto pela URL mostra a mensagem de 403.
- Listas: mais recentes primeiro, exceto a fila de interessados (quem chegou antes aparece antes), 24 por vez com "Carregar mais" (cursor). Busca e ordenação só quando a API oferecer.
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

- 2026-12-08: primeira proposta de identidade, tokens, componentes e protótipos.
