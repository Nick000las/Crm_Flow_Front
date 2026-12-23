/**
 * @file A barra de controles da agenda (S2-B03): navegação por data (hoje, anterior, próximo e
 * ir para uma data), visão de dia ou semana, filtro por recurso, "mostrar cancelados" e o resumo
 * dos atalhos de teclado.
 */
import { CalendarDays, ChevronLeft, ChevronRight, Keyboard } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { SelectSimples } from '@/modules/crm/components/select-simples';

import { TEXTOS_AGENDA as T } from '../lib/agenda-textos';
import { VISOES } from '../lib/calendario';

/**
 * @param {{
 *   visao: 'dia' | 'semana',
 *   data: string,
 *   recursoId: string,
 *   recursos: { id: string, nome: string }[],
 *   comCanceladas: boolean,
 *   onVisao: (visao: 'dia' | 'semana') => void,
 *   onData: (data: string) => void,
 *   onHoje: () => void,
 *   onAnterior: () => void,
 *   onProximo: () => void,
 *   onRecurso: (id: string) => void,
 *   onCanceladas: (ligado: boolean) => void,
 * }} props
 */
export function BarraDaAgenda({
  visao,
  data,
  recursoId,
  recursos,
  comCanceladas,
  onVisao,
  onData,
  onHoje,
  onAnterior,
  onProximo,
  onRecurso,
  onCanceladas,
}) {
  return (
    <div className="grid gap-3" data-barra-da-agenda="">
      <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
        <div className="flex items-center gap-1" role="group" aria-label="Navegar no tempo">
          <Button
            aria-label={T.anterior}
            onClick={onAnterior}
            size="icon-sm"
            type="button"
            variant="outline"
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <Button onClick={onHoje} size="sm" type="button" variant="outline">
            {T.hoje}
          </Button>
          <Button
            aria-label={T.proximo}
            onClick={onProximo}
            size="icon-sm"
            type="button"
            variant="outline"
          >
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>

        <div className="grid gap-1">
          <Label className="text-xs text-muted-foreground" htmlFor="agenda-ir-para-data">
            {T.irParaData}
          </Label>
          <Input
            id="agenda-ir-para-data"
            onChange={(evento) => {
              if (evento.target.value) {
                onData(evento.target.value);
              }
            }}
            size="sm"
            startIcon={CalendarDays}
            type="date"
            value={data}
          />
        </div>

        <div
          aria-label={T.visaoLabel}
          className="flex rounded-lg border border-border p-0.5"
          role="group"
        >
          {[
            [VISOES.DIA, T.visaoDia],
            [VISOES.SEMANA, T.visaoSemana],
          ].map(([valor, rotulo]) => (
            <button
              aria-pressed={visao === valor}
              className={cn(
                'h-7 rounded-md px-3 text-xs font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                visao === valor ? 'bg-primary text-primary-foreground' : 'hover:bg-accent',
              )}
              key={valor}
              onClick={() => onVisao(valor)}
              type="button"
            >
              {rotulo}
            </button>
          ))}
        </div>

        <div className="grid min-w-44 gap-1">
          <Label className="text-xs text-muted-foreground" htmlFor="agenda-recurso">
            {T.recurso}
          </Label>
          <SelectSimples
            id="agenda-recurso"
            onChange={onRecurso}
            opcoes={recursos.map((recurso) => ({ valor: recurso.id, rotulo: recurso.nome }))}
            placeholder={T.todosRecursos}
            value={recursoId}
            vazio={visao === VISOES.SEMANA ? undefined : T.todosRecursos}
          />
        </div>

        <div className="flex items-center gap-2 pb-1.5">
          <Checkbox
            checked={comCanceladas}
            id="agenda-canceladas"
            onCheckedChange={(marcado) => onCanceladas(Boolean(marcado))}
          />
          <Label className="text-sm font-normal" htmlFor="agenda-canceladas">
            {T.mostrarCanceladas}
          </Label>
        </div>
      </div>

      <details
        className="group hidden text-xs text-muted-foreground md:block"
        data-atalhos-da-agenda=""
      >
        <summary className="inline-flex cursor-pointer items-center gap-1.5 rounded-md outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <Keyboard aria-hidden="true" className="size-3.5" />
          {T.atalhos.titulo}
        </summary>
        <div className="mt-2 grid gap-1.5 rounded-lg border border-border bg-surface/60 p-3">
          <p>{T.atalhos.ajuda}</p>
          <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
            {T.atalhos.lista.map(([tecla, descricao]) => (
              <div className="flex items-center gap-2" key={tecla}>
                <dt>
                  <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[0.6875rem] text-foreground">
                    {tecla}
                  </kbd>
                </dt>
                <dd>{descricao}</dd>
              </div>
            ))}
          </dl>
        </div>
      </details>
    </div>
  );
}
