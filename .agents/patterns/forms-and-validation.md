# Pattern: Formulários, Validação e Rascunhos

## Objetivo

Oferecer envio previsível por teclado, validação acessível sem balões nativos do navegador e
proteção contra perda acidental de dados digitados.

## Quando usar

Em qualquer tela, modal, filtro ou painel com entrada de dados submetida pelo usuário.

## Invariantes

- **Use `Form` com `noValidate`:** todo formulário usa `Form` de `src/components/ui/form.jsx` (ESLint
  bloqueia `<form>` direto) e declara `noValidate` para suprimir popups HTML5 nativos.
- **Atalhos e foco no envio:** `Form` preserva Enter em campos de linha única, `Ctrl+Enter` /
  `Cmd+Enter` a partir de textareas e restaura o foco se uma requisição desabilitar o controle (sem
  roubar foco se o usuário mudou de campo). Ignore composição IME com `isComposingKeyEvent`.
- **Validação inline acessível:** valide com utilitários de `src/lib/form-validation.js`, leve o
  foco ao primeiro campo inválido via `focusFirstInvalidField` e mostre mensagens com `FieldError`
  (`src/components/field-error.jsx`) ou `CampoForm` (no CRM), ligando `aria-invalid` e
  `aria-describedby`.
- **O erro não quebra o layout:** cada campo é `relative grid min-w-0 content-start gap-1.5` (já vem
  no `CampoForm`): lado a lado, o vizinho com ajuda ou erro cresce e o campo sem erro fica parado.
  Linha com campos que podem ter erro alinha pelo topo (nunca `items-end`); botões e interruptores
  da linha ficam numa linha própria ou descem com margem fixa.
- **Mensagem só por componente:** `FieldError` no campo, `Alert`/`ApiErrorAlert` no formulário. Eles
  quebram texto longo sem espaço; `<p className="text-destructive">` solto não quebra e alarga o modal.
- **Erro geral sempre visível:** erro do servidor sem campo correspondente aparece em `Alert`; um
  diálogo que recebe erros do pai mostra também as chaves que não são de um campo dele.
- **Rótulo com destaque:** o `Label` é flex; frase com `<span>` no meio ("Digite _x_ para confirmar")
  vai dentro de um único `<span>`, senão cada pedaço vira uma coluna.
- **Campos lado a lado:** alinhe pelo topo (`items-start`/`content-start`) e deixe o `FieldError`
  na coluna do campo; não use `items-end` onde possa aparecer erro.
- **Erros de API:** exiba em `ApiErrorAlert` preservando `fields`, `requestId` e ação de recuperação.
  Mapeie erros por campo (`error.fields`) diretamente para os inputs correspondentes quando houver.
- **Preservação de rascunhos:** falha de gravação nunca limpa o formulário. Revalidações em segundo
  plano e eventos realtime não remontam o formulário nem descartam o rascunho. Confirme antes de
  descartar alterações não salvas ao fechar editores longos.
- **Após gravação confirmada:** se a API já confirmou a criação/edição e a reconsulta subsequente
  falhar, não ofereça reenviar a mutação (evitando duplicidade).
- **Login por e-mail:** use `Form submitOnEnter` e `Input enterKeyHint="go"`.

## Referência real no código

- `src/components/ui/form.jsx`
- `src/lib/form-validation.js` e `src/components/field-error.jsx`
- `src/components/api-error-alert.jsx`
- `src/modules/crm/components/campo-form.jsx` e `src/modules/crm/components/lead-sheet.jsx`

## Anti-padrões

- Entregar formulário sem testar, em 1440 e 390 px, tudo vazio e um erro longo do servidor.
- Deixar validação HTML5 nativa disparar balões do navegador (esquecer `noValidate`).
- Usar `updatedAt` vindo de polling/realtime como `key` de formulário em edição (descarta rascunho).
- Manter erros antigos animados saindo devagar: erros de campo e alertas aparecem/somem na hora.
- Confiar apenas na validação do cliente: a API continua sendo a autoridade final.
