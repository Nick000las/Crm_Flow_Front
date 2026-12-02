# Pattern: UI, Controles Compartilhados e Temas

## Objetivo

Manter consistência visual, semântica e de acessibilidade entre CRM, Kanban, Administração e
Configurações nos temas Claro e Escuro.

## Quando usar

Sempre que criar ou estilizar páginas, cards, botões, inputs, tabelas, badges ou ajustes de tema.

## Invariantes

- **Controles de formulário:** use sempre `Input`, `Textarea`, `Select`/`SelectSimples`,
  `NativeSelect`, `Checkbox` e `Radio` de `src/components/ui/`. Escolha o `size` (`sm` 32 px,
  `default` 36 px, `lg` 44 px) centralizado em `control-styles.js`. Buscas usam
  `Input startIcon={Search}`; uploads usam `Input type="file"`.
- **Contratos nativos preservados:** `NativeSelect` mantém `<option>`, `onChange(event)`, `name`,
  `ref` e `multiple`; `Select` (Base UI) mantém `onValueChange(value)`; `Checkbox` usa `checked` e
  `onCheckedChange(boolean)`; `Radio` preserva `onChange(event)`, `name` e setas.
- **Cards e botões:** use `Card` (`layout="plain"` quando precisar de layout próprio; `as="article"`,
  `"section"`, `"li"` ou `"fieldset"` para semântica) e `Button`. Ao renderizar `Link`/`<a>` via
  `render` no `Button` Base UI, passe `nativeButton={false}`. Ações de exclusão usam
  `variant="destructive"` desde o gatilho (ou `kb-button-danger` em trechos legados do Kanban).
  `buttonVariants()` já resolve conflitos de classe (via `cn`), então links e gatilhos de menu com
  aparência de botão herdam a mesma borda e o mesmo hover do `Button`. Ações ocasionais de uma tela
  ficam num menu "Mais"; o cabeçalho mostra só as ações diárias e a principal.
- **Layout e cabeçalhos:** áreas autenticadas usam toda a largura disponível após o shell (sem
  `max-w-*` centralizando o conteúdo). `PageHeader` mantém `eyebrow` em `text-muted-foreground`,
  sem fundo colorido. Áreas cujo uso não é evidente usam `SectionIntro` (título + descrição visível;
  ajuda essencial nunca depende só de tooltip/hover).
- **Tabelas e matrizes:** cabeçalhos seguem `TableHead`, células têm padding simétrico. Matrizes
  com `Checkbox` centralizam via contêiner `flex` (não `text-center`). Linhas clicáveis fora de
  botão/link expõem `data-interactive="true"` para exibir `cursor: pointer`.
- **Tokens e tema:** use tokens semânticos de `src/index.css` (`background`, `surface`,
  `surface-elevated`, `border`, `border-strong`, `primary`, `destructive`, `success`, `warning`,
  `info`). Ajustes exclusivos do modo claro ficam em `src/styles/light-theme.css` sob
  `:root:not(.dark)` usando `theme-page-header`, `theme-card`, `theme-data-toolbar`,
  `theme-data-table`. Apenas `flow-crm:theme` vai para `localStorage`.
- **Tipografia e idioma:** rótulos em português com `Geist Variable` (`font-sans`) e `tabular-nums`
  em números/moedas/datas. Use `font-mono` **apenas** para códigos técnicos (OTP, `requestId`,
  chaves de API, subdomínios de confirmação).

## Referência real no código

- `src/index.css` e `src/styles/light-theme.css`
- `src/components/ui/control-styles.js`, `src/components/ui/components.test.js`
- `src/components/page-header.jsx`, `src/components/section-intro.jsx`, `src/components/empty-state.jsx`

## Anti-padrões

- Recriar borda/fundo/raio de card ou input com classes copiadas por módulo.
- Sobrescrever `input`, `select`, `textarea` ou `button` por seletor genérico em CSS de módulo.
- Usar `rounded-none` em controles/modais ou `font-mono` para valores monetários e datas.
- Transformar cores de etiqueta/status em novas variantes de botão.
