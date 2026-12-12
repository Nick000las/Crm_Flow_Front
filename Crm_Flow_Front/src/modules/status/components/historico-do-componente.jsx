/**
 * @file Faixa de 90 dias de um componente: uma barra por dia pintada pelo pior estado, em cinza
 * sem medição, e a disponibilidade do período.
 */
import { estadoDoComponente, formatarDia, formatarDisponibilidade } from '@/lib/status-plataforma';
import { cn } from '@/lib/utils';

/**
 * @param {{ componente: { chave: string, nome: string, disponibilidade: number | null,
 *   dias: Array<{ dia: string, disponibilidade: number | null, piorEstado: string | null }> } }} props
 */
export function HistoricoDoComponente({ componente }) {
  const dias = Array.isArray(componente.dias) ? componente.dias : [];

  return (
    <div className="grid gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium">{componente.nome}</span>
        <span className="text-xs text-muted-foreground tabular-nums">
          {formatarDisponibilidade(componente.disponibilidade)} em 90 dias
        </span>
      </div>
      <ul aria-label={`Últimos 90 dias de ${componente.nome}`} className="flex h-8 gap-px">
        {dias.map((dia) => {
          const semDados = !Number.isFinite(dia.disponibilidade);
          const estado = semDados ? null : estadoDoComponente(dia.piorEstado ?? 'operacional');
          const descricao = `${formatarDia(dia.dia)}: ${
            semDados
              ? 'sem dados'
              : `${formatarDisponibilidade(dia.disponibilidade)}, ${estado.rotulo.toLowerCase()}`
          }`;

          return (
            <li
              aria-label={descricao}
              className={cn('min-w-0.5 flex-1 rounded-[2px]', semDados ? 'bg-muted' : estado.cor)}
              key={dia.dia}
              title={descricao}
            />
          );
        })}
      </ul>
      <div className="flex justify-between text-[0.7rem] text-muted-foreground">
        <span>90 dias atrás</span>
        <span>Hoje</span>
      </div>
    </div>
  );
}
