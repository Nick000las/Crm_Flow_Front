# Entre módulos e com o back

O que o código não mostra e quebra sem erro no lint.

## Entre módulos

- Importe de outro módulo só API, hook, chave de cache, rota, constante ou peça feita para isso (ex.: `SeloPontuacao`).
- O CRM não importa o Kanban: conversa por URL e pelo socket do `Outlet`, porque cada módulo é contratado à parte. O Kanban ainda importa `useEsperou` e `ROTAS_CRM` do CRM; não aumente isso.
- Ação que muda dado de outro módulo invalida as chaves dele.
- A ficha do lead abre por cima da tela de quem chama (`baseDoLead`), sem desmontá-la.
- Recurso de módulo não contratado some sem erro.

## Respostas do back

- O cliente devolve só o `data`; 204 vira `null`; erro vira `ApiError` com `code`, `fields`, `details`, `requestId` e `retryAfter`.
- `MODULE_NOT_ENABLED` e `FEATURE_NOT_ENABLED`: `AcessoIndisponivel`, não alerta de erro.
- `CAMPOS_OBRIGATORIOS`: peça os campos de `error.fields`.
- `JANELA_FECHADA`: passou das 24 h do WhatsApp; ofereça template.
- 409: versão antiga ou recusa de regra; leia `code` e `details.motivo`.
- 429: use `retryAfter`; não tente sozinho. Erro 4xx nunca é repetido.
- O back guarda flags por 30 s: mudança no MASTER demora a aparecer.

## O que existe nos dois repositórios

Mude os dois na mesma entrega:

- `src/modules/crm/constants.js` e as flags em `constants.js` de cada módulo.
- `src/modules/crm/lib/regras.js` com `src/modules/crm/lib/regras.casos.json`.
- `src/lib/origem-whatsapp.js`.
- Motivos de rejeição em `src/modules/atendimento/lib/aprovacoes.js`.

## Endereços que o back guarda

- Notificação, e-mail e link antigo usam `/crm/leads/:id`, `/crm/oportunidades/:id`, `/kanban?quadro=` e `/kanban/pipeline/…`: nunca apague a rota, redirecione.

## Decisões que parecem erro

- Formulário público e agendamento público não consultam a sessão, para o visitante não mandar cookie da empresa.
- Confirmação usa `<dialog>` nativo por causa do editor do Kanban: [janelas](../patterns/dialogos.md).
- Previsão mostra "sem dado" no lugar de zero, para não distorcer a decisão.
- Não há consulta periódica no Kanban; só as notificações recarregam a cada minuto.
