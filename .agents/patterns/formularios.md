# Formulários e validação

## Regras

- Use `Form` com `noValidate`; ele já cuida de Enter, Ctrl+Enter e do foco após o envio.
- Valide com `src/lib/form-validation.js` e leve o foco ao primeiro erro com `focusFirstInvalidField`.
- Mostre erro de campo com `FieldError` (no CRM, `CampoForm`), ligado por `aria-invalid` e `aria-describedby`.
- Mostre erro do servidor junto do campo (`error.fields`); o que não tem campo vai em `ApiErrorAlert`.
- Diálogo que recebe erros do pai mostra também as chaves que não são de um campo dele.
- Falha ao salvar nunca limpa o que foi digitado; releitura e tempo real também não.
- Confirme antes de descartar mudança não salva em editor longo.
- Se a gravação deu certo e só a releitura falhou, não ofereça enviar de novo.

Erro sem quebrar o layout:

- Cada campo é `relative grid min-w-0 content-start gap-1.5`.
- Linha de campos alinha pelo topo, nunca por `items-end`; botões ficam numa linha própria.
- Não use `<p className="text-destructive">` solto: ele não quebra texto longo e alarga o modal.
- Erro aparece só com opacidade e some na hora.

## Exemplar

- Campo com ajuda e erro: `src/modules/crm/components/campo-form.jsx`
- Diálogo completo: `src/modules/admin/components/create-tenant-dialog.jsx`
- Login por e-mail: `Form submitOnEnter` e `Input enterKeyHint="go"`

## Armadilhas

- Nunca use `updatedAt` como `key` do formulário: a releitura remonta e apaga o rascunho. Para recarregar a pedido, use um contador próprio.
- `Label` é flex: frase com `<span>` no meio vai dentro de um único `<span>`.
- Enter durante composição de acento não envia: use `isComposingKeyEvent`.

## Validar

- Em 1440 e 390 px, envie tudo vazio e depois com um erro longo do servidor: nada sai do lugar.
