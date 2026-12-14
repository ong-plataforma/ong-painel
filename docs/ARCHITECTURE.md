# Arquitetura — Plataforma de adoção: Painel

Visão das partes do painel e de como se conectam. Cada parte tem uma linha em [TESTING.md](TESTING.md). Decisões difíceis de reverter viram ADR em [adr/](adr/). Telas em [../design/telas.md](../design/telas.md).

Status: provisório, pendente de revisão (2026-12-08).

## 1. Contexto

- Painel web em que a equipe de cada ONG cadastra animais, publica, atende interessados, gerencia pessoas e marca, e cuida de Pix e campanhas ([PRD.md](PRD.md)).
- Usam: coordenação, cuidado e saúde e financeiro. Integra só com o `ong-api`, pelo contrato `openapi.yaml`.
- Restrições: painel na semana 5; LGPD (`ong-api/docs/lgpd.md`); uma pessoa desenvolvendo; custo baixo; uso no celular.
- O painel não tem banco nem regra de autorização própria: quem decide o que é permitido é a API.

## 2. Partes do sistema

| Parte                       | Responsabilidade                            | Tecnologia                                   | Pasta                               | Depende de                    | Dado sensível    |
| --------------------------- | ------------------------------------------- | -------------------------------------------- | ----------------------------------- | ----------------------------- | ---------------- |
| Rotas e telas               | páginas, formulários, estados               | Next.js App Router, TypeScript               | `app/`                              | design system, cliente da API | sim, exibe       |
| Design system               | componentes e tokens                        | Tailwind, shadcn/ui                          | `components/ui/`, `app/globals.css` |                               | não              |
| Cliente da API              | `fetch` com cookie e CSRF, validação, erros | `openapi-typescript`, Zod                    | `lib/api/`                          | `ong-api`                     | sim, em trânsito |
| Estado no cliente           | cache, paginação por cursor, revalidação    | SWR                                          | `lib/`                              | cliente da API                | sim, em memória  |
| Sessão e permissões de tela | quem está logado, ONG e perfil ativos, menu | `GET /api/v1/auth/me`                        | `lib/session/`                      | cliente da API                | sim              |
| Regras de apresentação      | contraste, dinheiro, datas, telefone        | TypeScript puro                              | `lib/`                              |                               | não              |
| Infra e deploy              | build, variáveis, cabeçalhos                | Next.js; hospedagem a decidir (`ong-api` #8) | raiz                                |                               | não              |

Banco, filas, jobs, CLI e dados/ML: não existem neste repo.

## 3. Diagrama

```mermaid
flowchart LR
  U[Equipe da ONG] --> B[Navegador]
  B -->|páginas e JS| P[ong-painel :3000]
  B -->|JSON com cookie e X-XSRF-TOKEN| A[ong-api :8000]
  A --> DB[(MySQL e fotos)]
```

O navegador chama a API direto ([ADR-0001](adr/0001-sessao-e-dados-no-navegador.md)).

## 4. Rotas

| Rota                                                              | Tela     | Perfis                                |
| ----------------------------------------------------------------- | -------- | ------------------------------------- |
| `/entrar`                                                         | T01      | público                               |
| `/convite#token`                                                  | T02      | público                               |
| `/recuperar-senha`                                                | T13      | público                               |
| `/nova-senha#token`                                               | T14      | público                               |
| `/`                                                               | T03      | autenticado; com uma ONG, redireciona |
| `/{slug}/animais`, `/{slug}/animais/novo`, `/{slug}/animais/{id}` | T04, T05 | coordenação, cuidado                  |
| `/{slug}/analise`                                                 | T06      | coordenação                           |
| `/{slug}/interessados`, `/{slug}/interessados/{id}`               | T07      | coordenação, cuidado                  |
| `/{slug}/interessados/titular`                                    | T08      | coordenação                           |
| `/{slug}/pessoas`                                                 | T09      | coordenação                           |
| `/{slug}/marca`                                                   | T10      | coordenação                           |
| `/{slug}/pix`                                                     | T11      | coordenação, financeiro               |
| `/{slug}/campanhas`                                               | T12      | coordenação, financeiro               |

`/{slug}` redireciona para a primeira seção do perfil: animais (coordenação e cuidado) ou Pix (financeiro). `entrar`, `convite`, `recuperar-senha` e `nova-senha` não podem ser slug de ONG.

## 5. Fluxos principais

- **Entrar (US-01):** `GET /sanctum/csrf-cookie`, `POST /auth/login`, a resposta traz as ONGs e o perfil de cada uma; escolher a ONG leva a `/{slug}`. A ONG ativa vem só da URL, nunca de armazenamento local.
- **Convite (US-02):** o token é lido de `location.hash`, removido da barra com `history.replaceState`, enviado no corpo para `invitations/show` e `invitations/accept`; conta nova entra em seguida; conta existente aceita o convite só com o token, sem pedir senha nem entrar antes (decisão de 2026-12-11; a API aceita só com o token), e vai para `/entrar` com um aviso; se o aceite falha, o erro fica na tela. `invitations/show` traz `color` e `logo_url`; a tela mostra a cor e o logo da ONG, ou um quadrado liso na cor dela sem logo.
- **Recuperar senha (US-12):** `password/forgot` com o e-mail no corpo; a tela confirma do mesmo jeito com ou sem conta. O link abre `/nova-senha#token`; o token é tratado como o do convite (lido do fragmento, tirado da barra, só em memória) e vai no corpo de `password/reset`. A regra da senha fica em `lib/password.ts`.
- **Aviso de sessão (US-19):** `Session.expires_in_seconds` conta da última chamada que a API aceitou (`lastActivityAt` em `lib/api/client.ts`). Faltando 5 minutos, `SessionWarning` abre um diálogo; Continuar e Esc chamam `GET /auth/me`. Passado o prazo, o painel apaga o cache e leva à entrada como sessão expirada. As abas trocam por `BroadcastChannel` só o instante da última chamada aceita e o aviso de saída: a atividade em uma adia o aviso nas outras, e Sair em uma apaga os dados e leva todas à entrada. Nada pessoal passa pelo canal nem vai para o armazenamento local.
- **Publicação (US-04, US-05):** cadastro cria rascunho; fotos sobem uma por requisição, reduzidas no navegador quando passam dos limites da API (`lib/image.ts`); `submit` envia a `version` vista; a coordenação usa `publish`, com `review_checked` e a `version` conferida, ou `return`. Um 409 recarrega o estado atual; `/problems/animal-changed` pede nova conferência.
- **Adoção (US-08):** lista em `/{slug}/interessados` com filtro de situação e paginação; edição em `/{slug}/interessados/{id}` (só o `id` na URL; enquanto não há `GET` de pedido único na API, a tela percorre as páginas da fila para localizar o `id`), `PATCH adoption-requests/{id}`, com confirmação antes de aprovar.
- **Titular (US-09):** `search` e `export` com o telefone no corpo; o JSON é salvo no navegador como `interessado-AAAA-MM-DD.json`, sem dado pessoal no nome; apagar é um `DELETE` por pedido, informando falha parcial.
- **Doação (US-10, US-11):** `PUT pix` após confirmação; histórico em `pix/changes`; campanhas por `POST` e `PATCH`, com valores convertidos entre reais na tela e centavos na API.

### Erros da API

Um único tratamento em `lib/api/` para `application/problem+json`:

| Status      | Painel                                               |
| ----------- | ---------------------------------------------------- |
| 401         | vai para `/entrar` e volta depois                    |
| 403         | mensagem de sem permissão                            |
| 404         | "não encontrado" (inclui recurso de outra ONG)       |
| 409         | explica o conflito e recarrega                       |
| 419         | renova o cookie CSRF e repete uma vez                |
| 422         | erros nos campos                                     |
| 429         | pede para aguardar                                   |
| rede ou 5xx | "Tentar de novo"; nenhuma escrita é repetida sozinha |

## 6. Dados

- Entidades vêm do contrato: ONG, vínculo, convite, animal, foto, pedido de adoção, campanha, troca de Pix.
- O painel não persiste nada: cache só em memória, apagado ao sair. Retenção, backup e migração são do `ong-api`.

## 7. Segurança e privacidade

- Autenticação: Sanctum por cookie `HttpOnly`; `credentials: "include"` e `X-XSRF-TOKEN` em toda escrita. Nenhum token em `localStorage`.
- Autorização: sempre na API. Esconder menu é só conveniência.
- Dado pessoal (nome, telefone, anotação, e-mail): nunca em URL, log, armazenamento local, ferramenta de análise ou mensagem de erro.
- Tokens de convite e de nova senha: só no fragmento e no corpo.
- Conteúdo de usuário é renderizado como texto; sem `dangerouslySetInnerHTML`. A cor da ONG é validada antes de virar estilo.
- Cabeçalhos: `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `frame-ancestors 'none'` e CSP limitando conexões à API e imagens à API e à origem das fotos (`lib/csp.ts`).
- Segredos: o painel não tem. Só `NEXT_PUBLIC_API_URL` ([../.env.example](../.env.example)).
- Demonstração na Vercel (ADR-0012 do ong-docs): `*.vercel.app` não compartilha cookie entre subdomínios, então o navegador fala só com o painel. `NEXT_PUBLIC_API_URL` fica vazio (URLs relativas) e `next.config.ts` repassa `/api/*` e `/sanctum/*` para a API por `rewrites`, usando `API_ORIGIN` (variável de servidor). `NEXT_PUBLIC_PHOTOS_ORIGIN` entra no `img-src` da CSP. Sem `API_ORIGIN` não há rewrite (uso local).

## 8. Ambientes e deploy

- Local: painel em `localhost:3000`, API em `localhost:8000`, catálogo em `3001`.
- A API precisa liberar CORS com credenciais para a origem do painel e listá-la como domínio stateful do Sanctum.
- Produção: não publicada. Hospedagem em comparação (`ong-api` #8). Painel e API precisam ficar sob o mesmo domínio registrável para o cookie funcionar. Rollback: voltar à publicação anterior; o painel não tem migração.

## 9. Qualidade e operação

- Testes: [TESTING.md](TESTING.md).
- Observabilidade: log do servidor Next, sem dado pessoal; alerta de erro definido junto com a produção.
- Metas: LCP até 2,5 s em 4G simulado nas listas; WCAG 2.2 AA; funcional de 360 px para cima.

## 10. Riscos

| Risco                                  | Impacto         | Mitigação                                                                                |
| -------------------------------------- | --------------- | ---------------------------------------------------------------------------------------- |
| Contrato muda e o painel não acompanha | telas quebram   | tipos gerados, esquemas Zod conferidos contra eles, `yarn api:types` ao mudar o contrato |
| Cookie entre origens mal configurado   | ninguém entra   | mesmo domínio registrável; teste de ponta a ponta local com a API real                   |
| Slug de ONG igual a uma rota fixa      | ONG inacessível | a API reservar as rotas fixas                                                            |
| Fluxos sem validação de uma ONG real   | retrabalho      | MVP pequeno e demonstração cedo                                                          |

## 11. Decisões (ADR)

| ADR                                             | Decisão                                                        | Status                                       |
| ----------------------------------------------- | -------------------------------------------------------------- | -------------------------------------------- |
| [0001](adr/0001-sessao-e-dados-no-navegador.md) | Dados buscados no navegador, direto na API, com cookie Sanctum | provisório, pendente de revisão (2026-12-08) |

Demais escolhas, com alternativa e custo de mudar, em [decisoes.md](decisoes.md).
