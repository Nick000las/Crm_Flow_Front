# Janelas, painéis e confirmações

## Regras

- Confirme com `ConfirmationDialog` toda exclusão salva, bloqueio, saída da conta e arquivamento com impacto.
- O que não apaga nem bloqueia também usa `ConfirmationDialog`, com `confirmVariant="default"` e `pendingLabel` próprio.
- Diga o nome do item, o que vai junto e se dá para desfazer.
- Abra a confirmação antes da gravação; Cancelar e Esc não fazem requisição.
- Durante o envio, bloqueie novo clique e fechamento; em erro, mostre dentro da janela.
- Item que ainda não foi salvo sai sem confirmação.
- Controle a janela por `open` e mantenha-a montada até sair.
- Envolva `ConfirmationDialog` e outros `NativeDialog` em `ModalPresence` sempre montado.
- Janela do Base UI montada só quando aberta usa `useMontadoAteSair`.
- Rota que já monta a janela aberta usa `useDialogOpenTransition` e navega só depois da saída.
- Escolha a largura do `SheetContent` pela prop `size`.
- Em janela alta, título e botões ficam à vista: `DialogHeader` e `DialogFooter` já se prendem às bordas do `DialogContent`. Em `NativeDialog`, use `sticky` (`board-settings-form.jsx`).
- Janela com área de rolagem própria entre o título e os botões usa `<DialogContent rolagemPropria>`.

## Exemplar

- Confirmação: `src/components/confirmation-dialog.jsx`
- Confirmação digitada: `src/modules/admin/components/delete-tenant-dialog.jsx`
- Conteúdo parado na saída: `src/components/ui/congela-ao-fechar.jsx`

## Armadilhas

- `ConfirmationDialog` é `<dialog>` nativo na camada do topo porque o editor de card do Kanban também é: um portal comum ficaria atrás dele.
- Não use `{item && <DialogContent>}` nem troque o `key` ao fechar: a janela some ou pula.
- Conteúdo que muda por estado interno volta ao rótulo inicial na saída: use `CongelaNoFechamento`.
- Não misture `animate-in` e `animate-out` com `data-starting-style` e `data-ending-style`.
- Evento do portal sobe pela árvore React: o envio de uma janela própria usa `stopPropagation`.
- O pai direto do `DialogFooter` é `flex flex-col`, nunca `grid`: na grade, e dentro de `overflow-hidden`, o rodapé não se prende.
- Coluna com rolagem aninhada na janela repete `[@media(max-height:500px)]:flex-none`.

## Validar

- Cancelar não grava; confirmar grava uma vez; erro permite tentar de novo; o foco volta a quem abriu.
