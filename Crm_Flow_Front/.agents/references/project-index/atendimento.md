# Índice do Projeto — Módulo Atendimento (Canais e IA)

> Gerado automaticamente por `pnpm index:update` (23 arquivos).
> Canais do WhatsApp (`/atendimento/canais`), uso mensal de IA (`/atendimento/uso-ia`), APIs, hooks, constantes e regras puras em `src/modules/atendimento/`.

## Transporte HTTP (`api/`)

- `src/modules/atendimento/api/canais.api.js` — `listarCanais, criarCanal, atualizarCanal` · Cliente HTTP de canais do WhatsApp no módulo Atendimento (listagem, criação e atualização sem retorno de…
- `src/modules/atendimento/api/uso-ia.api.js` — `obterUsoIa` · Cliente HTTP de uso mensal de IA do tenant ('GET /atendimento/uso-ia').

## Componentes (`components/`)

- `src/modules/atendimento/components/atendimento-em-breve.jsx` — `AtendimentoEmBreve` · Estado vazio das telas do Atendimento que chegam na Sprint 1 (Inbox, Templates e seções de Configurações…
- `src/modules/atendimento/components/canal-dialog.jsx` — `CanalDialog` · Diálogo de criação e edição de canal WhatsApp no módulo Atendimento, com validação por campo e remoção s…
- `src/modules/atendimento/components/selo-estado-canal.jsx` — `SeloEstadoCanal` · Selo semântico de estado operacional de um canal WhatsApp ('ativo', 'inativo', 'erro').
- `src/modules/atendimento/components/tabela-canais.jsx` — `TabelaCanais` · Tabela de canais WhatsApp configurados na empresa, com edição e troca de estado.

## Base do módulo (`src/modules/atendimento/`)

- `src/modules/atendimento/constants.js` — `MODULO_ATENDIMENTO, ATENDIMENTO_FEATURES, ESTADOS_CANAL, PAPEIS_CANAIS, ROTAS_ATENDIMENTO, MOTIVOS_IA` · Constantes do módulo Atendimento: chave de módulo, feature flags, estados de canal, motivos de IA e rota…
- `src/modules/atendimento/query-keys.js` — `atendimentoKeys` · Fábrica de query keys do TanStack Query para o módulo Atendimento.

## Hooks (`hooks/`)

- `src/modules/atendimento/hooks/use-canais.js` — `useCanais, useCriarCanal, useAtualizarCanal` · Hooks TanStack Query para listar, criar e atualizar canais WhatsApp no módulo Atendimento.
- `src/modules/atendimento/hooks/use-uso-ia.js` — `useUsoIa` · Hook TanStack Query para consultar o uso mensal de IA do tenant com 'keepPreviousData'.

## Regras puras (`lib/`)

- `src/modules/atendimento/lib/canais-textos.js` — `TEXTOS_CANAIS` · Catálogo de textos de UI da tela de gestão de Canais do WhatsApp.
- `src/modules/atendimento/lib/canais.js` — `valoresDoCanal, validarCanal, payloadDeCriacao, payloadDeEdicao, acoesDeEstado, podeRemoverToken +4` · Regras puras de validação, payloads de criação/edição, ações de estado e erros dos canais WhatsApp.
- `src/modules/atendimento/lib/notificacoes.js` — `TIPO_USO_IA_80, TIPO_USO_IA_100, destinoAtendimento` · Constantes e resolução de destino das notificações de uso de IA ('uso_ia_80' e 'uso_ia_100').
- `src/modules/atendimento/lib/secoes-configuracoes.js` — `SECOES_CONFIGURACOES_ATENDIMENTO, SECAO_PADRAO_ATENDIMENTO, buscarSecaoAtendimento, caminhoDaSecaoAtendimento` · Subseções da área Configurações do Atendimento ('/atendimento/configuracoes/:secao'), no mesmo formato d…
- `src/modules/atendimento/lib/uso-ia-textos.js` — `TEXTOS_USO_IA` · Catálogo de textos de UI da tela de Uso de IA do módulo Atendimento.
- `src/modules/atendimento/lib/uso-ia.js` — `mesDaUrl, motivoDoBloqueio, mostraBarra, alertaDaBarra, textoDoTeto, linhasPorModelo +1` · Regras puras de exibição de uso de IA do tenant: teto, barra de cota, bloqueio e tabela por modelo.

## Páginas (`pages/`)

- `src/modules/atendimento/pages/atendimento-entrada.jsx` — `AtendimentoEntrada` · Redirecionamento raiz do módulo Atendimento ('/atendimento') para a primeira página visível ao usuário a…
- `src/modules/atendimento/pages/canais-page.jsx` — `CanaisPage` · Página de gestão de canais do WhatsApp ('/atendimento/canais'), restrita a gestão com flag 'atendimento.…
- `src/modules/atendimento/pages/configuracoes-atendimento-page.jsx` — `ConfiguracoesAtendimentoPage` · Configurações do Atendimento ('/atendimento/configuracoes/:secao'). Navegação interna por seções, no pad…
- `src/modules/atendimento/pages/inbox-page.jsx` — `InboxPage` · Caixa de entrada do Atendimento ('/atendimento/inbox'). Esqueleto vazio até a Sprint 1 entregar as conve…
- `src/modules/atendimento/pages/rotas-lazy.jsx` — `InboxRoute, TemplatesRoute, ConfiguracoesAtendimentoRoute` · Entradas lazy das telas novas do Atendimento (Inbox, Templates e Configurações). Cada uma carrega a próp…
- `src/modules/atendimento/pages/templates-page.jsx` — `TemplatesPage` · Templates de mensagem do Atendimento ('/atendimento/templates'). Esqueleto vazio até a Sprint 1 entregar…
- `src/modules/atendimento/pages/uso-ia-page.jsx` — `UsoIaPage` · Página de acompanhamento de uso mensal de IA no módulo Atendimento ('/atendimento/uso-ia'), com filtro p…

Voltar ao [Índice de Arquivos](INDEX.md) ou ao [Índice Geral](../../INDEX.md).
