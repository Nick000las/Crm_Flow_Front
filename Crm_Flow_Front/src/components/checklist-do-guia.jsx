/**
 * @file Lista do guia de configuração (M3): score, itens com estado e peso efetivo, obrigatórios
 * e conclusão. A mesma lista serve à página do DONO (com ação) e à aba do painel (só leitura).
 */
import { CheckCircle2, Circle, MinusCircle } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { descreverConclusao, itemDoGuia } from '@/lib/onboarding';
import { cn } from '@/lib/utils';

function BarraDoScore({ score }) {
  const valor = Math.max(0, Math.min(100, Number(score) || 0));

  return (
    <div className="grid gap-2">
      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-semibold tabular-nums">{valor}%</span>
        <span className="text-sm text-muted-foreground">da configuração concluída</span>
      </div>
      <div
        aria-label="Progresso do guia"
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={valor}
        className="h-2 overflow-hidden rounded-full bg-muted"
        role="progressbar"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-(--motion-duration-standard)"
          style={{ width: `${valor}%` }}
        />
      </div>
    </div>
  );
}

const ICONE_DO_ESTADO = {
  feito: { Icone: CheckCircle2, classe: 'text-success', rotulo: 'Feito' },
  pendente: { Icone: Circle, classe: 'text-muted-foreground', rotulo: 'Pendente' },
  nao_se_aplica: {
    Icone: MinusCircle,
    classe: 'text-muted-foreground/60',
    rotulo: 'Não contratado',
  },
};

function pontos(n) {
  return `${n} ${n === 1 ? 'ponto' : 'pontos'}`;
}

/**
 * @param {{
 *   guia: { itens: Array<{ chave: string, obrigatorio: boolean, pesoEfetivo: number, estado: string }>,
 *     score: number, conclusao?: object | null },
 *   destacar?: readonly string[],
 *   renderAcao?: (item: object) => import('react').ReactNode,
 * }} props
 */
export function ChecklistDoGuia({ guia, destacar = [], renderAcao }) {
  const itens = Array.isArray(guia?.itens) ? guia.itens : [];
  const conclusao = descreverConclusao(guia?.conclusao);

  return (
    <div className="grid gap-5">
      <BarraDoScore score={guia?.score} />
      {conclusao && <p className="text-sm text-muted-foreground">{conclusao}</p>}

      <ul className="@container grid overflow-hidden rounded-xl border border-border bg-card">
        {itens.map((item) => {
          const info = itemDoGuia(item.chave);
          const estado = ICONE_DO_ESTADO[item.estado] ?? ICONE_DO_ESTADO.pendente;
          const naoSeAplica = item.estado === 'nao_se_aplica';
          const destacado = destacar.includes(item.chave);
          const { Icone } = estado;

          return (
            <li
              className={cn(
                'flex flex-wrap items-start gap-x-3 gap-y-2 border-b border-border px-4 py-3 last:border-b-0 @2xl:flex-nowrap',
                naoSeAplica && 'opacity-60',
                destacado && 'bg-warning/10 ring-2 ring-warning/60 ring-inset',
              )}
              key={item.chave}
            >
              <Icone aria-hidden="true" className={cn('mt-0.5 size-5 shrink-0', estado.classe)} />
              <div className="grid min-w-0 flex-1 gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium">{info.rotulo}</span>
                  <span className="sr-only">: {estado.rotulo}</span>
                  {item.obrigatorio && <Badge variant="warning">Obrigatório</Badge>}
                  {naoSeAplica && <Badge variant="outline">Não contratado</Badge>}
                </div>
                {info.descricao && (
                  <p className="text-xs text-muted-foreground">{info.descricao}</p>
                )}
              </div>
              {/* Com a lista estreita, abaixo do texto e alinhado a ele: o recuo é o ícone mais o espaço. */}
              <div className="flex basis-full flex-wrap items-center gap-x-3 gap-y-1 pl-8 empty:hidden @2xl:shrink-0 @2xl:basis-auto @2xl:pl-0">
                {!naoSeAplica && (
                  <span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                    vale {pontos(item.pesoEfetivo ?? 0)}
                  </span>
                )}
                {renderAcao?.(item)}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
