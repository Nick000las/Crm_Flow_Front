/**
 * @file Campo "Motivo" (10 a 500 caracteres) das mudanças do MASTER, com a ajuda, o contador e o erro.
 */
import { FieldError } from '@/components/field-error';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import { MOTIVO_MAX, MOTIVO_MIN } from '../lib/motivo';

/**
 * @param {{ id: string, value: string, onChange: (texto: string) => void, erro?: string | null,
 *   destino?: string } & Record<string, unknown>} props `destino`: onde o motivo fica
 */
export function CampoDoMotivo({ id, value, onChange, erro, destino, ...textarea }) {
  const ajudaId = `${id}-ajuda`;
  const erroId = `${id}-erro`;
  const tamanho = value.trim().length;

  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>Motivo</Label>
      <Textarea
        {...textarea}
        aria-describedby={`${ajudaId}${erro ? ` ${erroId}` : ''}`}
        aria-invalid={erro ? true : undefined}
        id={id}
        maxLength={MOTIVO_MAX + 50}
        onChange={(event) => onChange(event.target.value)}
        value={value}
      />
      <div className="flex justify-between gap-3 text-xs text-muted-foreground" id={ajudaId}>
        <span>
          De {MOTIVO_MIN} a {MOTIVO_MAX} caracteres. {destino}
        </span>
        <span className={tamanho > MOTIVO_MAX ? 'text-destructive tabular-nums' : 'tabular-nums'}>
          {tamanho}/{MOTIVO_MAX}
        </span>
      </div>
      <FieldError id={erroId} message={erro} />
    </div>
  );
}
