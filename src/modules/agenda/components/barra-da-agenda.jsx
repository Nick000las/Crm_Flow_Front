/**
 * @file A barra de controles da agenda (S2-B03): navegação por data (hoje, anterior, próximo e
 * ir para uma data), visão de dia ou semana, filtro por recurso, "mostrar cancelados" e o resumo
 * dos atalhos de teclado.
 */
import { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Keyboard, ListFilter } from 'lucide-react';

import { SelectSimples } from '@/components/select-simples';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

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
  // No celular o filtro e os cancelados ficam recolhidos, para a agenda aparecer na primeira tela.
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);
  const filtrosAtivos = Number(Boolean(recursoId)) + Number(comCanceladas);
  // Só o celular esconde: no desktop os filtros já estão na tela e não repetem a entrada.
  const recolhido = filtrosAbertos
    ? 'max-sm:animate-[flow-aparece_var(--motion-duration-fast)_var(--motion-ease-standard)_backwards]'
    : 'max-sm:hidden';

  return (
    <div className="grid gap-3" data-barra-da-agenda="">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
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

        <div>
          <Label className="sr-only" htmlFor="agenda-ir-para-data">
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
          className="flex h-8 rounded-lg border border-border p-0.5 pointer-coarse:h-auto"
          role="group"
        >
          {[
            [VISOES.DIA, T.visaoDia],
            [VISOES.SEMANA, T.visaoSemana],
          ].map(([valor, rotulo]) => (
            <button
              aria-pressed={visao === valor}
              className={cn(
                'h-full rounded-md px-3 text-xs pointer-coarse:h-11 font-medium outline-none transition-colors duration-(--motion-duration-fast) focus-visible:ring-3 focus-visible:ring-ring/50',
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

        <Button
          aria-expanded={filtrosAbertos}
          className="sm:hidden"
          onClick={() => setFiltrosAbertos((abertos) => !abertos)}
          size="sm"
          type="button"
          variant="outline"
        >
          <ListFilter aria-hidden="true" />
          {T.filtros}
          {filtrosAtivos > 0 && ` (${filtrosAtivos})`}
        </Button>

        <div className={cn('min-w-44', recolhido)}>
          <Label className="sr-only" htmlFor="agenda-recurso">
            {T.recurso}
          </Label>
          <SelectSimples
            id="agenda-recurso"
            onChange={onRecurso}
            opcoes={recursos.map((recurso) => ({ valor: recurso.id, rotulo: recurso.nome }))}
            placeholder={T.todosRecursos}
            size="sm"
            value={recursoId}
            vazio={visao === VISOES.SEMANA ? undefined : T.todosRecursos}
          />
        </div>

        <div className={cn('flex items-center gap-2', recolhido)}>
          <Checkbox
            checked={comCanceladas}
            id="agenda-canceladas"
            onCheckedChange={(marcado) => onCanceladas(Boolean(marcado))}
          />
          <Label
            className="text-sm font-normal pointer-coarse:min-h-11"
            htmlFor="agenda-canceladas"
          >
            {T.mostrarCanceladas}
          </Label>
        </div>

        <details
          className="relative ml-auto hidden text-xs text-muted-foreground md:block"
          data-atalhos-da-agenda=""
          onBlur={(evento) => {
            if (!evento.currentTarget.contains(evento.relatedTarget)) {
              evento.currentTarget.open = false;
            }
          }}
          onKeyDown={(evento) => {
            if (evento.key === 'Escape') {
              evento.currentTarget.open = false;
            }
          }}
        >
          <summary className="inline-flex cursor-pointer items-center gap-1.5 rounded-md outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50">
            <Keyboard aria-hidden="true" className="size-3.5" />
            {T.atalhos.titulo}
          </summary>
          <div
            className="flow-aparece absolute top-full right-0 z-40 mt-2 grid w-96 gap-1.5 rounded-lg border border-border bg-popover p-3 shadow-md outline-none"
            tabIndex={-1}
          >
            <p>{T.atalhos.ajuda}</p>
            <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
              {T.atalhos.lista.map(([tecla, descricao]) => (
                <div className="flex items-center gap-2" key={tecla}>
                  <dt>
                    <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-2xs text-foreground">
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
    </div>
  );
}
