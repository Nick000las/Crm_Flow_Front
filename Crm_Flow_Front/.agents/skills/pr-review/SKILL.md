---
name: pr-review
description: Executar revisão de código, usabilidade, acessibilidade, contratos e segurança em alterações do frontend React do Flow CRM antes de finalizar uma entrega ou PR. Use para auditar diffs e buscar regressões; para criar telas novas, use new-screen.
---

# Runbook: Revisão de Código no Frontend

Use esta skill ao revisar diffs, investigar regressões ou auditar alterações em `src/`. Consulte
[decisions.md](../../references/decisions.md) para não sugerir mudanças contra decisões intencionais.

## Checklist de revisão (5 eixos)

### 1. Contratos, sessão e acesso

- Chamadas HTTP passam por `authApi` (`useAuth`/`useAdminAuth`), sem `fetch` paralelo nem tokens em
  `localStorage`.
- Arquivos `*.api.js` não importam React/UI; payloads respeitam
  [api-contracts.md](../../references/api-contracts.md) (`expectedUpdatedAt`, `scope`, `userId` →
  `user.id`, `FormData` sem boundary manual).
- Visibilidade usa `modulosVisiveis`/`podeVer`/`temFeature` (sem checagem solta no JSX); erros
  `MODULE_NOT_ENABLED`/`FEATURE_NOT_ENABLED` caem em `AcessoIndisponivel`.
- CRM não importa arquivos de `src/modules/kanban/` (nem vice-versa).

### 2. Estado, concorrência e rascunhos

- Falhas de gravação, revalidações e eventos Socket.IO preservam rascunhos (sem usar `updatedAt`
  como `key` de formulário).
- Operações de escrita têm estado próprio (`saving`, `isPending`) em vez de um `busy` global;
  erros de um modal não vazam para a página inteira.
- Leituras independentes usam `Promise.all` (sem `await` sequencial desnecessário); consultas sem
  React Query ignoram respostas obsoletas após unmount/troca de ID.
- Após gravação confirmada, falha ao recarregar não oferece reenviar a criação/exclusão.

### 3. Formulários, modais e UX

- Todo `Form` declara `noValidate`, valida com `src/lib/form-validation.js`, foca o primeiro erro
  (`focusFirstInvalidField`) e exibe `FieldError` + `ApiErrorAlert`.
- Exclusões persistidas e bloqueios usam `Button variant="destructive"` + `ConfirmationDialog`
  (nunca `window.confirm`), bloqueando fechamento durante `isPending`.
- Loading inicial usa `AsyncContent` + skeleton (`loading-skeletons.jsx`); avisos transitórios
  usam `StatusToast`.
- Atalhos de teclado respeitam `isEditableTarget`, `isComposingKeyEvent` e `hasOpenOverlay`.

### 4. Tema, acessibilidade e mobile

- Apenas tokens semânticos de `src/index.css` e controles de `src/components/ui/`; `Geist Variable`
  - `tabular-nums` (`font-mono` só em códigos técnicos).
- Funciona em modo Claro e Escuro sem sobrescrever `.dark` nem utilitários Tailwind com CSS solto.
- Botões só com ícone têm `aria-label`; linhas clicáveis têm `data-interactive="true"`; sem
  overflow horizontal de página em `320–768 px`.
- Nada de dado pessoal no monitoramento; tela nova passa no axe; `.agents/` atualizado junto.
- Novas telas principais têm `data-tour` + registro em `src/lib/tours.js` e `src/lib/tours.test.js`.

### 5. Índice, documentação e validação final

- Todo arquivo alterado/novo em `src/` tem `@file` descritivo (melhorar se estiver genérico).
- Se houve criação, renomeação ou remoção de arquivos em `src/`, `pnpm index:update` foi rodado.
- Nenhum código morto, import não utilizado ou aumento desnecessário do bundle inicial.
- Validado com `pnpm lint`, `pnpm test` (incluindo `tooling/agents-integrity.test.js`) e `pnpm build`.
