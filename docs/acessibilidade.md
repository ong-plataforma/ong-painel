# Acessibilidade do painel

Revisão contra a WCAG 2.2, níveis A e AA, para atender à LBI (Lei 13.146/2015, art. 63). Verificada em 2026-12-08; provisória, pendente de revisão.

Isto não é um laudo de conformidade: não houve passada com leitor de tela real (VoiceOver, NVDA ou TalkBack), nem teste com pessoas com deficiência, nem em aparelho físico.

## Como é verificado

| Verificação                                       | Onde                                       | Roda no CI |
| ------------------------------------------------- | ------------------------------------------ | ---------- |
| axe com as regras A e AA nos temas claro e escuro | `check()` e `expectAccessible()` em `e2e/` | sim        |
| Sem rolagem horizontal em 1280, 390 e 320 px      | `check()`                                  | sim        |
| Alcance por Tab e foco visível                    | `check()`                                  | sim        |
| Sem rolagem com texto a 200% e espaçado           | `check()`                                  | sim        |
| Ativação por teclado, diálogo e foco após a ação  | `e2e/acessibilidade.spec.ts`               | sim        |
| Botão carregando mantém o foco e não reenvia      | `tests/button.test.tsx`                    | sim        |
| Nome acessível, rótulo, ajuda e erro dos campos   | testes de integração em `tests/`           | sim        |
| Contraste de borda de campo e de foco             | cálculo sobre os tokens (abaixo)           | não        |
| Capturas conferidas à vista                       | `test-results/capturas/`                   | artefato   |

Telas com axe e as três larguras: entrar, convite, escolher ONG, animais, formulário de animal, análise, interessados, titular, pessoas, marca, Pix, campanhas, "não encontrado" e "sem permissão". Os estados de carregamento e de falha de rede não passam pelo axe um a um; usam os mesmos dois componentes (`Loading` e `ErrorState`).

## Checklist para tela nova ou alterada

### Teclado

- [ ] Tudo que o mouse faz, o teclado faz; só elementos nativos (`a`, `button`, `input`, `select`, `details`).
- [ ] Ordem do Tab acompanha a leitura; nenhum `tabIndex` positivo.
- [ ] Foco sempre visível (não remover o `outline`).
- [ ] "Ir para o conteúdo" é o primeiro Tab dentro de uma ONG.
- [ ] Diálogo prende o foco, fecha com Esc e devolve o foco.
- [ ] Se o elemento focado some depois da ação, o foco vai para um vizinho ou para o conteúdo (`useAction` e `focusContentIfLost`).
- [ ] Mudar a opção de um `select` não grava nada sozinho quando a consequência é de permissão.
- [ ] Ação em andamento usa `loading` (`aria-disabled`), nunca `disabled`.

### Formulários

- [ ] Todo campo com rótulo visível, via `Field`; ajuda e erro ligados por `aria-describedby`.
- [ ] Erro em texto, no campo, anunciado (`role="alert"`) e dizendo como corrigir.
- [ ] Formulário com vários campos: ao enviar com erro, o foco vai ao primeiro campo inválido.
- [ ] Senha e e-mail com `autocomplete`; colar nunca é bloqueado.
- [ ] Apagar, remover, publicar ou mudar o destino de dinheiro pede confirmação.

### Listas (o painel não tem tabela de dados)

- [ ] Itens em `ul`/`li`, com título quando houver mais de uma lista na tela.
- [ ] Botão repetido tem o item no nome acessível ("Remover Rafa Exemplo").
- [ ] Vazio, carregando e erro têm texto.
- [ ] Se um dia houver tabela: `table` com `th` e `scope`, e leitura possível em 320 px.

### Contraste e leiaute

- [ ] Texto com 4,5:1; borda de campo e foco com 3:1.
- [ ] Estado nunca só por cor (selo com texto, menu ativo com peso e `aria-current`).
- [ ] A cor da ONG e seus papéis derivados nos dois temas vêm de `lib/contraste.ts` (ADR-0008).
- [ ] Sem rolagem horizontal em 320 px; alvo de pelo menos 24 por 24 px (o padrão do projeto é 44 px de altura).
- [ ] Título da aba próprio (`DocumentTitle`) em todos os estados.

## Critérios revisados

"Atende" sem teste citado quer dizer revisão do código, não medição. As medições valem para os estados que os cenários visitam, não para todos os estados de cada tela. Os critérios que não aparecem não se aplicam: o painel não tem áudio, vídeo, animação que pisque, gesto de arrastar ou de vários dedos, movimento do aparelho, atalho de uma tecla só, conteúdo que surge ao passar o mouse, nem mecanismo de ajuda repetido (3.2.6).

