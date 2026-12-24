/**
 * @file Excluir um item do catálogo, com confirmação. Apaga de vez; para só tirar do Assistente,
 * desative.
 */
import { ApiErrorAlert } from '@/components/api-error-alert';
import { Surge } from '@/components/motion/surge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

import { useExcluirItem } from '../../hooks/use-catalogo';

/**
 * @param {{
 *   item: { id: string, nome: string } | null,
 *   onOpenChange: (open: boolean) => void,
 *   onExcluido: (nome: string) => void,
 * }} props aberto enquanto houver `item`
 */
export function ExcluirItemDialog({ item, onOpenChange, onExcluido }) {
  const excluir = useExcluirItem();

  function handleOpenChange(proximo) {
    if (excluir.isPending) {
      return;
    }

    if (!proximo) {
      excluir.reset();
    }

    onOpenChange(proximo);
  }

  function confirmar() {
    excluir.mutate(
      { id: item.id },
      {
        onSuccess: () => {
          onOpenChange(false);
          onExcluido(item.nome);
        },
      },
    );
  }

  return (
    <AlertDialog onOpenChange={handleOpenChange} open={Boolean(item)}>
      <AlertDialogContent className="flex flex-col">
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir item</AlertDialogTitle>
          <AlertDialogDescription>
            {item ? `"${item.nome}" sai do catálogo de vez. ` : ''}
            Para só tirar do Assistente e manter o cadastro, desative em vez de excluir.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <Surge gap={4} visivel={Boolean(excluir.error)}>
          <ApiErrorAlert
            error={excluir.error}
            id="excluir-item-erro"
            title="Não foi possível excluir"
          />
        </Surge>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={excluir.isPending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            aria-busy={excluir.isPending}
            disabled={excluir.isPending || !item}
            onClick={confirmar}
            variant="destructive"
          >
            {excluir.isPending ? 'Excluindo…' : 'Excluir'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
