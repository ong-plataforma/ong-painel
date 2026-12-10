# Plataforma de adoção: Painel

Contexto do projeto para a CLI de IA. Regras globais em `~/.claude/CLAUDE.md` valem; aqui só o específico do repo. `CLAUDE.md` e `GEMINI.md` são symlinks para este arquivo.

## O que é
Painel da plataforma white label de adoção, para a equipe das ONGs, consumindo a API do repo irmão `ong-api`. Brief em docs/brief.md.
Perfil: front · Stack: Next.js (App Router, TypeScript, Tailwind) (ver `.projeto.yml`)

## Fonte de verdade
A documentação e o desenho aprovados ficam em `/Users/lucasstopinski/orca/projects/FÉRIAS/ong-docs` (GitHub `ong-plataforma/ong-docs`): `docs/plano-fase-8.md`, `docs/telas.md`, `docs/ssd/`, `docs/sistema/` e `docs/adr/`. Os documentos locais abaixo são anteriores; em conflito, vale o `ong-docs`. Campos da API, do banco e do código em inglês (ADR-0004).

## Documentação (ler antes de mexer)
- [docs/PRD.md](docs/PRD.md): problema, histórias e critérios de aceite
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): partes do sistema e decisões (ADR em docs/adr/)
- [docs/TESTING.md](docs/TESTING.md): quais testes valem para cada parte e como rodar
- [DESIGN.md](DESIGN.md): design system
- [design/telas.md](design/telas.md): inventário de telas e status
- [docs/decisoes.md](docs/decisoes.md): escolhas feitas, alternativas e custo de mudar

## Regras de fluxo
- Mudança de comportamento atualiza PRD/ARCHITECTURE/TESTING no mesmo PR.
- Teste no nível certo conforme `docs/TESTING.md`; bug corrigido ganha teste de regressão.
- Estratégia de testes e arquitetura precisam de "aprovado em AAAA-MM-DD" (Lucas) antes da implementação.
- Perfil front: tela só é implementada com protótipo `aprovada` em `design/telas.md`. Sem aprovação, parar e pedir.
- IDV antes de tela: a B00 (identidade visual) em `design/telas.md` precisa estar `aprovada` antes de prototipar a primeira tela.
- Tela implementada segue o protótipo de `design/prototypes/`; divergência intencional atualiza protótipo e captura no mesmo PR.
- Componente ou token novo entra no `DESIGN.md` antes ou junto da tela, com todos os estados (padrão, foco, desabilitado, carregando, erro, vazio).
- A API é consumida por contrato: cliente tipado/validado nas bordas; nada de dado de API sem validar.
- Identidade (B00) em `design/brand/`; protótipo novo usa os tokens de `design/brand/tokens.css`.

## Comandos
- Instalar: `yarn install`
- Dev: `yarn dev` (painel na porta 3000; API em `localhost:8000`, catálogo em 3001)
- Build: `yarn build`
- Testes: `yarn test` · E2E: `yarn test:e2e`
- Lint/typecheck: `yarn lint && yarn typecheck`
- Tipos da API: `yarn api:types` (lê `../ong-api/openapi.yaml`; o arquivo gerado é versionado)
- E2E real (API local semeada, fora do CI): `E2E_REAL_API=1 yarn test:e2e`.

## Convenções
- Next.js App Router + TypeScript + Tailwind; yarn; testes com Vitest e Playwright; ESLint + Prettier.
- Server Components para layout e conteúdo estático; telas autenticadas são de cliente e buscam os dados no navegador, direto na API (ADR-0001).
- Sem `any`; tipar props e retornos; validar dado externo com Zod nas bordas.
- Estrutura: `app/`, `components/` (design system em `components/ui/`), `lib/`, `tests/` e `e2e/`.
- UI nova passa por `/impeccable` antes do deploy. Nada é publicado ainda; hospedagem em comparação (`ong-api` #8).
- O bloco de instruções que o Next.js geraria neste arquivo está desligado no `next.config.ts`. Não citar aqui os marcadores dele: o `next dev` corta o arquivo a partir da citação.
- shadcn/ui em `components/ui/`; cache com SWR; cliente da API só em `lib/api/`, com esquema Zod conferido contra os tipos gerados.
- A ONG ativa vem da URL (`/{slug}/...`). Textos da interface em pt-BR; campos e valores da API ficam como no contrato.

## Notas do projeto
- Variável: `NEXT_PUBLIC_API_URL` (padrão local `http://localhost:8000`).
- Autenticação por cookie Sanctum: `GET /sanctum/csrf-cookie`, `credentials: "include"` e `X-XSRF-TOKEN`.
- Dado pessoal (nome, telefone, e-mail, anotação) e token de convite nunca vão em URL, log ou armazenamento local.
- Contrato e regras de domínio ficam no repo irmão (`openapi.yaml`, `docs/perfis-e-fluxos.md`, `docs/lgpd.md`).
- Dados de exemplo são fictícios; nenhuma marca de ONG real.
