/**
 * @file Histórico dos lembretes de uma tarefa, por e-mail (Negócio M6.2) e por WhatsApp (M6.3), do
 * mais novo para o mais antigo. Só busca quando o item da tarefa está aberto, e lê de novo a cada
 * abertura (o `enviado` do WhatsApp pode virar `falhou` depois).
 */
import { CheckCircle2, CircleAlert, CircleMinus, Loader2 } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { cn } from '@/lib/utils';

import { useEnviosDaAtividade } from '../../hooks/use-lembretes';
import { formatarInstante } from '../../lib/formatadores';
import { rotuloDoCanal, textoDoEnvio, TOM_DO_ENVIO } from '../../lib/lembretes';

const VISUAL_DO_TOM = Object.freeze({
  sucesso: { icone: CheckCircle2, classe: 'text-success' },
  andamento: { icone: Loader2, classe: 'text-muted-foreground' },
  neutro: { icone: CircleMinus, classe: 'text-muted-foreground' },
  falha: { icone: CircleAlert, classe: 'text-destructive' },
});

/** Rótulo curto da antecedência, sem depender das opções da configuração. */
function antecedencia(minutos) {
  if (minutos % 1440 === 0) {
    return minutos === 1440 ? '1 dia antes' : `${minutos / 1440} dias antes`;
  }

  if (minutos % 60 === 0) {
    return minutos === 60 ? '1 hora antes' : `${minutos / 60} horas antes`;
  }

  return `${minutos} minutos antes`;
}

/**
 * @param {{ leadId: string, atividadeId: string, id: string }} props `id` do contêiner, para o
 *   `aria-controls` do botão que abre
 */
export function EnviosDoLembrete({ leadId, atividadeId, id }) {
  const enviosQuery = useEnviosDaAtividade(leadId, atividadeId);

  return (
    <div className="grid gap-1.5 rounded-lg border border-border/70 bg-surface/60 p-2.5" id={id}>
      {enviosQuery.error ? (
        <ApiErrorAlert
          error={enviosQuery.error}
          id={`${id}-erro`}
          title="Não foi possível carregar os lembretes"
        />
      ) : enviosQuery.isPending ? (
        <LoadingState label="Carregando lembretes…" />
      ) : enviosQuery.data.length === 0 ? (
        <p className="text-xs text-muted-foreground">Nenhum lembrete enviado ainda.</p>
      ) : (
        <ul aria-label="Lembretes da tarefa" className="grid gap-1.5">
          {enviosQuery.data.map((envio) => {
            const visual = VISUAL_DO_TOM[TOM_DO_ENVIO[envio.estado]] ?? VISUAL_DO_TOM.neutro;
            const Icone = visual.icone;
            const quando = formatarInstante(envio.criadoEm);

            return (
              <li className="flex items-start gap-2 text-xs" key={envio.id}>
                <Icone
                  aria-hidden="true"
                  className={cn('mt-0.5 size-3.5 shrink-0', visual.classe)}
                />
                <div className="grid min-w-0 gap-0.5">
                  <p className="break-words">{textoDoEnvio(envio)}</p>
                  <p className="text-muted-foreground tabular-nums">
                    {envio.canal ? `${rotuloDoCanal(undefined, envio.canal)} · ` : ''}
                    {antecedencia(envio.antecedenciaMinutos)}
                    {envio.estado !== 'enviado' && quando ? ` · ${quando}` : ''}
                    {envio.regraId === null ? ' · regra excluída' : ''}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
