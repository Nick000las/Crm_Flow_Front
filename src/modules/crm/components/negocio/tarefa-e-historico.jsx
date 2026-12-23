/**
 * @file A próxima tarefa e o histórico recente da pessoa no painel do negócio (S2-013).
 */
import { CalendarClock } from 'lucide-react';

import { cn } from '@/lib/utils';

import { formatarInstante } from '../../lib/formatadores';
import { tituloDoEvento } from '../../lib/historico';
import { entradasDoHistorico, legendaDoHistorico, resumoDaTarefa } from '../../lib/painel-negocio';

/** @param {{ tarefa: import('../../lib/painel-negocio').ProximaTarefa | null }} props */
export function ProximaTarefa({ tarefa }) {
  const resumo = resumoDaTarefa(tarefa);

  return (
    <section aria-labelledby="painel-tarefa" className="grid gap-2">
      <h3 className="text-sm font-semibold" id="painel-tarefa">
        Próxima tarefa
      </h3>
      {resumo ? (
        <p className="flex items-start gap-2 text-sm">
          <CalendarClock
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          />
          <span className="min-w-0">
            <span className="break-words font-medium">{resumo.titulo}</span>
            <span
              className={cn(
                'block text-xs tabular-nums text-muted-foreground',
                resumo.atrasada && 'text-destructive',
              )}
            >
              {resumo.quando}
              {resumo.atrasada && ' · atrasada'}
            </span>
          </span>
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">Nenhuma tarefa em aberto.</p>
      )}
    </section>
  );
}

/** @param {{ historico: { vinculado: boolean, itens: import('../../lib/historico').EventoLead[] } | undefined }} props */
export function HistoricoRecente({ historico }) {
  const entradas = entradasDoHistorico(historico);

  return (
    <section aria-labelledby="painel-historico" className="grid gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold" id="painel-historico">
          Histórico recente
        </h3>
        <span className="text-xs text-muted-foreground">{legendaDoHistorico(historico)}</span>
      </div>
      {entradas.length > 0 && (
        <ul className="grid gap-1.5">
          {entradas.map((evento) => (
            <li className="flex items-baseline justify-between gap-3 text-sm" key={evento.id}>
              <span className="min-w-0 break-words">{tituloDoEvento(evento).titulo}</span>
              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                {formatarInstante(evento.criadoEm)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
