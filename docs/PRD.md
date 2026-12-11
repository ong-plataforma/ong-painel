# PRD — Plataforma de adoção: Painel

Painel web da equipe de cada ONG na plataforma de adoção.

Status: provisório, pendente de revisão (2026-12-08).

## Problem Statement

ONGs de animais controlam cadastro, adoção e doações em planilhas e conversas soltas: o mesmo animal aparece com dados diferentes, pedidos de adoção se perdem no WhatsApp, ninguém sabe quem mudou a chave Pix e não há como atender quem pede para apagar os próprios dados.

## Solution

Um painel único, usado no celular e no computador, em que cada pessoa vê só a ONG escolhida e só o que o perfil dela permite: cadastrar e publicar animais, atender a fila, cuidar da equipe e da marca, do Pix e das campanhas.

## User Stories

Numeração igual à do `ong-api`. US-06 e US-07 são do `ong-catalogo`. Perfis e permissões em `ong-api/docs/perfis-e-fluxos.md`; o contrato é o `ong-api/openapi.yaml`.

| ID    | História                                                                                      | Critério de aceite no painel (dado / quando / então)                                                                                                                                                                                                                                                                                                                                                                                 | Telas    |
| ----- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| US-01 | Como pessoa da equipe, quero entrar e escolher a ONG, para trabalhar só nos dados dela        | Dado um vínculo, quando entro, então vejo minhas ONGs e o perfil em cada uma; com uma só, entro direto; outra ONG pela URL mostra "não encontrado"; o menu mostra só as seções do perfil, com "Trocar de ONG" no rodapé para quem tem mais de uma                                                                                                                                                                                    | T01, T03 |
| US-02 | Como coordenação, quero convidar e remover pessoas, para controlar o acesso                   | Dado um convite, quando abro o link, então vejo ONG, e-mail e perfil e aceito (criando senha se não tiver conta, com a mesma regra da US-12); a coordenação convida, reenvia o convite pendente (o link anterior deixa de valer), cancela, muda perfil e remove; a última coordenação não sai e o motivo é explicado                                                                                                                 | T02, T09 |
| US-03 | Como coordenação, quero definir a marca e o WhatsApp, para o catálogo ser da ONG              | Dado nome, cor, logo, WhatsApp e e-mail de privacidade, quando salvo, então vejo a prévia com texto legível sobre a cor; o e-mail de privacidade é obrigatório; posso apagar o WhatsApp e o logo, com confirmação                                                                                                                                                                                                                    | T10      |
| US-04 | Como cuidado e saúde, quero cadastrar um animal com fotos, para ele ser avaliado              | Dado um rascunho com dados, saúde, personalidade e até 10 fotos de 10 MB (JPG, PNG, WebP), com texto alternativo e capa escolhida, quando envio para análise, então ele aparece em análise; com mudança não salva, o envio fica bloqueado até salvar; foto de celular acima do limite de pixels é reduzida antes do envio; ao editar um publicado, sou avisado de que ele sai do catálogo; a lista filtra por nome, status e espécie | T04, T05 |
| US-05 | Como coordenação, quero publicar ou devolver um animal, para controlar o que vai ao ar        | Dado um animal em análise, quando marco que conferi os dados e as fotos e publico, então ele passa a publicado; se o cadastro mudou enquanto eu conferia, a tela recarrega e pede nova conferência; quando devolvo com motivo, quem edita vê o motivo                                                                                                                                                                                | T06      |
| US-08 | Como equipe, quero atender a fila, para concluir adoções                                      | Dado um pedido, quando mudo a situação ou anoto, então fica salvo; quando aprovo, após confirmar, o animal passa a adotado; o financeiro não vê a fila                                                                                                                                                                                                                                                                               | T07      |
| US-09 | Como coordenação, quero buscar, exportar e apagar um interessado, para atender o titular      | Dado um telefone, quando busco, então vejo os pedidos e posso exportar em PDF, JSON, CSV ou XLSX, ou apagar com confirmação; enquanto exporta ou apaga o restante, não dá para buscar outro telefone; o telefone não aparece na URL                                                                                                                                                                                                  | T08      |
| US-10 | Como financeiro, quero cadastrar a chave Pix, para receber doações                            | Dado uma chave CNPJ ou aleatória, quando confirmo a troca, então vejo a chave atual e o histórico; outros tipos são recusados com explicação                                                                                                                                                                                                                                                                                         | T11      |
| US-11 | Como financeiro, quero manter campanhas, para mostrar o progresso                             | Dado uma campanha, quando informo meta e arrecadado em reais, então vejo o percentual; posso encerrar e reativar, e excluir com confirmação                                                                                                                                                                                                                                                                                          | T12      |
| US-12 | Como pessoa da equipe, quero recuperar a senha, para voltar a entrar                          | Dado o meu e-mail, quando peço o link, então vejo a mesma confirmação com ou sem conta; pelo link, defino a senha nova (8 ou mais caracteres, uma letra e um número, até 72 bytes, repetida) e os outros acessos são encerrados; link vencido ou usado oferece pedir outro                                                                                                                                                           | T13, T14 |
| US-19 | Como pessoa da equipe, quero ser avisada antes de a sessão expirar, para não perder o que fiz | Dado o prazo informado pela API, quando faltam 5 minutos, então um diálogo oferece Continuar (renova e mantém a tela) ou Sair; passado o prazo, ou ao sair em outra aba, os dados saem da tela e vem a entrada                                                                                                                                                                                                                       | T15      |

Os efeitos fora do painel (catálogo, e-mail para a coordenação, QR Code) são verificados no `ong-api` e no `ong-catalogo`.

## Implementation Decisions

- Next.js App Router, TypeScript, Tailwind e shadcn/ui; autenticação por cookie Sanctum contra o `ong-api`.
- Partes do sistema: [ARCHITECTURE.md](ARCHITECTURE.md). Escolhas e alternativas: [decisoes.md](decisoes.md).

## Design Decisions

- Design system em [../DESIGN.md](../DESIGN.md); telas em [../design/telas.md](../design/telas.md).
- Web responsiva, temas claro e escuro pela preferência do sistema, só pt-BR.

## Testing Decisions

- Estratégia em [TESTING.md](TESTING.md). Teste bom aqui exercita a tela com a API simulada pelo contrato, incluindo os erros; permissões por perfil, direitos do titular e Pix têm cobertura mais pesada.

## Out of Scope

- Cadastro autônomo de ONG, cobrança, domínio próprio, ajudantes temporários, ficha de saúde, termo em PDF, prestação de contas, posts com IA, painel de indicadores e app nativo.
- O modo escuro entrou no escopo em 2026-12-10: segue a preferência do sistema, sem chave manual ([DESIGN.md](../DESIGN.md)).
- Trocar a senha estando logado: a API tem a rota, mas não há tela aprovada.

## Further Notes

- Marcos: semana 5 (painel com isolamento entre ONGs), semana 9 (Pix e demonstração).
- Demonstração e testes usam só ONGs e pessoas fictícias.
