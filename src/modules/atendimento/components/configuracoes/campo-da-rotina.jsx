/**
 * @file Campo de texto do assistente de rotina: rótulo, contador de caracteres com o limite vindo
 * do back, ajuda e erro ligados por `aria-describedby`.
 */
import { FieldError } from '@/components/field-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

import { TEXTOS_ROTINAS as T } from '../../lib/rotinas-textos';

/**
 * @param {{
 *   id: string, nome: string, rotulo: string, ajuda: string, valor: string, limite: number,
 *   erro?: string | null, longo?: boolean, onChange: (valor: string) => void,
 * }} props
 */
export function CampoDaRotina({ id, nome, rotulo, ajuda, valor, limite, erro, longo, onChange }) {
  const Controle = longo ? Textarea : Input;
  const passou = valor.length > limite;

  return (
    <div className="grid gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id}>{rotulo}</Label>
        <span
          className={cn(
            'shrink-0 text-xs tabular-nums',
            passou ? 'font-medium text-destructive' : 'text-muted-foreground',
          )}
          id={`${id}-contador`}
        >
          {T.contador(valor.length, limite)}
        </span>
      </div>
      <Controle
        aria-describedby={`${id}-ajuda ${id}-contador${erro ? ` ${id}-erro` : ''}`}
        aria-invalid={erro || passou ? true : undefined}
        className={longo ? 'field-sizing-fixed h-48 resize-none' : undefined}
        id={id}
        name={nome}
        onChange={(evento) => onChange(evento.target.value)}
        value={valor}
      />
      <p className="text-xs text-muted-foreground" id={`${id}-ajuda`}>
        {ajuda}
      </p>
      <FieldError id={`${id}-erro`} message={erro} />
    </div>
  );
}
