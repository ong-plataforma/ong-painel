# Inventário de telas — Plataforma de adoção: Painel

Fluxo e regras em [README.md](README.md). As telas T01 a T15 foram aprovadas no Figma em 2026-12-09 ([inventário](https://github.com/ong-plataforma/ong-docs/blob/main/docs/telas.md)).

| ID  | Tela                                 | Rota                           | Perfis                  | História | Estados prototipados                                                                        | Protótipo                                         | Capturas                                                                                 | Status                                                       |
| --- | ------------------------------------ | ------------------------------ | ----------------------- | -------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| B00 | Identidade visual                    |                                | todos                   | todas    | n/a                                                                                         | [brand/](brand/)                                  | n/a                                                                                      | aprovada no Figma em 2026-12-09                              |
| T01 | Entrar                               | `/entrar`                      | público                 | US-01    | padrão, carregando, erro, limite, sessão expirada                                           | Figma `T01 Entrar`                                | n/a                                                                                      | implementada (#7, #31); aprovada no Figma em 2026-12-09      |
| T02 | Aceitar convite                      | `/convite#token`               | público                 | US-02    | conta nova, conta existente, validação, carregando, convite inválido                        | Figma `T02 Aceitar convite`                       | n/a                                                                                      | implementada (#9, #31); aprovada no Figma em 2026-12-09      |
| T03 | Escolher ONG                         | `/`                            | qualquer vínculo        | US-01    | padrão, vazio, carregando, erro                                                             | [escolher-ong.html](prototypes/escolher-ong.html) | [desktop](screenshots/escolher-ong-desktop.png), [390](screenshots/escolher-ong-390.png) | implementada (#7); aprovada no Figma em 2026-12-09           |
| T04 | Lista de animais                     | `/{slug}/animais`              | coordenação, cuidado    | US-04    | padrão, vazio, filtro sem resultado, carregando, erro                                       | Figma `T04 Lista de animais`                      | n/a                                                                                      | implementada (#24, #31); aprovada no Figma em 2026-12-09     |
| T05 | Formulário de animal com fotos       | `/{slug}/animais/novo e /{id}` | coordenação, cuidado    | US-04    | rascunho, novo, devolvido, publicado, validação, limite de fotos, exclusão, carregando, 404 | Figma `T05 Formulário de animal`                  | n/a                                                                                      | implementada (#24, #31); aprovada no Figma em 2026-12-09     |
| T06 | Análise e publicação                 | `/{slug}/analise` e `/{id}`    | coordenação             | US-05    | padrão, devolver, publicado, vazio, carregando, conflito, erro                              | Figma `T06 Análise`                               | n/a                                                                                      | implementada (#24); aprovada no Figma em 2026-12-09          |
| T07 | Fila de interessados                 | `/{slug}/interessados e /{id}` | coordenação, cuidado    | US-08    | lista, filtro, pedido, aprovar, conflito, vazio, carregando, erro, sem permissão            | Figma `T07 Interessados`                          | n/a                                                                                      | implementada (#8, #31); aprovada no Figma em 2026-12-09      |
| T08 | Titulares: buscar, exportar e apagar | `/{slug}/interessados/titular` | coordenação             | US-09    | inicial, resultado, exclusão, apagado, vazio, carregando, validação, falha parcial          | [titular.html](prototypes/titular.html)           | [desktop](screenshots/titular-desktop.png), [390](screenshots/titular-390.png)           | implementada (#8, #25); aprovada no Figma em 2026-12-09      |
| T09 | Pessoas e convites                   | `/{slug}/pessoas`              | coordenação             | US-02    | padrão, vazio, remover, última coordenação, validação, carregando, erro                     | [pessoas.html](prototypes/pessoas.html)           | [desktop](screenshots/pessoas-desktop.png), [390](screenshots/pessoas-390.png)           | implementada (#9, #25); aprovada no Figma em 2026-12-09      |
| T10 | Marca da ONG                         | `/{slug}/marca`                | coordenação             | US-03    | padrão, cor clara, salvando, salvo, validação, carregando, erro                             | [marca.html](prototypes/marca.html)               | [desktop](screenshots/marca-desktop.png), [390](screenshots/marca-390.png)               | implementada (#9, #25); aprovada no Figma em 2026-12-09      |
| T11 | Chave Pix e histórico                | `/{slug}/pix`                  | coordenação, financeiro | US-10    | padrão, vazio, confirmar, chave inválida, carregando, erro                                  | [pix.html](prototypes/pix.html)                   | [desktop](screenshots/pix-desktop.png), [390](screenshots/pix-390.png)                   | implementada (#9); aprovada no Figma em 2026-12-09           |
| T12 | Campanhas                            | `/{slug}/campanhas`            | coordenação, financeiro | US-11    | padrão, nova, edição, validação, excluir, vazio, carregando, erro                           | Figma `T12 Campanhas`                             | n/a                                                                                      | implementada (#9, #25, #31); aprovada no Figma em 2026-12-09 |
| T13 | Recuperar senha                      | `/recuperar-senha`             | público                 | US-12    | padrão, carregando, erro de e-mail, enviado, falha de rede                                  | Figma `T13 Recuperar senha`                       | n/a                                                                                      | implementada (#23, #31); aprovada no Figma em 2026-12-09     |
| T14 | Nova senha                           | `/nova-senha#token`            | público                 | US-12    | padrão, carregando, erro de senha, link vencido, falha de rede, senha trocada               | Figma `T14 Nova senha`                            | n/a                                                                                      | implementada (#23, #31); aprovada no Figma em 2026-12-09     |
| T15 | Sessão expirando                     | diálogo nas telas logadas      | qualquer vínculo        | US-19    | aviso, renovando                                                                            | Figma `T15 Sessão expirando`                      | n/a                                                                                      | implementada (#23); aprovada no Figma em 2026-12-09          |

## Senha e sessão (#23, #31)

Para T01, T02 e T13 a T15 vale o Figma aprovado, não os protótipos HTML: marca e título dentro do cartão centrado, textos e ícones alinhados ao desenho. As capturas saem do `yarn test:e2e` em `test-results/capturas/`. O estado "conta existente" da T02 pede a senha atual e entra em seguida, como no quadro (decisão de 2026-12-22, que substitui a de 2026-12-11).

## Animais e análise (#24, #31)

Para T04 a T06 vale o desenho aprovado em 2026-12-09 no Figma (quadros de 320 px aprovados em 2026-12-10), não os protótipos HTML: tabela a partir de 768 px (cartões abaixo) com total da API (`total`) e paginação `Anterior`/`Próxima`, busca por nome e filtros de status e espécie; formulário em quatro seções (Dados básicos, Saúde, Personalidade, Fotos) com um só Salvar e sem texto extra de bloqueio; análise em lista e tela própria por animal, com a caixa "Conferi os dados e as fotos". As capturas saem do `yarn test:e2e` em `test-results/capturas/`. Ainda diferente do Figma: as fotos só são liberadas depois de salvar o animal novo. "Apagar rascunho" continua no topo da edição, com confirmação (decisão do Lucas; o `DELETE` da API só aceita rascunho, e um 409 recarrega o animal). A borda dos campos fica em 3:1 pela ADR-0001 (decisão do Lucas em 2026-12-11), mesmo o Figma desenhando mais clara.

## Interessados e campanhas (#31)

Para T07 (lista com seletor de situação e paginação `Anterior`/`Próxima`; pedido em tela própria `/{slug}/interessados/{id}` sem dado pessoal na URL) e T12 (cartão com Editar, Encerrar/Reativar e Excluir; valor arrecadado atualizado pelo formulário de edição) vale o Figma aprovado. A lista da T07 mostra "X a Y de N pedidos" com o `total` da API, e a tela do pedido lê um só `GET /adoption-requests/{id}` (404 vira "Não encontrado"), sem ler a fila.

## Titular, convites e marca (#25)

Aprovado em 2026-12-22 no Figma (seção "Aviso de contraste e cancelar convite"): T09 confirma antes de cancelar convite; T10 avisa na prévia quando o contraste ajusta a cor.

Nas telas T08 (Titulares), T09 (Pessoas) e T10 (Marca) vale o Figma aprovado, não os protótipos HTML: título "Titulares" e busca "Buscar por telefone" com "Telefone do titular"; pedidos sem botão de apagar por linha, com um só "Apagar dados" (confirmação) ao lado de "Exportar" (PDF, JSON, CSV ou XLSX); "Convidar" no cabeçalho da T09, com diálogo e envio em "Enviar convite"; convites pendentes com "Reenviar" e "Cancelar"; "Remover" só para quem não é o usuário atual; na T10, "Apagar WhatsApp" e "Apagar logo" com confirmação, "Trocar logo" que envia na hora (UC007 A1, sem passar pelo Salvar) e "Restaurar padrão" para a cor. As capturas saem do `yarn test:e2e` em `test-results/capturas/`. Os selects são nativos com a caixa e a seta do Figma (`components/ui/input.tsx`). O convite pendente mostra "enviado há N dias" como no quadro: a data de envio vem de `expires_at` menos 7 dias (`lib/format.ts`), porque o contrato só traz `expires_at`; se a validade da API mudar, a conta muda junto (pedir `created_at` ao contrato resolve). O diálogo de convite diz "O convite vale por 7 dias.", que é a validade do convite. "Enviar convite" fica ativo com o e-mail vazio e valida ao enviar. Ainda diferente do Figma: a cor da ONG no lugar da cor padrão do Figma (ADR-0001). A T10 mostra a miniatura do logo atual (UC007 passo 1: dados atuais), que o quadro não desenha.

## Menu do painel

Vale o desenho aprovado em 2026-12-10 no Figma (`ong-docs/docs/telas.md`, "Menu do painel"), não o menu dos protótipos HTML acima: menu lateral a partir de 1024 px, gaveta abaixo disso, ícones, pessoa e "Trocar de ONG" no rodapé. Implementado em `components/app-shell.tsx` (#22).

| Perfil          | Itens                                                                     |
| --------------- | ------------------------------------------------------------------------- |
| Coordenação     | Animais, Análise, Interessados, Titulares, Pessoas, Marca, Pix, Campanhas |
| Cuidado e saúde | Animais, Interessados                                                     |
| Financeiro      | Pix, Campanhas                                                            |

## Fluxos

| Fluxo                      | Telas         |
| -------------------------- | ------------- |
| Primeiro acesso            | T02, T01, T03 |
| Senha esquecida            | T01, T13, T14 |
| Publicação de animal       | T04, T05, T06 |
| Interesse e adoção         | T07           |
| Direitos do titular (LGPD) | T07, T08      |
| Equipe e marca             | T09, T10      |
| Doações                    | T11, T12      |
