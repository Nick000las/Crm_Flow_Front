/**
 * @file Barra semântica de uso de cota (armazenamento e uso mensal de IA) com alertas
 * acessíveis para os patamares de 80% e 100%.
 */
import { CircleAlert, TriangleAlert } from 'lucide-react';

import { larguraDaBarra, nivelDoUso } from '@/lib/uso-da-cota';
import { cn } from '@/lib/utils';

const BARRA_POR_NIVEL = Object.freeze({
  normal: 'bg-primary',
  aviso: 'bg-warning',
  cheio: 'bg-destructive',
});

/**
 * Barra de uso de uma cota (armazenamento, IA do mês) com o aviso de 80% e o
 * alerta de 100% logo abaixo. Nunca só cor: ícone e texto sempre juntos.
 *
 * @param {{
 *   percentual: number | null | undefined,
 *   ariaLabel: string,
 *   ariaValueText: string,
 *   aviso: string,
 *   alerta: string | null,
 * }} props `alerta` nulo = sem caixa no nível cheio
 */
export function BarraDeUso({ percentual, ariaLabel, ariaValueText, aviso, alerta }) {
  const nivel = nivelDoUso(percentual);
  const largura = larguraDaBarra(percentual);

  return (
    <>
      <div
        aria-label={ariaLabel}
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={largura}
        aria-valuetext={ariaValueText}
        className="h-2.5 w-full overflow-hidden rounded-full bg-muted"
        role="progressbar"
      >
        <div
          className={cn(
            'flow-cresce h-full rounded-full transition-[width] duration-(--motion-duration-standard)',
            BARRA_POR_NIVEL[nivel],
          )}
          style={{ width: `${largura}%` }}
        />
      </div>

      {nivel === 'aviso' && (
        <div
          className="flow-aparece flex items-start gap-3 rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-warning-foreground dark:text-warning"
          role="status"
        >
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p className="font-medium">{aviso}</p>
        </div>
      )}
      {nivel === 'cheio' && alerta && (
        <div
          className="flow-aparece flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p className="font-medium">{alerta}</p>
        </div>
      )}
    </>
  );
}
