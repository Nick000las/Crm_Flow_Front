/**
 * @file Um opt-out da pessoa como checkbox: "Não receber marketing" (LGPD, `crm.lgpd`) ou "Não
 * receber e-mails" (Negócio M6.2). Não é campo de `/fields`: vai no payload como sim/não e o back
 * carimba a data. Religar mantém a data da primeira vez.
 */
import { Checkbox } from '@/components/ui/checkbox';

import { formatarInstante } from '../lib/formatadores';

/**
 * @param {{
 *   id: string,
 *   rotulo: string,
 *   value: boolean,
 *   onChange: (marcado: boolean) => void,
 *   desde?: string | null,
 *   erro?: string | null,
 *   ajuda?: string | null,
 *   desabilitado?: boolean,
 * }} props `desde`: a data já gravada no lead (`marketing_opt_out_at` / `email_opt_out_at`)
 */
export function CampoOptOut({
  id,
  rotulo,
  value,
  onChange,
  desde,
  erro,
  ajuda = null,
  desabilitado = false,
}) {
  const ajudaId = `${id}-ajuda`;
  const erroId = `${id}-erro`;
  const data = desde ? formatarInstante(desde) : null;
  const textoAjuda = [data && `Pediu para sair em ${data}.`, ajuda].filter(Boolean).join(' ');

  return (
    <div className="grid gap-1.5">
      <label className="flex items-center gap-2 text-sm" htmlFor={id}>
        <Checkbox
          aria-describedby={
            [textoAjuda && ajudaId, erro && erroId].filter(Boolean).join(' ') || undefined
          }
          aria-invalid={erro ? true : undefined}
          checked={value}
          disabled={desabilitado}
          id={id}
          onCheckedChange={(marcado) => onChange(Boolean(marcado))}
        />
        {rotulo}
      </label>
      {textoAjuda && (
        <p className="text-xs text-muted-foreground" id={ajudaId}>
          {textoAjuda}
        </p>
      )}
      {erro && (
        <p className="text-xs text-destructive" id={erroId}>
          {erro}
        </p>
      )}
    </div>
  );
}
