/**
 * @file O bloco de uma reserva na grade da agenda (S2-B03): botão com a cor do estado, foco
 * visível, rótulo completo para o leitor de tela e atalhos R (remarcar) e C (cancelar) com o foco
 * nele. O arraste é iniciado por quem monta a grade; o clique abre o detalhe.
 */
import { cn } from '@/lib/utils';

import { TEXTOS_AGENDA as T } from '../lib/agenda-textos';
import {
  classesDoEstado,
  faixaDeHoras,
  rotuloDaReserva,
  textoDoEstado,
} from '../lib/reserva-visual';

/**
 * @param {{
 *   bloco: ReturnType<typeof import('../lib/grade').blocosDaColuna>[number],
 *   fuso: string,
 *   tabIndex: number,
 *   arrastavel: boolean,
 *   arrastando: boolean,
 *   onAbrir: (reserva: object) => void,
 *   onFoco: (id: string) => void,
 *   onTecla: (evento: import('react').KeyboardEvent, reserva: object) => void,
 *   onPonteiro: (evento: import('react').PointerEvent, reserva: object) => void,
 * }} props
 */
export function BlocoDaReserva({
  bloco,
  fuso,
  tabIndex,
  arrastavel,
  arrastando,
  onAbrir,
  onFoco,
  onTecla,
  onPonteiro,
}) {
  const { reserva, topo, altura, coluna, colunas } = bloco;
  const largura = 100 / colunas;

  return (
    <button
      aria-label={rotuloDaReserva(reserva, fuso)}
      className={cn(
        'absolute z-10 flex min-w-0 flex-col items-start overflow-hidden rounded-md border px-1.5 py-0.5 text-left text-xs leading-tight shadow-xs outline-none focus-visible:z-20 focus-visible:ring-3 focus-visible:ring-ring/60',
        classesDoEstado(reserva),
        arrastavel && 'cursor-grab',
        arrastando && 'opacity-40',
      )}
      data-estado={reserva.estado}
      data-reserva-id={reserva.id}
      onClick={() => onAbrir(reserva)}
      onFocus={() => onFoco(reserva.id)}
      onKeyDown={(evento) => onTecla(evento, reserva)}
      onPointerDown={(evento) => onPonteiro(evento, reserva)}
      style={{
        top: `${topo}%`,
        height: `${altura}%`,
        left: `calc(${coluna * largura}% + 2px)`,
        width: `calc(${largura}% - 4px)`,
      }}
      tabIndex={tabIndex}
      title={arrastavel ? T.moverDialogo.arrastar : undefined}
      type="button"
    >
      <span className="w-full truncate font-semibold">{reserva.pessoaNome || T.semNome}</span>
      <span className="w-full truncate text-[0.6875rem] opacity-80">
        {faixaDeHoras(reserva, fuso)}
        {reserva.servicoNome ? ` · ${reserva.servicoNome}` : ''}
      </span>
      <span className="w-full truncate text-[0.625rem] font-medium uppercase opacity-70">
        {textoDoEstado(reserva)}
      </span>
    </button>
  );
}
