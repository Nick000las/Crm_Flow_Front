# Índice Completo de Arquivos do Projeto (`src/`)

> Gerado automaticamente por `pnpm index:update` — cobre todos os **1003 arquivos de produção** em `src/`.
> Abra **apenas o slice da área que você vai alterar** para localizar arquivos e símbolos exportados sem ler o repositório inteiro.

## Mapa de Rotas (URL → Página)

| Rota / URL                                                   | Página principal                                            | Slice do índice                                                     |
| ------------------------------------------------------------ | ----------------------------------------------------------- | ------------------------------------------------------------------- |
| `/login`                                                     | `src/modules/auth/pages/email-login.jsx`                    | [shell-auth-admin.md](shell-auth-admin.md)                          |
| `/dashboard`                                                 | `src/modules/dashboard/pages/dashboard-page.jsx`            | [shell-auth-admin.md](shell-auth-admin.md)                          |
| `/configuracoes`                                             | `src/modules/configuracoes/pages/configuracoes-page.jsx`    | [shell-auth-admin.md](shell-auth-admin.md)                          |
| `/configuracoes/equipe`                                      | `src/modules/equipe/pages/equipe-page.jsx`                  | [shell-auth-admin.md](shell-auth-admin.md)                          |
| `/convite` (pública)                                         | `src/modules/auth/pages/convite-page.jsx`                   | [shell-auth-admin.md](shell-auth-admin.md)                          |
| `/alertas`                                                   | `src/modules/alertas/pages/alertas-page.jsx`                | [shell-auth-admin.md](shell-auth-admin.md)                          |
| `/guia`                                                      | `src/modules/onboarding/pages/guia-page.jsx`                | [shell-auth-admin.md](shell-auth-admin.md)                          |
| `/roteiro`                                                   | `src/modules/onboarding/pages/roteiro-page.jsx`             | [shell-auth-admin.md](shell-auth-admin.md)                          |
| `/acessos-suporte`                                           | `src/modules/suporte/pages/acessos-do-suporte-page.jsx`     | [shell-auth-admin.md](shell-auth-admin.md)                          |
| `/sessao-suporte/:id` (aba de suporte)                       | `src/modules/suporte/sessao/sessao-de-suporte-provider.jsx` | [shell-auth-admin.md](shell-auth-admin.md)                          |
| `/status` (pública)                                          | `src/modules/status/pages/status-page.jsx`                  | [shell-auth-admin.md](shell-auth-admin.md)                          |
| `/kanban`                                                    | `src/modules/kanban/pages/boards-gallery-page.jsx`          | [kanban.md](kanban.md)                                              |
| `/kanban?quadro=:id`                                         | `src/modules/kanban/pages/kanban-page.jsx`                  | [kanban.md](kanban.md)                                              |
| `/kanban/quadros`                                            | `src/modules/kanban/pages/boards-management-page.jsx`       | [kanban.md](kanban.md)                                              |
| `/kanban/pipeline/:quadroRef`                                | `src/modules/crm/pages/quadro-page.jsx`                     | [crm-core.md](crm-core.md) · [crm-components.md](crm-components.md) |
| `/crm` e `/crm/leads/:leadId`                                | `src/modules/crm/pages/leads-page.jsx`                      | [crm-core.md](crm-core.md) · [crm-components.md](crm-components.md) |
| `/crm/forecast`                                              | `src/modules/crm/pages/forecast-page.jsx`                   | [crm-core.md](crm-core.md) · [crm-components.md](crm-components.md) |
| `/crm/importar`                                              | `src/modules/crm/pages/importar-page.jsx`                   | [crm-core.md](crm-core.md) · [crm-components.md](crm-components.md) |
| `/exportar`                                                  | `src/modules/crm/pages/exportar-page.jsx`                   | [crm-core.md](crm-core.md) · [crm-components.md](crm-components.md) |
| `/crm/configuracoes/:secao?`                                 | `src/modules/crm/pages/configuracoes-page.jsx`              | [crm-config-components.md](crm-config-components.md)                |
| `/f/:token` (público)                                        | `src/modules/crm/pages/formulario-publico-page.jsx`         | [crm-core.md](crm-core.md)                                          |
| `/lembretes/descadastro?token=` (público)                    | `src/modules/crm/pages/descadastro-lembretes-page.jsx`      | [crm-core.md](crm-core.md)                                          |
| `/atendimento/inbox?conversa=:id`                            | `src/modules/atendimento/pages/inbox-page.jsx`              | [atendimento.md](atendimento.md)                                    |
| `/atendimento/templates`                                     | `src/modules/atendimento/pages/templates-page.jsx`          | [atendimento.md](atendimento.md)                                    |
| `/atendimento/canais`                                        | `src/modules/atendimento/pages/canais-page.jsx`             | [atendimento.md](atendimento.md)                                    |
| `/atendimento/uso-ia`                                        | `src/modules/atendimento/pages/uso-ia-page.jsx`             | [atendimento.md](atendimento.md)                                    |
| `/assinaturas/assinaturas?busca=&situacao=&planoId=&pagina=` | `src/modules/assinaturas/pages/assinaturas-page.jsx`        | [assinaturas.md](assinaturas.md)                                    |
| `/assinaturas/assinaturas/nova?clienteId=`                   | `src/modules/assinaturas/pages/nova-assinatura-page.jsx`    | [assinaturas.md](assinaturas.md)                                    |
| `/assinaturas/assinaturas/:assinaturaId`                     | `src/modules/assinaturas/pages/assinatura-page.jsx`         | [assinaturas.md](assinaturas.md)                                    |
| `/assinaturas/regras`                                        | `src/modules/assinaturas/pages/regras-page.jsx`             | [assinaturas.md](assinaturas.md)                                    |
| `/assinaturas/clientes?busca=&situacao=&pagina=`             | `src/modules/assinaturas/pages/clientes-page.jsx`           | [assinaturas.md](assinaturas.md)                                    |
| `/assinaturas/clientes/:clienteId`                           | `src/modules/assinaturas/pages/cliente-page.jsx`            | [assinaturas.md](assinaturas.md)                                    |
| `/assinaturas/planos`                                        | `src/modules/assinaturas/pages/catalogo-page.jsx`           | [assinaturas.md](assinaturas.md)                                    |
| `/assinaturas/addons`                                        | `src/modules/assinaturas/pages/catalogo-page.jsx`           | [assinaturas.md](assinaturas.md)                                    |
| `/assinaturas/cupons`                                        | `src/modules/assinaturas/pages/cupons-page.jsx`             | [assinaturas.md](assinaturas.md)                                    |
| `/financeiro/lancamentos?aba=&lancamento=:id`                | `src/modules/financeiro/pages/lancamentos-page.jsx`         | [financeiro.md](financeiro.md)                                      |
| `/financeiro/fluxo`                                          | `src/modules/financeiro/pages/fluxo-page.jsx`               | [financeiro.md](financeiro.md)                                      |
| `/financeiro/contas`                                         | `src/modules/financeiro/pages/contas-page.jsx`              | [financeiro.md](financeiro.md)                                      |
| `/financeiro/conciliacao?conta=&situacao=`                   | `src/modules/financeiro/pages/conciliacao-page.jsx`         | [financeiro.md](financeiro.md)                                      |
| `/financeiro/comissoes?aba=&lancamento=:id`                  | `src/modules/financeiro/pages/comissoes-page.jsx`           | [financeiro.md](financeiro.md)                                      |
| `/financeiro/categorias`                                     | `src/modules/financeiro/pages/categorias-page.jsx`          | [financeiro.md](financeiro.md)                                      |
| `/admin/login`                                               | `src/modules/admin/pages/admin-login-page.jsx`              | [shell-auth-admin.md](shell-auth-admin.md)                          |
| `/admin` e `/admin/tenants`                                  | `src/modules/admin/pages/tenants-page.jsx`                  | [shell-auth-admin.md](shell-auth-admin.md)                          |
| `/admin/tenants/:tenantId`                                   | `src/modules/admin/pages/tenant-detail-page.jsx`            | [shell-auth-admin.md](shell-auth-admin.md)                          |
| `/admin/trial`                                               | `src/modules/admin/pages/trial-page.jsx`                    | [shell-auth-admin.md](shell-auth-admin.md)                          |
| `/admin/armazenamento`                                       | `src/modules/admin/pages/armazenamento-page.jsx`            | [shell-auth-admin.md](shell-auth-admin.md)                          |
| `/admin/uso-ia`                                              | `src/modules/admin/pages/uso-ia-page.jsx`                   | [shell-auth-admin.md](shell-auth-admin.md)                          |
| `/admin/assistente`                                          | `src/modules/admin/pages/demandas-assistente-page.jsx`      | [shell-auth-admin.md](shell-auth-admin.md)                          |
| `/admin/documentos-legais`                                   | `src/modules/admin/pages/documentos-legais-page.jsx`        | [shell-auth-admin.md](shell-auth-admin.md)                          |
| `/admin/acessos`                                             | `src/modules/admin/pages/acessos-page.jsx`                  | [shell-auth-admin.md](shell-auth-admin.md)                          |
| `/admin/status`                                              | `src/modules/admin/pages/status-admin-page.jsx`             | [shell-auth-admin.md](shell-auth-admin.md)                          |

