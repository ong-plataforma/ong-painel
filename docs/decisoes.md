# Decisões

- 2026-12-08: O painel é um app Next.js separado, que consome a API do `ong-api` (Laravel).
- 2026-12-08: Uma conta pode ter vínculo com várias ONGs, com um perfil por vínculo; toda tela vale para uma ONG por vez.

## Escolhas provisórias, pendentes de revisão (2026-12-08)

O que foi escolhido sem estar decidido. Custo: baixo (horas), médio (dias).

| # | Escolha | Alternativa | Custo de mudar |
|---|---|---|---|
| 1 | Dados buscados no navegador, direto na API ([ADR-0001](adr/0001-sessao-e-dados-no-navegador.md)) | Server Components repassando o cookie, ou proxy por `rewrites` | médio: camada de dados e telas |
| 2 | SWR para cache e paginação | TanStack Query | baixo a médio |
| 3 | Esquemas Zod escritos à mão, conferidos contra os tipos gerados; tipos versionados no repo | gerar os esquemas; CI baixar o `openapi.yaml` com token | baixo |
| 4 | E2E do PR com API simulada; ponta a ponta real só local | subir o `ong-api` no CI do painel (token e MySQL) | médio |
| 5 | Sem comparação de pixels; alarme de 80% de cobertura em `lib/` | `toHaveScreenshot` com base gerada no Linux | baixo |
| 6 | Sem modo escuro | tema escuro | médio: tokens e revisão de contraste |
| 7 | Tokens extras: `border-strong`, `warning` e fundos suaves | só os tokens dados (campo com borda de 1,3:1, abaixo da WCAG) | baixo |
| 8 | Cor da ONG só como preenchimento; botão primário neutro | botão primário na cor da ONG | baixo |
| 9 | Logo: pata branca em quadrado escuro | outro símbolo | baixo antes de publicar |
| 10 | Ícones lucide; mono do sistema para a chave Pix; Geist por `next/font` (Google Fonts nos protótipos) | outra biblioteca; Geist Mono | baixo |
| 11 | Análise em tela própria (`/{slug}/analise`); direitos do titular em `/{slug}/interessados/titular`; `/` escolhe a ONG | filtro na lista de animais; modal na fila | baixo |
| 12 | Menu mostra só o que o perfil usa | mostrar tudo desabilitado | baixo |
| 13 | Exportação do titular em JSON, salva pelo navegador | CSV ou PDF | baixo |
| 14 | "Apagar todos" é um `DELETE` por pedido, com aviso de falha parcial | rota de exclusão em lote na API | baixo na tela, exige contrato |
| 15 | Logo da ONG em JPG, PNG ou WebP (o contrato não diz); e-mail de privacidade obrigatório no formulário | outros formatos; campo opcional | baixo |
| 16 | Protótipos com os estados empilhados na mesma página, HTML sem JavaScript | protótipo navegável com alternância de estados | baixo |
| 17 | Regras de `AGENTS.md`, README, template de PR e `design/README.md` reescritas: provisório não bloqueia a implementação (exceção do plano do MVP), dados buscados no navegador e não no servidor, e deploy a decidir em vez de Vercel | manter o texto original e só anotar a exceção do plano | baixo: restaurar o texto depois da revisão |

## Lacunas no contrato (para o `ong-api`)
- Não há rota para recuperar nem trocar senha.
- Slugs `entrar` e `convite` precisam ser reservados.
- CORS com credenciais e domínio stateful do Sanctum para `localhost:3000`.
- Sem reenvio de convite, exclusão de campanha, exclusão em lote de interessado, busca de animal por nome ou escolha da foto de capa.
