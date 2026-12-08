# Plataforma de adoção: Painel

<PREENCHER: uma frase dizendo o que é.>

## Documentação
| Documento | Para quê |
|---|---|
| [docs/PRD.md](docs/PRD.md) | Problema, solução, histórias e critérios de aceite |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Partes do sistema, dados, segurança, deploy |
| [docs/TESTING.md](docs/TESTING.md) | Testes por parte, comandos e definição de pronto |
| [docs/adr/](docs/adr/) | Decisões de arquitetura |
| [DESIGN.md](DESIGN.md) | Design system (tokens, componentes, regras) |
| [design/telas.md](design/telas.md) | Telas, protótipos e status de aprovação |

Perfil: front · Stack: Next.js (App Router, TypeScript, Tailwind)

## Requisitos
- <PREENCHER: versões de runtime, ferramentas>

## Começando
```bash
yarn install
cp .env.example .env   # preencher valores; nunca commitar .env
yarn dev
```

## Testes
```bash
yarn test
yarn lint && yarn typecheck
```
Detalhes em [docs/TESTING.md](docs/TESTING.md).

## Contribuindo
- Trabalho começa numa issue; branch criada pela issue (`N-slug`).
- PR com `Closes #N`, título em Conventional Commits (`tipo(escopo): resumo`).
- UI: protótipo aprovado em `design/telas.md` antes de implementar.

## Licença
Código proprietário. Todos os direitos reservados.
