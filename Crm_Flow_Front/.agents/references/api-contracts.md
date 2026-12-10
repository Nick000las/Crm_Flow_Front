# Contratos de API e Feature Flags — Flow CRM Frontend

Resumo dos contratos HTTP/Socket consumidos por `src/services/` e `src/modules/`. Use como
referência rápida ao integrar endpoints sem adivinhar payloads.

## Envelope HTTP (`src/services/api.js` e `src/services/api-error.js`)

- **Base URL:** `VITE_API_URL` (padrão local `http://localhost:3000`). Cookie enviado por padrão via
  `credentials: 'include'`; apenas rotas `/public` (em `/f/:token`) usam `credentials: 'omit'`.
- **Sucesso:** `{ statusCode, data }` — `apiRequest` desembrulha automaticamente e devolve `data`.
  Status `204` retorna `null`.
- **Erro canônico:** `{ statusCode, data: null, error: { code, message, fields?, details? }, requestId }`.
  Normalizado em `ApiError` com `{ status, code, message, fields, details, requestId, retryAfter? }`.
  - `fields`: `Record<string, string[]>` (leia primeiro erro com `getFieldError(err, 'campo')`).
  - `429`: cabeçalho `Retry-After` numérico é anexado em `err.retryAfter`.
  - `403` de contratação/rollout (`MODULE_NOT_ENABLED`, `FEATURE_NOT_ENABLED`): detectado por
    `isAccessError(err)` e exibido via `AcessoIndisponivel` (mensagens amigáveis do front).
- **Upload / Download:**
  - `authApi.upload(path, formData)`: `POST` sem fixar `Content-Type` (o navegador define o boundary).
  - `authApi.download(path, json)`: `POST` com `responseType: 'blob'`, retorna `{ blob, filename }`
    lido de `Content-Disposition` (`src/services/content-disposition.js`).

## Contratos críticos de sessão e concorrência

- **Bootstrap:** `GET /auth/session` (tenant) e `GET /auth/session?scope=admin` (master) retornam
  `200 { accessToken: null, user: null }` quando deslogado (sem disparar refresh) ou
  `{ accessToken, user }`.
- **Identificador de usuário:** o backend envia `userId`; `createAuthSession` normaliza para
  `user.id` preservando os demais campos (`nome`, `email`, `role`, `tenantId`, `mfaAtivo`,
  `modulosAtivos`, `featuresAtivas`).
- **Preferências do usuário:** `GET /auth/preferencias` retorna `{ menu: { recolhido, gruposAbertos } }`
  (padrão `false`/`[]`). `PUT /auth/preferencias` mescla parcialmente `{ menu: { recolhido?,
gruposAbertos? } }` (ao menos um campo; `gruposAbertos`: até 30 itens de 1 a 40 caracteres e a
  lista enviada SUBSTITUI a anterior) e responde `200` com as preferências completas. Erros: `400`
  (`VALIDATION_ERROR`/`INVALID_JSON`), `401`, `403`.
- **Escopo explícito:** login, ativação, MFA, refresh e logout preservam `scope` (`tenant` ou
  `admin`).
- **Concorrência otimista:** edições de lead, oportunidade e cards Kanban enviam
  `expectedUpdatedAt`. Conflito retorna `409` (com `details.atual` quando aplicável); duplicidade
  de lead retorna `409` com `DUPLICATE_WARNING` ou `DUPLICATE_BLOCKED` e `details.duplicados`.
- **Campos obrigatórios ao mover no quadro comercial:** erro com código `CAMPOS_OBRIGATORIOS` e
  `error.fields` mapeado pelo `CamposObrigatoriosDialog`.

## Catálogo de Feature Flags ativas no frontend

Consulte sempre por `temFeature(user, flag)` ou `podeVer({ feature, algumaFeature, roles, moduleKey }, user)`
em `src/lib/acesso.js`. Flag ausente na sessão = desligada.

| Flag                                | Constante / origem          | O que habilita na interface                                        |
| ----------------------------------- | --------------------------- | ------------------------------------------------------------------ |
| `crm.listas`                        | `CRM_FEATURES.LISTAS`       | Configurações › Listas (status, origem, motivos, tipos, tags)      |
| `crm.layout`                        | `CRM_FEATURES.LAYOUT`       | Configurações › Layout do lead e visualização customizada          |
| `crm.arquivo`                       | `CRM_FEATURES.ARQUIVO`      | Abas Ativos · Arquivados · Lixeira e ações de arquivo/restauro     |
| `crm.atividades`                    | `CRM_FEATURES.ATIVIDADES`   | Abas Atividades e Histórico na ficha do lead                       |
| `crm.timeline`                      | `CRM_FEATURES.TIMELINE`     | Filtros por categoria na aba Histórico                             |
| `crm.duplicidade`                   | `CRM_FEATURES.DUPLICIDADE`  | Checagem ao vivo, diálogo de duplicados e mesclagem                |
| `crm.regras`                        | `CRM_FEATURES.REGRAS`       | Regras dinâmicas de obrigatoriedade/visibilidade de campos         |
| `crm.inatividade`                   | `CRM_FEATURES.INATIVIDADE`  | Selo “Esfriando”, filtro e configurações de inatividade            |
| `crm.massa`                         | `CRM_FEATURES.MASSA`        | Edição em massa (até 200 leads) e exportação CSV/colunas extras    |
| `crm.cnpj`                          | `CRM_FEATURES.CNPJ`         | Lupa de enriquecimento por CNPJ e configurações de mapeamento      |
| `crm.distribuicao`                  | `CRM_FEATURES.DISTRIBUICAO` | Regras de distribuição, grupos e opção “Automático”                |
| `crm.permissoes`                    | `CRM_FEATURES.PERMISSOES`   | Matriz de permissões por campo (`edit` / `view` / `hidden`)        |
| `crm.assistente`                    | `CRM_FEATURES.ASSISTENTE`   | Configurações › Assistente, coluna `BOT` em permissões e autoria   |
| `crm.score`                         | `CRM_FEATURES.SCORE`        | Pontuação de leads, faixas, selo de score e recálculo              |
| `crm.lgpd`                          | `CRM_FEATURES.LGPD`         | Base legal, opt-out de marketing, privacidade e anonimização       |
| `crm.formularios`                   | `CRM_FEATURES.FORMULARIOS`  | Construtor de formulários, links, respostas, alertas e `/f/:token` |
| `crm.forecast`                      | `CRM_FEATURES.FORECAST`     | Página Forecast (`/crm/forecast`) e aba Assertividade              |
| `crm.quadro_comercial`              | Backend (`quadro.api.js`)   | Quadro comercial de pipelines no Kanban (`/kanban/pipeline/:ref`)  |
| `kanban_universal.quadros_entidade` | Backend (`quadro.api.js`)   | Exibição de quadros de entidade (pipelines) na galeria do Kanban   |
| `kanban_universal.vinculo_entidade` | `use-projetos-do-lead.js`   | Vínculo card ↔ lead (`CardVinculo` e aba Projetos no lead)         |
| `atendimento.canal_whatsapp`        | `ATENDIMENTO_FEATURES`      | Gestão de canais do WhatsApp (`/atendimento/canais`)               |
| `atendimento.ia`                    | `ATENDIMENTO_FEATURES`      | Uso mensal de IA no Atendimento (`/atendimento/uso-ia`)            |
| `atendimento.inbox`                 | `ATENDIMENTO_FEATURES`      | Caixa de entrada e socket `/atendimento` (`/atendimento/inbox`)    |
