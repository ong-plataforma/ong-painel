# Plataforma de adoção: Painel

Contexto do projeto para a CLI de IA. Regras globais em `~/.claude/CLAUDE.md` valem; aqui só o específico do repo. `CLAUDE.md` e `GEMINI.md` são symlinks para este arquivo.

## O que é
Painel da plataforma white label de adoção, para a equipe das ONGs, consumindo a API do repo irmão `ong-api`. Brief em docs/brief.md.
Perfil: front · Stack: Next.js (App Router, TypeScript, Tailwind) (ver `.projeto.yml`)

## Documentação (ler antes de mexer)
- [docs/PRD.md](docs/PRD.md): problema, histórias e critérios de aceite
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): partes do sistema e decisões (ADR em docs/adr/)
- [docs/TESTING.md](docs/TESTING.md): quais testes valem para cada parte e como rodar
- [DESIGN.md](DESIGN.md): design system
- [design/telas.md](design/telas.md): inventário de telas e aprovação

## Regras de fluxo
- Mudança de comportamento atualiza PRD/ARCHITECTURE/TESTING no mesmo PR.
- Teste no nível certo conforme `docs/TESTING.md`; bug corrigido ganha teste de regressão.
- Estratégia de testes e arquitetura precisam de "aprovado em AAAA-MM-DD" (Lucas) antes da implementação.
- Perfil front: tela só é implementada com protótipo `aprovada` em `design/telas.md`. Sem aprovação, parar e pedir.
- Componente ou token novo entra no `DESIGN.md` antes ou junto da tela, com todos os estados (padrão, foco, desabilitado, carregando, erro, vazio).
- A API é consumida por contrato: cliente tipado/validado nas bordas; nada de dado de API sem validar.
- IDV antes de tela: a B00 (identidade visual) em `design/telas.md` precisa estar `aprovada` antes de prototipar a primeira tela.

## Comandos
- Instalar: `yarn install`
- Dev: `yarn dev` (painel na porta 3000, site na 3001)
- Build: `yarn build`
- Testes: `yarn test` · E2E: `yarn test:e2e`
- Lint/typecheck: `yarn lint && yarn typecheck`

## Convenções
- Next.js App Router + TypeScript + Tailwind; yarn; testes com Vitest e Playwright; ESLint + Prettier.
- Server Components por padrão; `"use client"` só com estado, efeito ou API de browser. Data fetching no server (Server Actions / route handlers).
- Sem `any`; tipar props e retornos; validar dado externo com Zod nas bordas.
- Estrutura: `app/`, `components/` (design system em `components/ui/`), `lib/`, `tests/` e `e2e/`.
- UI nova passa por `/impeccable` antes do deploy. Deploy: Vercel (preview por PR; produção no push da branch principal).
- Next.js 16 mantém um bloco `<!-- BEGIN:nextjs-agent-rules -->` auto-gerado no AGENTS.md: preservar os marcadores.
- <PREENCHER: convenções específicas deste projeto>

## Notas do projeto
- <PREENCHER: variáveis de ambiente (ver .env.example), integrações, gotchas>
