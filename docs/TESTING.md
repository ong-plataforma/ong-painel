# Estratégia de testes — Plataforma de adoção: Painel

Decisão de quais testes valem para cada parte do projeto. Catálogo de tipos e matriz default: `~/.claude/TESTES.md`. Partes definidas em [ARCHITECTURE.md](ARCHITECTURE.md). Estratégia aprovada pelo Lucas antes da implementação.

Status: <PREENCHER: rascunho | aprovada em AAAA-MM-DD>

## 1. Formato da suíte
- Formato: Troféu
- Por quê: O risco mora na interação e na integração entre componentes, não em funções isoladas: análise estática na base, integração (componente com dados simulados) como foco, poucas jornadas E2E.

## 2. Testes por parte

Preencher uma linha por parte listada em ARCHITECTURE.md. Tipos: estático, unitário, componente, integração, API, contrato, E2E, aceitação, visual, desempenho, segurança, acessibilidade, migração.

| Parte | Risco principal | Tipos aplicados | Ferramenta | Roda em | Fora de escopo e motivo |
|---|---|---|---|---|---|
| Componentes (design system) | Estado ou variante quebrada, regressão visual | estático, componente, visual, acessibilidade | Vitest + Testing Library; Playwright screenshots (toHaveScreenshot); @axe-core/playwright + passada manual de teclado | local, PR | |
| Telas e fluxos | Jornada quebrada, divergência do protótipo aprovado | integração, E2E, visual, acessibilidade | Playwright; Playwright screenshots (toHaveScreenshot) | PR (smoke), nightly | E2E só nas jornadas críticas |
| Estado e dados no cliente | Estado inconsistente, cache velho | unitário, integração | Vitest; Vitest + MSW (API simulada) e banco de teste quando houver | local, PR | |
| Integração com a API | Contrato divergente, erro mal tratado | integração com API simulada, contrato | Vitest + MSW (API simulada) e banco de teste quando houver; Zod nas bordas + OpenAPI/Spectral quando houver API pública | PR | API real nunca roda no PR |
| Navegação e rotas | Rota quebrada, guarda de acesso falha | integração, E2E | Playwright | PR | |
| Acessibilidade | Teclado, leitor de tela, contraste | acessibilidade | @axe-core/playwright + passada manual de teclado | PR, passada manual antes de release | |
| Desempenho de carregamento | Bundle e métricas web ruins | desempenho | Lighthouse CI e k6 | nightly | Sem SLA, só alerta |

"Roda em": local (pré-commit ou sob demanda), PR (CI bloqueante), deploy (smoke pós-deploy), nightly (agendado).

## 3. Testes do projeto inteiro
- Estático: tsc + ESLint + Prettier + gitleaks, no `lefthook.yml` e no CI.
- Smoke: <PREENCHER: o que checa e quando roda (primeiro job do CI e depois do deploy)>.
- Regressão: a suíte completa roda em todo PR. Bug corrigido entra com teste que falha antes da correção, no mesmo PR.
- Aceitação: cada história do `PRD.md` tem ao menos um teste (ou checagem manual descrita) ligado ao critério de aceite. Mapa em [Rastreabilidade](#5-rastreabilidade).
- Exploratório: <PREENCHER: antes de cada release, charter de 30-60 min>.
- Não funcionais: desempenho (Lighthouse CI e k6; meta <PREENCHER>), segurança (yarn audit + gitleaks), acessibilidade (@axe-core/playwright + passada manual de teclado), compatibilidade (matriz <PREENCHER>).

## 4. Regras
- Cada teste no nível mais baixo que pega o defeito; sem repetir caso de borda entre níveis.
- Teste de regra de negócio nasce antes ou junto do código (TDD, `/tdd`).
- Dependência externa nunca é real nos testes automatizados de PR: usar fake, stub ou servidor de teste. Produção nunca.
- Dados de teste: <PREENCHER: fixtures | factories | seed>, sem dado pessoal real.
- Flaky: corrigir ou quarentenar com issue em até <PREENCHER: 1 semana>; nunca reexecutar até passar.
- Cobertura: gate de <PREENCHER: %> sobre <PREENCHER: domínio/regra de negócio>. Cobertura é alarme, não meta.
- Teste visual/E2E de tela referencia o protótipo aprovado em `design/telas.md`.

## 5. Rastreabilidade

| História (PRD) | Critério de aceite | Teste(s) | Nível |
|---|---|---|---|
| US-01 | <PREENCHER> | <caminho do teste> | <unitário/E2E/manual> |

## 6. Comandos

```bash
yarn test    # unitário + componente + integração
yarn test:e2e     # E2E
yarn lint && yarn typecheck    # estático
```

## 7. Pronto (Definition of Done) para PR
- [ ] Testes novos ou alterados cobrem a mudança no nível certo
- [ ] Suíte completa verde no CI
- [ ] Bug corrigido tem teste de regressão
- [ ] Tela nova ou alterada tem protótipo aprovado e teste (E2E/visual/a11y) conforme a tabela da seção 2
- [ ] Este arquivo atualizado se a estratégia mudou