## Slices particionados (arquivo → exports · finalidade)

| Arquivo de índice                                    | Arquivos | O que cobre                                                                                                                                                                                                                                                                                                                                                              |
| ---------------------------------------------------- | -------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [core-and-shared.md](core-and-shared.md)             |      132 | Entrada da aplicação, rotas, controles em `src/components/ui/`, componentes compartilhados, hooks globais, `lib/`, `services/`, PWA e estilos.                                                                                                                                                                                                                           |
| [shell-auth-admin.md](shell-auth-admin.md)           |      174 | Navegação (`shell/`), visão geral (`dashboard/`), login/recuperação (`auth/`), aceite legal (`legal/`), guia de configuração (`onboarding/`), acessos do suporte (`suporte/`), página de status (`status/`), preferências (`configuracoes/`), notificações (`notificacoes/`), alertas da equipe (`alertas/`), equipe da empresa (`equipe/`) e painel master (`admin/`).  |
| [atendimento.md](atendimento.md)                     |      159 | Caixa de entrada com tempo real (`/atendimento/inbox`, pasta `inbox/`), templates (`/atendimento/templates`, pasta `templates/`), canais do WhatsApp (`/atendimento/canais`), uso mensal de IA (`/atendimento/uso-ia`), APIs, hooks, constantes e regras puras em `src/modules/atendimento/`.                                                                            |
| [assinaturas.md](assinaturas.md)                     |      106 | Uso interno da Matiz: assinaturas e o ciclo delas (`/assinaturas/assinaturas`), a regra do ciclo (`/assinaturas/regras`), clientes e ficha fiscal (`/assinaturas/clientes`), planos (`/assinaturas/planos`), add-ons (`/assinaturas/addons`) e cupons (`/assinaturas/cupons`), APIs, hooks e regras puras em `src/modules/assinaturas/`.                                 |
| [financeiro.md](financeiro.md)                       |       36 | Contas a receber e a pagar com baixas, estorno e comprovante (`/financeiro/lancamentos`), fluxo de caixa (`/financeiro/fluxo`), contas e transferências (`/financeiro/contas`), conciliação do extrato (`/financeiro/conciliacao`), comissões (`/financeiro/comissoes`), categorias (`/financeiro/categorias`), APIs, hooks e regras puras em `src/modules/financeiro/`. |
| [regras.md](regras.md)                               |        7 | Regras configuráveis da empresa com rascunho, prévia, ativação, versões e restauração, sem rota própria (usadas pelas comissões do financeiro, M7.4, e pelo ciclo das assinaturas, M9.2): páginas, APIs, hooks e regras puras em `src/modules/regras/`.                                                                                                                  |
| [kanban.md](kanban.md)                               |       40 | Galeria, quadro nativo, gestão de quadros/equipe, editor de cards, ações em lote, relatório e tempo real em `src/modules/kanban/`.                                                                                                                                                                                                                                       |
| [crm-core.md](crm-core.md)                           |      161 | Páginas, camada `.api.js`, hooks TanStack Query, funções puras `lib/`, constantes, rotas e query keys de `src/modules/crm/`.                                                                                                                                                                                                                                             |
| [crm-components.md](crm-components.md)               |      120 | Lista e ficha de leads, atividades, histórico, mesclagem, oportunidades, quadro comercial, forecast, formulários na ficha e projetos.                                                                                                                                                                                                                                    |
| [crm-config-components.md](crm-config-components.md) |       68 | Todas as 14 subseções de `/crm/configuracoes/:secao` (`components/config-*`).                                                                                                                                                                                                                                                                                            |

## Como manter sincronizado

Sempre que adicionar, remover ou renomear um arquivo em `src/`, rode `pnpm index:update`
(ou `node tooling/generate-project-index.js`). O teste `tooling/agents-integrity.test.js` falha
automaticamente se o índice ficar desatualizado.

Voltar ao [Índice Geral](../../INDEX.md).
