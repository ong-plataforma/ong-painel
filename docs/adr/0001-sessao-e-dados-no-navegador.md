# ADR 0001 — Sessão e dados no navegador

- Status: provisório, pendente de revisão (2026-12-08)
- Data: 2026-12-08

## Contexto

A API autentica o painel com Sanctum por cookie: `GET /sanctum/csrf-cookie`, depois requisições com `credentials: include` e `X-XSRF-TOKEN` (`ong-api/docs/API.md`). O App Router incentiva buscar dados no servidor, o que exigiria o servidor do Next repassar cookie, CSRF e origem em nome do navegador.

## Decisão

As telas autenticadas são componentes de cliente que chamam a API direto do navegador, por um cliente único em `lib/api/`, com cache em SWR. Server Components ficam para o layout e o conteúdo estático.

## Alternativas consideradas

- **Server Components repassando o cookie:** menos JavaScript e sem tela de carregamento inicial, mas o servidor precisa reenviar `Cookie` e `Origin` para o Sanctum tratar a requisição como stateful, relayar `Set-Cookie` e tratar CSRF nas Server Actions.
- **Proxy com `rewrites` do Next (`/api` e `/sanctum`):** elimina CORS e o requisito de domínio, mas faz o tráfego e o upload de fotos passarem pelo Next. É a saída se a hospedagem não permitir o mesmo domínio.

## Consequências

- Positivas: um só caminho de autenticação, o que o Sanctum documenta; nada de dado pessoal passando pelo servidor do painel.
- Negativas e riscos: CORS com credenciais na API; painel e API sob o mesmo domínio registrável em produção; guarda de rota no cliente, com esqueleto até `auth/me` responder.
- Impacto em testes: API simulada com MSW no Vitest e com `page.route` no Playwright.
