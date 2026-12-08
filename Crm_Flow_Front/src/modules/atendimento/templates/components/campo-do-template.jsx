/**
 * @file Rótulo, controle, ajuda e erro de um campo do editor de templates, ligados por
 * `aria-describedby`.
 */
import { useId } from 'react';

import { FieldError } from '@/components/field-error';
import { Label } from '@/components/ui/label';

/** `children` recebe os atributos de acessibilidade do controle. */
export function CampoDoTemplate({ label, extra, ajuda, erro, children }) {
  const id = useId();
  const ajudaId = `${id}-ajuda`;
  const erroId = `${id}-erro`;
  const describedBy = [ajuda ? ajudaId : null, erro ? erroId : null].filter(Boolean).join(' ');

  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id}>{label}</Label>
        {extra}
      </div>
      {children({
        id,
        'aria-describedby': describedBy || undefined,
        'aria-invalid': erro ? true : undefined,
      })}
      {ajuda && (
        <p className="text-xs text-muted-foreground" id={ajudaId}>
          {ajuda}
        </p>
      )}
      <FieldError id={erroId} message={erro} />
    </div>
  );
}
