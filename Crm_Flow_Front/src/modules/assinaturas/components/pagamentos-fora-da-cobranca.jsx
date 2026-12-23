/**
 * @file O que o cliente pagou no Asaas e não está em nenhuma cobrança (M9.3): a próxima, paga antes, ou a
 * sobra, que o DONO devolve inteira.
 */
import { useState } from 'react';
import { CircleCheck, TriangleAlert } from 'lucide-react';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { devolverPagamento } from '../api/assinaturas.api';
import { useAcaoDaAssinatura } from '../hooks/use-assinaturas';
import { descreverForaDaCobranca, textosDaDevolucao } from '../lib/asaas';

/** @param {{ assinatura: any, podeDevolver: boolean, onAviso: (aviso: string) => void }} props */
export function PagamentosForaDaCobranca({ assinatura, podeDevolver, onAviso }) {
  const [devolvendo, setDevolvendo] = useState(null);
  const devolver = useAcaoDaAssinatura(assinatura.id, devolverPagamento);
  const pagamentos = assinatura.pagamentosForaDaCobranca ?? [];
  const textos = devolvendo && textosDaDevolucao(devolvendo);

  return (
    <>
      {pagamentos.length > 0 && (
        <ul aria-label="Pagamentos fora da cobrança" className="grid gap-2">
          {pagamentos.map((pagamento) => {
            const { id, sobra, devolucaoPedida } = pagamento;
            const { titulo, detalhe } = descreverForaDaCobranca(pagamento);
            const Icone = sobra ? TriangleAlert : CircleCheck;

            return (
              <li
                className={cn(
                  'flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm',
                  sobra ? 'border-warning/25 bg-warning/15' : 'border-border bg-surface/60',
                )}
                key={id}
              >
                <div className="flex min-w-0 flex-1 basis-60 items-start gap-2">
                  <Icone aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-medium">{titulo}</p>
                    <p>{detalhe}</p>
                  </div>
                </div>
                {devolucaoPedida ? (
                  <p className="font-medium">Devolução em andamento</p>
                ) : (
                  sobra &&
                  podeDevolver && (
                    <Button
                      onClick={() => setDevolvendo(pagamento)}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      Devolver
                    </Button>
                  )
                )}
              </li>
            );
          })}
        </ul>
      )}
      {devolvendo && (
        <ConfirmationDialog
          cancelLabel="Voltar"
          confirmLabel={textos.confirmar}
          description={textos.texto}
          onClose={() => setDevolvendo(null)}
          onConfirm={async () => {
            await devolver.mutateAsync(devolvendo.id);
            onAviso(textos.aviso);
          }}
          pendingLabel="Devolvendo…"
          title={textos.titulo}
        />
      )}
    </>
  );
}
