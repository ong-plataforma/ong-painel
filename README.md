# Plataforma de adoção: Painel

Painel web em que a equipe de cada ONG cadastra animais, atende interessados e cuida das doações, consumindo a API do repo irmão `ong-api`.

Situação: documentos e protótipos; o app ainda não foi criado (issue #7). Arquitetura, testes e design estão como provisório, pendente de revisão (2026-12-08).

## Documentação
| Documento | Para quê |
|---|---|
| [docs/PRD.md](docs/PRD.md) | Problema, solução, histórias e critérios de aceite |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Partes do sistema, dados, segurança, deploy |
| [docs/TESTING.md](docs/TESTING.md) | Testes por parte, comandos e definição de pronto |
| [docs/adr/](docs/adr/) | Decisões de arquitetura |
| [DESIGN.md](DESIGN.md) | Design system (tokens, componentes, regras) |
| [design/telas.md](design/telas.md) | Telas, protótipos, capturas e status |
| [docs/decisoes.md](docs/decisoes.md) | Decisões e escolhas pendentes de revisão |

Perfil: front · Stack: Next.js (App Router, TypeScript, Tailwind)

## Requisitos
- Node 20.9 ou mais novo (o CI usa o 20) e yarn 1.22
- `ong-api` rodando em `http://localhost:8000`
- lefthook e gitleaks para o pré-commit

## Começando
Os comandos abaixo passam a valer com o app (issue #7).

```bash
yarn install
cp .env.example .env   # preencher valores; nunca commitar .env
yarn dev               # http://localhost:3000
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
- UI: seguir o protótipo listado em `design/telas.md`.

## Licença
Código proprietário. Todos os direitos reservados.
