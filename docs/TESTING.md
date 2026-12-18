# Estratégia de testes — Plataforma de adoção: Painel

Quais testes valem para cada parte. Partes em [ARCHITECTURE.md](ARCHITECTURE.md). Catálogo de tipos: `~/.claude/TESTES.md`.

Status: provisório, pendente de revisão (2026-12-08).

## 1. Formato da suíte

- Formato: troféu.
- Por quê: o risco está na integração entre tela e API e nas regras por perfil, não em funções isoladas. Estático na base, integração (componente com API simulada) como foco, poucas jornadas E2E.

## 2. Testes por parte

| Parte                       | Risco principal                                         | Tipos                           | Ferramenta                                                 | Roda em    | Fora de escopo e motivo                                  |
| --------------------------- | ------------------------------------------------------- | ------------------------------- | ---------------------------------------------------------- | ---------- | -------------------------------------------------------- |
| Rotas e telas               | jornada quebrada, divergência do protótipo              | integração, E2E, acessibilidade | Vitest + Testing Library; Playwright; @axe-core/playwright | PR         | E2E só nas jornadas da seção 5                           |
| Design system               | estado ou variante quebrada                             | componente, acessibilidade      | Vitest + Testing Library; axe                              | local, PR  | comparação de pixels: capturas conferidas à mão no MVP   |
| Cliente da API              | contrato divergente, erro mal tratado                   | unitário, integração, contrato  | Vitest + MSW; tipos do `openapi.yaml`; Zod                 | PR         | API real não roda no CI do painel (repo separado)        |
| Estado no cliente           | lista velha após ação, paginação errada                 | integração                      | Vitest + MSW                                               | PR         |                                                          |
| Sessão e permissões de tela | menu ou rota errada para o perfil, vazamento entre ONGs | integração, E2E                 | Vitest; Playwright                                         | PR         | autorização em si é testada no `ong-api`                 |
| Cabeçalhos e proxy          | CSP bloqueando API ou fotos, URL base errada na Vercel  | unitário                        | Vitest (`tests/csp.test.ts`)                               | PR         | rewrites só valem no ambiente real (E2E da demonstração) |
| Regras de apresentação      | contraste ilegível, centavos errados, fuso              | unitário                        | Vitest                                                     | local, PR  |                                                          |
| Infra                       | build quebrado, variável faltando, cabeçalho ausente    | smoke                           | Playwright (abre `/entrar`)                                | PR, deploy | produção ainda não existe                                |

"Roda em": local (pré-commit ou sob demanda), PR (CI bloqueante), deploy (smoke pós-deploy).

## 3. Testes do projeto inteiro

- Estático: `tsc`, ESLint, Prettier e gitleaks, no `lefthook.yml` e no CI.
- Smoke: `/entrar` abre com o formulário e sem erro no console; primeiro teste do E2E e, quando houver produção, após o deploy.
- Regressão: a suíte roda em todo PR. Bug corrigido entra com teste que falhava antes, no mesmo PR.
- Aceitação: cada história do [PRD](PRD.md) tem teste ligado (seção 5).
- Ponta a ponta real: antes de cada marco, com o `ong-api` local e semeado, o roteiro convite, cadastro, publicação, fila, adoção, Pix e campanha, nas duas ONGs fictícias, com capturas. Hoje `e2e/real/jornada.spec.ts` cobre cadastro com foto, análise, publicação, fila, troca de ONG, isolamento e direitos do titular, e `e2e/real/equipe.spec.ts` cobre convite aceito pelo link, perfil e remoção, marca, Pix (devolvendo a chave original) e campanha; a API aceita 5 interesses a cada 10 minutos por IP, então rodadas seguidas param nesse passo. Contra o painel já no ar (demonstração, ADR-0012), `E2E_REAL_API=1 E2E_BASE_URL=<url do painel> yarn test:e2e` pula o servidor local e usa o próprio painel como base da API (rewrite); os passos de convite e de segunda ONG leem o log do `ong-api`: no remoto precisam de `E2E_LOG_SSH` (argumentos do `ssh` até o host da VM) e da API com `MAIL_MAILER=log`. Conferido contra a demonstração em 2026-12-18: os quatro roteiros passam, a jornada em rodada própria (o limite de convites e o de interesses travam rodadas seguidas).
- Exploratório: antes de cada marco, 45 minutos no celular, tentando trocar de ONG, perder a sessão e enviar arquivos grandes.
- Não funcionais: desempenho (Lighthouse local; meta de LCP até 2,5 s, só alerta); segurança (`yarn audit`, gitleaks, teste de que telefone e token não aparecem em URL nem no console); acessibilidade (axe sem violação WCAG A/AA e passada manual de teclado e leitor de tela); compatibilidade (Chrome, Safari e Firefox atuais; larguras 390 e 1280). O checklist e o que ficou pendente estão em [acessibilidade.md](acessibilidade.md); a passada com leitor de tela ainda não foi feita.

## 4. Regras

