/**
 * @file 409 `DUPLICATE_WARNING` ao lançar pagamento: lista os pagamentos com o mesmo vencimento
 * e valor e deixa o MASTER lançar mesmo assim (reenvio com `ignorarDuplicados`).
 */
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { textoDeCentavos } from '@/lib/dinheiro';

import { duplicadosDoErro, formatarData, getFormaLabel } from '../lib/pagamentos';

/**
 * @param {{
 *   erro: import('@/services/api-error').ApiError | null,
 *   salvando: boolean,
 *   onFechar: () => void,
 *   onLancarMesmoAssim: () => void,
 * }} props aberto enquanto houver `erro`
 */
export function PagamentoDuplicadoDialog({ erro, salvando, onFechar, onLancarMesmoAssim }) {
  const duplicados = duplicadosDoErro(erro);

  return (
    <AlertDialog onOpenChange={(aberto) => !aberto && !salvando && onFechar()} open={Boolean(erro)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Este pagamento pode já ter sido lançado</AlertDialogTitle>
          <AlertDialogDescription>
            Já existe pagamento com o mesmo vencimento e valor. Confira antes de lançar de novo.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {duplicados.length > 0 && (
          <ul className="rounded-lg border border-border" aria-label="Pagamentos já lançados">
            {duplicados.map((pagamento) => (
              <li
                className="grid gap-0.5 border-b border-border px-3 py-2 text-sm last:border-b-0"
                key={pagamento.id}
              >
                <span className="font-medium tabular-nums">
                  {textoDeCentavos(pagamento.valorCentavos)} · {getFormaLabel(pagamento.forma)}
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  Vencimento {formatarData(pagamento.vencimento)} · Pago em{' '}
                  {formatarData(pagamento.pagoEm)}
                </span>
                {pagamento.observacao && (
                  <span className="text-xs text-muted-foreground">{pagamento.observacao}</span>
                )}
              </li>
            ))}
          </ul>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={salvando}>Voltar ao formulário</AlertDialogCancel>
          <Button
            aria-busy={salvando}
            disabled={salvando}
            loading={salvando}
            loadingText="Lançando…"
            onClick={onLancarMesmoAssim}
          >
            Lançar mesmo assim
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
