# Inventário de telas — Plataforma de adoção: Painel

Fluxo e regras em [README.md](README.md). Todas as linhas estão como provisório, pendente de revisão (2026-12-08).

| ID  | Tela                                  | Rota                           | Perfis                  | História | Estados prototipados                                                                        | Protótipo                                               | Capturas                                                                                       | Status                                                               |
| --- | ------------------------------------- | ------------------------------ | ----------------------- | -------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| B00 | Identidade visual                     |                                | todos                   | todas    | n/a                                                                                         | [brand/](brand/)                                        | n/a                                                                                            | provisório, pendente de revisão (2026-12-08)                         |
| T01 | Entrar                                | `/entrar`                      | público                 | US-01    | padrão, carregando, erro, limite, sessão expirada                                           | [entrar.html](prototypes/entrar.html)                   | [desktop](screenshots/entrar-desktop.png), [390](screenshots/entrar-390.png)                   | implementada (#7); provisório, pendente de revisão (2026-12-08)      |
| T02 | Aceitar convite                       | `/convite#token`               | público                 | US-02    | conta nova, conta existente, validação, carregando, convite inválido                        | [aceitar-convite.html](prototypes/aceitar-convite.html) | [desktop](screenshots/aceitar-convite-desktop.png), [390](screenshots/aceitar-convite-390.png) | implementada (#9); provisório, pendente de revisão (2026-12-08)      |
| T03 | Escolher ONG                          | `/`                            | qualquer vínculo        | US-01    | padrão, vazio, carregando, erro                                                             | [escolher-ong.html](prototypes/escolher-ong.html)       | [desktop](screenshots/escolher-ong-desktop.png), [390](screenshots/escolher-ong-390.png)       | implementada (#7); provisório, pendente de revisão (2026-12-08)      |
| T04 | Lista de animais                      | `/{slug}/animais`              | coordenação, cuidado    | US-04    | padrão, vazio, filtro sem resultado, carregando, erro                                       | Figma `T04 Lista de animais`                            | n/a                                                                                            | implementada (#24); aprovada no Figma em 2026-12-09                  |
| T05 | Formulário de animal com fotos        | `/{slug}/animais/novo e /{id}` | coordenação, cuidado    | US-04    | rascunho, novo, devolvido, publicado, validação, limite de fotos, exclusão, carregando, 404 | Figma `T05 Formulário de animal`                        | n/a                                                                                            | implementada (#24); aprovada no Figma em 2026-12-09                  |
| T06 | Análise e publicação                  | `/{slug}/analise` e `/{id}`    | coordenação             | US-05    | padrão, devolver, publicado, vazio, carregando, conflito, erro                              | Figma `T06 Análise`                                     | n/a                                                                                            | implementada (#24); aprovada no Figma em 2026-12-09                  |
| T07 | Fila de interessados                  | `/{slug}/interessados`         | coordenação, cuidado    | US-08    | padrão, aprovar, vazio, carregando, erro, sem permissão                                     | [interessados.html](prototypes/interessados.html)       | [desktop](screenshots/interessados-desktop.png), [390](screenshots/interessados-390.png)       | implementada (#8); provisório, pendente de revisão (2026-12-08)      |
| T08 | Buscar, exportar e apagar interessado | `/{slug}/interessados/titular` | coordenação             | US-09    | inicial, resultado, exclusão, apagado, vazio, carregando, validação, falha parcial          | [titular.html](prototypes/titular.html)                 | [desktop](screenshots/titular-desktop.png), [390](screenshots/titular-390.png)                 | implementada (#8, #25); provisório, pendente de revisão (2026-12-08) |
| T09 | Pessoas e convites                    | `/{slug}/pessoas`              | coordenação             | US-02    | padrão, vazio, remover, última coordenação, validação, carregando, erro                     | [pessoas.html](prototypes/pessoas.html)                 | [desktop](screenshots/pessoas-desktop.png), [390](screenshots/pessoas-390.png)                 | implementada (#9, #25); provisório, pendente de revisão (2026-12-08) |
| T10 | Marca da ONG                          | `/{slug}/marca`                | coordenação             | US-03    | padrão, cor clara, salvando, salvo, validação, carregando, erro                             | [marca.html](prototypes/marca.html)                     | [desktop](screenshots/marca-desktop.png), [390](screenshots/marca-390.png)                     | implementada (#9, #25); provisório, pendente de revisão (2026-12-08) |
| T11 | Chave Pix e histórico                 | `/{slug}/pix`                  | coordenação, financeiro | US-10    | padrão, vazio, confirmar, chave inválida, carregando, erro                                  | [pix.html](prototypes/pix.html)                         | [desktop](screenshots/pix-desktop.png), [390](screenshots/pix-390.png)                         | implementada (#9); provisório, pendente de revisão (2026-12-08)      |
| T12 | Campanhas                             | `/{slug}/campanhas`            | coordenação, financeiro | US-11    | padrão, nova, validação, vazio, carregando, erro                                            | [campanhas.html](prototypes/campanhas.html)             | [desktop](screenshots/campanhas-desktop.png), [390](screenshots/campanhas-390.png)             | implementada (#9, #25); provisório, pendente de revisão (2026-12-08) |
| T13 | Recuperar senha                       | `/recuperar-senha`             | público                 | US-12    | padrão, carregando, erro de e-mail, enviado, falha de rede                                  | Figma `T13 Recuperar senha`                             | n/a                                                                                            | implementada (#23); aprovada no Figma em 2026-12-09                  |
| T14 | Nova senha                            | `/nova-senha#token`            | público                 | US-12    | padrão, carregando, erro de senha, link vencido, falha de rede, senha trocada               | Figma `T14 Nova senha`                                  | n/a                                                                                            | implementada (#23); aprovada no Figma em 2026-12-09                  |
| T15 | Sessão expirando                      | diálogo nas telas logadas      | qualquer vínculo        | US-19    | aviso, renovando                                                                            | Figma `T15 Sessão expirando`                            | n/a                                                                                            | implementada (#23); aprovada no Figma em 2026-12-09                  |

## Senha e sessão (#23)

Para T13 a T15, o "Esqueci minha senha" da T01 e a senha da T02 (requisitos, repetição, mostrar senha) vale o Figma aprovado, não os protótipos HTML. As capturas saem do `yarn test:e2e` em `test-results/capturas/`. Ainda diferente do Figma: o leiaute das telas fora da ONG (título fora do cartão) e o estado "conta existente" da T02, que no desenho pede a senha na própria tela.

## Animais e análise (#24)

Para T04 a T06 vale o desenho aprovado em 2026-12-09 no Figma (quadros de 320 px aprovados em 2026-12-10), não os protótipos HTML: busca por nome e filtros de status e espécie; formulário em quatro seções (Dados básicos, Saúde, Personalidade, Fotos) com um só Salvar; análise em lista e tela própria por animal, com a caixa "Conferi os dados e as fotos". As capturas saem do `yarn test:e2e` em `test-results/capturas/`. Ainda diferente do Figma: a lista continua em cartões com "Carregar mais" (o desenho tem tabela com total e "Anterior/Próxima", e a API não informa o total); as fotos só são liberadas depois de salvar o animal novo; "Apagar rascunho" continua no topo da edição.

## Titular, convites, campanhas e marca (#25)

No que mudou na T08 (exportar em PDF, JSON, CSV ou XLSX e "Apagar dados"), na T09 ("Reenviar" convite), na T10 ("Apagar logo" e "Apagar WhatsApp", sempre com confirmação) e na T12 ("Excluir" campanha) vale o Figma aprovado, não os protótipos HTML. As capturas saem do `yarn test:e2e` em `test-results/capturas/`. Ainda diferente do Figma: o restante dessas telas segue o protótipo (título e textos da busca na T08, botão "Apagar" em cada pedido, "Cancelar convite", envio de logo junto com o Salvar).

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
