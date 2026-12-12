/**
 * @file Campo numérico de pontos da pontuação (S2-E06): rótulo, explicação opcional e o erro do
 * campo (da tela ou do back) ligados ao campo por `aria-describedby`. O `id` segue o caminho do
 * corpo (`pontuacao-pesos-base`), para a tela levar o foco ao primeiro erro.
 */
import { FieldError } from '@/components/field-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

import { idDoCampoDePontuacao } from '../../lib/pontuacao';

/**
 * @param {{
 *   caminho: string,
 *   rotulo: string,
 *   ajuda?: string,
 *   valor: string,
 *   erro?: string | null,
 *   desabilitado?: boolean,
 *   onChange: (valor: string) => void,
 *   empilhado?: boolean,  rótulo em cima do campo, para duas colunas lado a lado
 * }} props
 */
export function CampoDePontos({
  caminho,
  rotulo,
  ajuda,
  valor,
  erro,
  desabilitado,
  onChange,
  empilhado = false,
}) {
  const id = idDoCampoDePontuacao(caminho);

  return (
    <div
      className={cn(
        'grid min-w-0 gap-1.5',
        !empilhado && 'sm:grid-cols-[minmax(0,1fr)_6rem] sm:items-start sm:gap-4',
      )}
    >
      <div className="grid min-w-0 gap-0.5">
        <Label htmlFor={id}>{rotulo}</Label>
        {ajuda && (
          <p className="text-xs break-words text-muted-foreground" id={`${id}-ajuda`}>
            {ajuda}
          </p>
        )}
      </div>
      <div className="grid gap-1">
        <Input
          aria-describedby={[ajuda && `${id}-ajuda`, erro && `${id}-erro`]
            .filter(Boolean)
            .join(' ')}
          aria-invalid={erro ? true : undefined}
          className="w-24 tabular-nums"
          disabled={desabilitado}
          id={id}
          inputMode="numeric"
          onChange={(event) => onChange(event.target.value)}
          type="text"
          value={valor}
        />
        <FieldError id={`${id}-erro`} message={erro} />
      </div>
    </div>
  );
}
