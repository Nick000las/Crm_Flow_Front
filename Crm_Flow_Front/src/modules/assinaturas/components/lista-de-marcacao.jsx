/**
 * @file Grupo de caixas de marcação com legenda, ajuda e erro (módulos e formas de pagamento).
 */
import { useId } from 'react';

import { FieldError } from '@/components/field-error';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

/**
 * @param {{ legenda: string, ajuda?: string, erro?: string | null, marcados: string[],
 *   opcoes: { valor: string, rotulo: string }[], onAlternar: (valor: string, marcado: boolean) => void }} props
 */
export function ListaDeMarcacao({ legenda, ajuda, erro, opcoes, marcados, onAlternar }) {
  const id = useId();

  return (
    <fieldset aria-describedby={erro ? `${id}-erro` : undefined} className="grid gap-2">
      <legend className="mb-1.5 text-sm font-medium">{legenda}</legend>
      <div className="flex flex-wrap gap-x-5 gap-y-2.5">
        {opcoes.map(({ valor, rotulo }) => (
          <div className="flex items-center gap-2" key={valor}>
            <Checkbox
              aria-invalid={erro ? true : undefined}
              checked={marcados.includes(valor)}
              id={`${id}-${valor}`}
              onCheckedChange={(marcado) => onAlternar(valor, marcado)}
            />
            <Label className="font-normal" htmlFor={`${id}-${valor}`}>
              {rotulo}
            </Label>
          </div>
        ))}
      </div>
      {ajuda && <p className="text-xs text-muted-foreground">{ajuda}</p>}
      <FieldError id={`${id}-erro`} message={erro} />
    </fieldset>
  );
}
