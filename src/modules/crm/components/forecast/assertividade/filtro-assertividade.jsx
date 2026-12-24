/**
 * @file Período da assertividade (só meses fechados). O pai valida (`erros`) e dá o último mês
 * fechado em `max`.
 */
import { useId } from 'react';

import { FieldError } from '@/components/field-error';
import { Surge } from '@/components/motion/surge';
import { Input } from '@/components/ui/input';

import { MolduraDosFiltros } from '../moldura-dos-filtros';

const ROTULO = 'meta-label text-muted-foreground';

function Campo({ rotulo, erro, children, id }) {
  return (
    <div className="flex flex-col w-full min-w-0 gap-1.5 sm:w-44">
      <label className={ROTULO} htmlFor={id}>
        {rotulo}
      </label>
      {children}
      <Surge gap={1.5} visivel={Boolean(erro)}>
        <FieldError id={`${id}-erro`} message={erro} />
      </Surge>
    </div>
  );
}

/**
 * Período da assertividade (só meses fechados). O pai valida (`erros`) e dá o
 * último mês fechado em `max`.
 *
 * @param {{
 *   de: string,
 *   ate: string,
 *   max?: string,
 *   erros?: { de?: string, ate?: string },
 *   onPeriodo: (periodo: { de: string, ate: string }) => void,
 * }} props
 */
export function FiltroAssertividade({ de, ate, max, erros = {}, onPeriodo }) {
  const base = useId();
  const ids = { de: `${base}-de`, ate: `${base}-ate` };

  return (
    <MolduraDosFiltros comErro={Boolean(erros.de || erros.ate)}>
      <div className="flex flex-wrap items-start gap-3">
        <Campo erro={erros.de} id={ids.de} rotulo="De">
          <Input
            aria-describedby={erros.de ? `${ids.de}-erro` : undefined}
            aria-invalid={Boolean(erros.de)}

            id={ids.de}
            max={max}
            onChange={(event) => onPeriodo({ de: event.target.value, ate })}
            type="month"
            value={de}
          />
        </Campo>
        <Campo erro={erros.ate} id={ids.ate} rotulo="Até">
          <Input
            aria-describedby={erros.ate ? `${ids.ate}-erro` : undefined}
            aria-invalid={Boolean(erros.ate)}

            id={ids.ate}
            max={max}
            onChange={(event) => onPeriodo({ de, ate: event.target.value })}
            type="month"
            value={ate}
          />
        </Campo>
      </div>
    </MolduraDosFiltros>
  );
}
