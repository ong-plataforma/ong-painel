# Backlog — Plataforma de adoção: Painel

As issues já existem no GitHub, que é a fonte; este arquivo é o histórico. **Não rodar `criar-issues.sh` sobre ele**, para não duplicar.

Status: provisório, pendente de revisão (2026-12-08).

## docs(design): arquitetura, testes, identidade e protótipos

id: design
labels: fundacao, design

Issue #6. Arquitetura, testes, PRD, design system, marca e um protótipo por tela.

Aceite: PR com CI verde e documentos sem pendência de preenchimento.

## feat(base): app, login e escolha de ONG

id: base
labels: feature
depende: design

Issue #7. US-01. Criar o app Next.js com Tailwind e shadcn/ui, tokens, cliente da API (tipos do `openapi.yaml`, Zod, erros), sessão, casca do painel, `/entrar` e `/`. Ligar `yarn test`, `yarn lint` e `yarn typecheck` no CI e retirar a guarda de "tem código".

Aceite: US-01 do PRD; T01 e T03.

## feat(animals): animais, publicação e fila de interessados

id: animals
labels: feature
depende: base

Issue #8. US-04, US-05, US-08 e US-09.

Aceite: critérios do PRD; T04 a T08.

## feat(settings): pessoas, marca, Pix e campanhas

id: settings
labels: feature
depende: base

Issue #9. US-02 (inclui aceitar convite), US-03, US-10 e US-11.

Aceite: critérios do PRD; T02 e T09 a T12.

## docs(a11y): revisão de acessibilidade (LBI e WCAG 2.2 AA)

id: a11y
labels: fundacao
depende: design

Issue #1. Checklist de teclado, formulários, listas e contraste, com axe no CI. A base está em `DESIGN.md` §6.

Aceite: checklist percorrido nas telas implementadas, sem violação A ou AA.
