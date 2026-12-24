/**
 * @file Oportunidades excluídas da pessoa. Montada só ao abrir, então só aí busca. Não existe
 * "excluir de vez" pela tela.
 */
import { RotateCcw } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { ListaQueAbre } from '@/components/motion/lista-que-abre';
import { ItemRecolhivel } from '@/components/motion/recolhivel';
import { Surge } from '@/components/motion/surge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

import { useAcaoDaOportunidade, useLixeiraDeOportunidades } from '../../hooks/use-oportunidades';

/**
 * Oportunidades excluídas da pessoa. Montada só ao abrir, então só aí busca.
 * Não existe "excluir de vez" pela tela.
 *
 * @param {{
 *   leadId: string,
 *   pipelines: import('../../api/pipelines.api').Pipeline[],
 *   podeRestaurar: boolean,
 *   onRestaurada: () => void,
 * }} props
 */
export function LixeiraOportunidades({ leadId, pipelines, podeRestaurar, onRestaurada }) {
  const lixeiraQuery = useLixeiraDeOportunidades(leadId);
  const acao = useAcaoDaOportunidade(leadId);
  const itens = lixeiraQuery.data ?? [];
  const pronta = !lixeiraQuery.isPending && !lixeiraQuery.error;

  return (
    <div>
      <Surge gap={0} visivel={Boolean(lixeiraQuery.error)}>
        <ApiErrorAlert error={lixeiraQuery.error} id="oportunidades-lixeira-erro" />
      </Surge>
      <Surge gap={0} visivel={lixeiraQuery.isPending}>
        <div aria-busy="true">
          <LoadingState somenteLeitor label="Carregando lixeira…" />
          <Skeleton className="h-10" />
        </div>
      </Surge>
      <Surge gap={0} visivel={pronta && itens.length === 0}>
        <p className="text-sm text-muted-foreground">A lixeira está vazia.</p>
      </Surge>
      <Surge className="flex flex-col gap-2" gap={0} visivel={pronta && itens.length > 0}>
        <Surge gap={2} primeiro visivel={Boolean(acao.error)}>
          <ApiErrorAlert
            error={acao.error}
            id="oportunidades-restaurar-erro"
            title="Não foi possível restaurar"
          />
        </Surge>
        <ListaQueAbre className="-mb-2" ordem={itens.map((item) => item.id)}>
          {itens.map((oportunidade) => {
            const pipeline = pipelines.find((item) => item.id === oportunidade.pipelineId);
            const titulo = oportunidade.titulo || (pipeline?.nome ?? 'Funil removido');

            return (
              <ItemRecolhivel
                as="li"
                className="pb-2"
                data-item-animado={oportunidade.id}
                key={oportunidade.id}
              >
                <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm">
                  <span className="min-w-0 break-words">{titulo}</span>
                  {podeRestaurar && (
                    <Button
                      aria-label={`Restaurar ${titulo}`}
                      disabled={acao.isPending}
                      onClick={() =>
                        acao.mutate(
                          { id: oportunidade.id, acao: 'restaurar' },
                          { onSuccess: onRestaurada },
                        )
                      }
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      <RotateCcw aria-hidden="true" />
                      Restaurar
                    </Button>
                  )}
                </div>
              </ItemRecolhivel>
            );
          })}
        </ListaQueAbre>
      </Surge>
    </div>
  );
}