- Cada teste no nível mais baixo que pega o defeito.
- Regra de apresentação e cliente da API nascem com teste (TDD).
- Nenhum teste de PR chama a API real: MSW no Vitest, `page.route` no Playwright, com respostas tipadas pelo contrato.
- Dados de teste: fábricas tipadas em `tests/factories.ts`, só dados fictícios.
- Todo cenário Playwright salva capturas (início, transição, fim).
- Teste instável é corrigido ou isolado com issue em até 1 semana; nunca reexecutar até passar.
- Cobertura: alarme de 80% de linhas em `lib/`. Cobertura é alarme, não meta.

## 5. Rastreabilidade

| História | Critério de aceite (resumo)                                                                                                                                                                               | Teste                                                                                                  | Nível                     |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------- |
| US-01    | vê só as próprias ONGs; outra ONG pela URL mostra "não encontrado"                                                                                                                                        | `e2e/entrar.spec.ts`                                                                                   | E2E                       |
| US-01    | menu só com as seções do perfil; trocar de ONG pelo menu (TC-UC003-01 e 03); gaveta abaixo de 1024 px, em 768, 390 e 320, claro e escuro; gaveta anima 200 ms e sem animação com `prefers-reduced-motion` | `e2e/menu.spec.ts`, `tests/menu.test.tsx`, `tests/session.test.ts`                                     | E2E, integração, unitário |
| US-02    | convite aceito dá o perfil; reenvio; última coordenação não sai                                                                                                                                           | `e2e/equipe.spec.ts`, `tests/equipe.test.tsx`                                                          | E2E, integração           |
| US-03    | marca salva; texto legível sobre a cor; apagar WhatsApp e logo sem que voltem no Salvar                                                                                                                   | `e2e/ong.spec.ts`, `tests/marca.test.tsx`, `tests/contraste.test.ts`                                   | E2E, unitário             |
| US-04    | rascunho enviado para análise; saúde e personalidade; fotos (limites, redução no navegador, texto alternativo, capa, remoção); busca por nome e filtros                                                   | `e2e/publicacao.spec.ts`, `tests/animal-form.test.tsx`, `tests/listas.test.tsx`, `tests/image.test.ts` | E2E, integração, unitário |
| US-05    | publicar só com a conferência marcada; animal alterado pede nova conferência; já decidido; devolver com motivo visível                                                                                    | `e2e/publicacao.spec.ts`, `tests/review.test.tsx`                                                      | E2E, integração           |
| US-08    | aprovar marca adotado; financeiro não vê a fila                                                                                                                                                           | `e2e/fila.spec.ts`                                                                                     | E2E                       |
| US-09    | buscar, exportar nos quatro formatos e apagar sem telefone na URL nem no armazenamento                                                                                                                    | `e2e/titular.spec.ts`, `tests/titular.test.tsx`                                                        | E2E                       |
| US-10    | só CNPJ ou aleatória; confirmação e histórico                                                                                                                                                             | `e2e/ong.spec.ts`, `tests/financeiro.test.tsx`                                                         | E2E, integração           |
| US-11    | meta e arrecadado em reais, enviados em centavos; excluir só com confirmação                                                                                                                              | `e2e/ong.spec.ts`, `tests/financeiro.test.tsx`, `tests/format.test.ts`                                 | E2E, integração, unitário |
| US-12    | mesma confirmação com ou sem conta; regra da senha; token só no fragmento e no corpo; link vencido                                                                                                        | `e2e/senha.spec.ts`, `tests/senha.test.tsx`, `tests/password.test.ts`                                  | E2E, integração, unitário |
| US-19    | aviso 5 minutos antes; Continuar mantém a tela e o texto; Sair; 401; fim do prazo; atividade e saída entre abas                                                                                           | `e2e/senha.spec.ts`, `tests/sessao.test.tsx`                                                           | E2E, integração           |

## 6. Comandos

```bash
yarn test                      # unitário, componente e integração
yarn test:e2e                  # Playwright com a API simulada (build + porta 3000)
E2E_REAL_API=1 yarn test:e2e   # e2e/real/, contra o ong-api local e semeado; fora do CI
yarn test:matriz               # capturas de todas as telas para comparar com o Figma; fora do CI
yarn lint && yarn typecheck    # estático
yarn api:types                 # regenera os tipos a partir de ../ong-api/openapi.yaml
```

## 7. Pronto (Definition of Done) para PR

- [ ] Testes novos ou alterados cobrem a mudança no nível certo
- [ ] Suíte completa verde no CI
- [ ] Bug corrigido tem teste de regressão
- [ ] Tela nova ou alterada segue o protótipo e tem teste (E2E e axe) conforme a seção 2
- [ ] Capturas conferidas em claro (1280, 390 e 320 px) e escuro (1280, 390 e 320 px)
- [ ] Checklist de [acessibilidade.md](acessibilidade.md) percorrido
- [ ] Este arquivo atualizado se a estratégia mudou
