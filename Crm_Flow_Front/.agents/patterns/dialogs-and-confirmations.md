# Pattern: Modais, Painéis Laterais e Confirmações

## Objetivo

Garantir hierarquia de foco, encerramento seguro, confirmações explícitas para ações destrutivas e
transições suaves sem travar cliques ou desmontar o DOM antes da hora.

## Quando usar

Em qualquer `Dialog`, `Sheet`, `AlertDialog`, `NativeDialog` ou ação destrutiva/irreversível.

## Invariantes

- **Confirmações destrutivas com `ConfirmationDialog`:** exclusões persistidas (quadros, colunas,
  cards, comentários, leads, filtros salvos), sair da conta (`AppShell`/`AdminShell`), bloquear
  tenant (`Suspender`/`Cancelar`) e arquivamento com impacto usam `ConfirmationDialog` — nunca
  `window.confirm`, `alert` ou `prompt` (bloqueados pelo ESLint).
- **Anatomia da confirmação:**
  - Identifique o recurso pelo nome e explique alcance, cascatas e irreversibilidade (ou onde
    recuperar, no caso de arquivamento).
  - Ação inicial: “Cancelar”; ação destrutiva com rótulo explícito (ex.: “Excluir quadro”).
  - Abra a confirmação **antes** da mutação. Cancelar ou `Escape` não faz requisição.
  - Durante envio, bloqueie novo clique e fechamento; em erro, mostre-o dentro do modal preservando
    o contexto para nova tentativa.
- **Top layer para modais aninhados:** `ConfirmationDialog` usa `<dialog>` nativo por portal na top
  layer, funcionando sobre o `CardEditor` (que também usa `<dialog>`). Não troque por portal comum
  que fique atrás do editor.
- **Exclusão de tenant:** mantém o modal especializado `DeleteTenantDialog` com confirmação digitada
  do subdomínio.
- **Itens em rascunho:** remover item ainda não persistido (ex.: etiqueta ou item de checklist novo)
  dispensa modal de confirmação.
- **Ciclo de abertura/fechamento:**
  - Modais Base UI usam `data-starting-style` / `data-ending-style` centralizados em CSS (nunca
    misturar com `animate-in`/`animate-out`).
  - Rotas que montam `Sheet`/`Dialog` já com `open=true` usam `useDialogOpenTransition` (ignorando
    o fechamento inicial técnico e navegando só após a saída pedida pelo usuário).
  - Diálogos nativos usam `NativeDialog` envolvidos por `ModalPresence`; `Escape` fecha apenas o
    diálogo do topo (`cancel` não propaga). Bloqueie novos envios durante a saída.
- **Formulário longo com `DialogoComRascunho`:** no lugar do `Dialog`, com `useRascunhoDoDialogo(valores,
salvando)` no formulário. Fechar com algo preenchido pede confirmação e, durante o envio, não fecha.
  Depois de salvar, feche pelo `open`.
- **Altura, largura e responsividade:** o `DialogContent` ocupa a tela no celular
  (`telaCheia={false}` desliga) e o `DialogFooter` fica sempre à vista. Não passe `max-h` em `vh` nem
  `overflow-y-auto`: a base já limita em `dvh` e rola por dentro. Painéis laterais (`SheetContent`) escolhem largura pela prop `size` (`sm`, `default`,
  `lg`, `xl`), com classes utilitárias simples (sem prefixo `data-[side=*]:` em largura) para
  permitir override limpo via `className`. Abas com `TabsList variant="line"` mantêm alinhamento
  `justify-start` para nunca cortar itens em rolagem horizontal.

## Referência real no código

- `src/components/confirmation-dialog.jsx`
- `src/components/dialogo-com-rascunho.jsx`, `src/hooks/use-rascunho-do-dialogo.js`
- `src/components/ui/native-dialog.jsx`, `src/components/motion/modal-presence.jsx`
- `src/components/ui/dialog.jsx`, `src/components/ui/sheet.jsx`
- `src/hooks/use-dialog-open-transition.js`
- `src/modules/admin/components/delete-tenant-dialog.jsx`

## Anti-padrões

- Fechar modal/dialog durante `isPending` por `Escape` ou clique no backdrop.
- Confundir arquivar (reversível) com excluir (permanente) no texto ou variante do botão.
- Misturar `animate-in`/`animate-out` com `data-starting-style`/`data-ending-style`.