| Critério                                    | Situação  | Observação                                                                          |
| ------------------------------------------- | --------- | ----------------------------------------------------------------------------------- |
| 1.1.1 Conteúdo não textual                  | atende    | fotos com número e nome do animal; barra de campanha com texto                      |
| 1.3.1, 1.3.2, 4.1.2 Estrutura, nome e papel | atende    | HTML nativo, `main`, `nav`, títulos                                                 |
| 1.3.4 Orientação                            | atende    | nada trava a orientação                                                             |
| 1.3.5 Finalidade do campo                   | atende    | `autocomplete` em entrada e convite                                                 |
| 1.4.1, 1.4.3 Cor e contraste                | atende    | axe; texto auxiliar 7,3:1 ou mais                                                   |
| 1.4.4 Texto a 200%                          | atende    | sem rolagem horizontal com a fonte da raiz a 200%, nas telas do CI                  |
| 1.4.10 Reflow em 320 px                     | atende    | todas as telas do CI                                                                |
| 1.4.11 Contraste não textual                | atende    | borda de campo 4,6:1; foco 16,7:1                                                   |
| 1.4.12 Espaçamento de texto                 | atende    | sem rolagem horizontal a 320 px, nas telas do CI                                    |
| 2.1.1, 2.1.2 Teclado, sem armadilha         | atende    | alcance por Tab nas telas do CI; ativação e diálogo testados em pessoas e campanhas |
| 2.2.1 Tempo ajustável                       | pendente  | ver abaixo                                                                          |
| 2.4.1 Pular blocos                          | atende    | "Ir para o conteúdo"                                                                |
| 2.4.2, 3.1.1 Título e idioma                | atende    | `lang="pt-BR"`                                                                      |
| 2.4.3, 2.4.7 Ordem e foco visível           | atende    | foco visível medido nas telas do CI; a ordem é a do HTML (revisão do código)        |
| 2.4.4, 2.4.6, 2.5.3 Links e rótulos         | atende    | o nome acessível começa pelo texto visível                                          |
| 2.4.5 Vários caminhos                       | a avaliar | as seções são alcançadas pelo menu (e pelo endereço)                                |
| 2.4.11 Foco não encoberto                   | atende    | aviso no topo, com folga na rolagem; ver pendência sobre o cabeçalho                |
| 2.5.8 Tamanho do alvo                       | atende    | axe; controles com 44 px                                                            |
| 3.2.1 a 3.2.4 Previsibilidade               | atende    | nada muda sozinho ao focar ou escolher                                              |
| 3.3.1 a 3.3.4 Erros e prevenção             | atende    | confirmação em Pix, exclusões e adoção                                              |
| 3.3.7 Entrada redundante                    | atende    |                                                                                     |
| 3.3.8 Autenticação acessível                | atende    | gerenciador de senhas e colar funcionam                                             |
| 4.1.3 Mensagens de estado                   | atende    | `status`, `alert` e avisos temporários                                              |

## Pendências

1. **Sessão expira sem aviso (2.2.1).** A API encerra a sessão por inatividade (`SESSION_LIFETIME`, 480 minutos no exemplo do `ong-api`). O painel leva à entrada e volta à mesma tela, mas o que estava digitado se perde. Opções: a API informar o prazo para o painel avisar antes, ou reentrar sem sair da tela.
2. Passada com leitor de tela real antes do primeiro uso por uma ONG.
3. Decidir sobre o 2.4.5.
4. Fotos dos animais usam descrição genérica ("Foto 1 de Nina"); o contrato não tem campo de texto alternativo.
5. Em 320 px, o aviso temporário no topo cobre por alguns segundos a barra superior, inclusive o botão que abre o menu.
6. Cada erro de campo é um `alert`: um envio com vários campos inválidos gera vários anúncios. Conferir com leitor de tela se ajuda ou atrapalha.

## Contraste dos tokens

| Par                                | Claro  | Escuro |
| ---------------------------------- | ------ | ------ |
| `muted` sobre `background`         | 7,5:1  | 7,8:1  |
| `danger` sobre `surface`           | 6,5:1  | 6,9:1  |
| `border-strong` sobre `background` | 4,6:1  | 4,3:1  |
| `focus-ring` (Padrão) sobre página | 17,0:1 | 19,0:1 |
