---
name: crm-module
description: Implementar, integrar e revisar funcionalidades do módulo CRM no frontend Flow CRM: Leads, campos dinâmicos, listas, layout, regras, permissões por campo, LGPD, CNPJ, distribuição, pontuação, pipelines, oportunidades, quadro comercial (/kanban/pipeline/:ref), forecast, assertividade, ciclo de vida e formulários públicos (/f/:token). Não usar para Kanban nativo nem Administração Master.
---

# Módulo CRM — Frontend Flow CRM

Use esta skill ao trabalhar em `src/modules/crm/`. Carregue apenas o slice do índice e a referência
do subdomínio afetado pela tarefa.

## Mapa de arquivos (`project-index`)

- **Páginas, APIs (`.api.js`), Hooks e Libs:** [crm-core.md](../../references/project-index/crm-core.md)
- **Componentes operacionais (Leads, Quadro, Forecast, Atividades, Oportunidades):**
  [crm-components.md](../../references/project-index/crm-components.md)
- **Componentes das 13 seções de Configurações:**
  [crm-config-components.md](../../references/project-index/crm-config-components.md)

## Referências por subdomínio (leia sob demanda)

- **[Leads, Campos, Regras, Governança e Automações](references/leads-and-fields.md)** — Campos
  dinâmicos (`/crm/leads/fields`), Listas, Layout, Arquivo/Lixeira, Atividades/Histórico,
  Duplicidade/Mesclagem, Regras de campo, Inatividade, Edição em massa, Tipos M11, CNPJ,
  Distribuição, Permissões por campo, Pontuação/Score, LGPD e Campo sensível.
- **[Pipelines, Oportunidades e Quadro Comercial](references/pipelines-and-board.md)** — Múltiplas
  oportunidades por lead, `status`/probabilidade padrão (FC1), pipeline oculto, quadro comercial
  (`/kanban/pipeline/:quadroRef`), filtros na URL, obrigatórios ao mover e tempo real.
- **[Forecast, Assertividade e Ciclo de Vida](references/forecast.md)** — Previsão mensal (FC2),
  Assertividade (FC3) e Ciclo de vida do lead (FC4).
- **[Formulários e Página Pública](references/forms-public.md)** — Construtor de formulários
  (FM1/FM2b), envio de links (FM2), árvore pública `/f/:token` (FM3/FM4), respostas na ficha,
  alertas (FM5) e ciclo de vida (FM6).

## Invariantes gerais do CRM

- **Rotas e layout persistente:** `LeadsPage` (`/crm`) é rota-layout de `LeadSheet`
  (`/crm/leads/:leadId`), mantendo a lista montada ao abrir/fechar o drawer. Use
  `src/modules/crm/rotas.js` para caminhos e retorno de foco.
- **A página legada `crm-page.jsx` não substitui** as telas de leads, importação, forecast ou
  configurações.
- **TanStack Query centralizado:** reutilize `src/modules/crm/api/`, hooks existentes e `crmKeys` em
  `src/modules/crm/query-keys.js`. Chaves fora do prefixo `lead(id)` (`atividades`, `historico`,
  `linksDeFormulario`) precisam de invalidação própria; `quadro*` e `forecast*` moram sob `leads()`.
- **Configurações por subseção (`/crm/configuracoes/:secao?`):** toda nova subseção precisa estar em
  `src/modules/crm/lib/secoes-configuracoes.js` (papel, flag, `pronta: true`) **e** no mapa
  `TELA_DA_SECAO` em `src/modules/crm/pages/configuracoes-page.jsx`.
- **Visual e padrões compartilhados:** siga [ui-and-theming.md](../../patterns/ui-and-theming.md),
  [forms-and-validation.md](../../patterns/forms-and-validation.md) (`CampoForm` + `FieldError`) e
  [loading-and-async.md](../../patterns/loading-and-async.md). Não use `rounded-none` nem
  `font-mono` em moedas, datas, contadores ou gráficos.
- **Desacoplamento com Kanban:** CRM não importa arquivos de `src/modules/kanban/`. Quando o quadro
  comercial precisa do socket, recebe via `useOutletContext()` fornecido pelo `KanbanLayout`.

## Armadilhas conhecidas

1. **Nunca calcule ou converta `null` em `0` no Forecast/Assertividade** — exiba exatamente o que a
   API devolve via `lib/forecast-vista.js` e `lib/assertividade-vista.js`.
2. **Não use `updated_at` como `key` de formulários em edição** — use um contador de versão para
   recarregar apenas quando o usuário clicar em “Carregar versão atual”.
3. **Permissão `view` (somente leitura) deve sair do payload** via `podeEditarCampo`, pois o backend
   trata até `null` enviado como tentativa de escrita (`403`).
4. **Rótulo de opções vem sempre de `/fields`** (`lib/opcoes.js`), nunca hardcoded no front.
5. **Importação retomada (`useConfirmarImportacao`):** sempre passe objeto `{ jobId, acoes }`, nunca
   apenas a string `jobId`.
