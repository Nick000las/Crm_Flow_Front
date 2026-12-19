/**
 * @file Confirmação para excluir uma regra de lembrete. O histórico dos envios continua (o envio
 * fica com `regraId: null`).
 */
import { ApiErrorAlert } from '@/components/api-error-alert';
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

import { useRemoverRegraLembrete } from '../../hooks/use-lembretes';

/**
 * @param {{
 *   regra: import('../../api/lembretes.api').RegraLembrete | null,
 *   onOpenChange: (open: boolean) => void,
 *   onExcluida: () => void,
 * }} props aberto enquanto houver `regra`
 */
export function ExcluirRegraDialog({ regra, onOpenChange, onExcluida }) {
  const remover = useRemoverRegraLembrete();

  function handleOpenChange(proximo) {
    if (remover.isPending) {
      return;
    }

    if (!proximo) {
      remover.reset();
    }

    onOpenChange(proximo);
  }

  function confirmar() {
    remover.mutate(regra.id, {
      onSuccess: () => {
        onOpenChange(false);
        onExcluida();
      },
    });
  }

  return (
    <AlertDialog onOpenChange={handleOpenChange} open={Boolean(regra)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir regra de lembrete</AlertDialogTitle>
          <AlertDialogDescription>
            {regra ? `"${regra.assunto}" deixa de ser enviada. ` : ''}O histórico dos envios
            continua nas tarefas.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <ApiErrorAlert
          error={remover.error}
          id="excluir-regra-erro"
          title="Não foi possível excluir"
        />

        <AlertDialogFooter>
          <AlertDialogCancel disabled={remover.isPending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            aria-busy={remover.isPending}
            disabled={remover.isPending || !regra}
            onClick={confirmar}
            variant="destructive"
          >
            {remover.isPending ? 'Excluindo…' : 'Excluir'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
