/**
 * @file Selo de uma etiqueta de conversa (S2-A07, INB-20): cor da paleta fixa, nome truncado
 * e, quando a pessoa pode, o "x" que tira a etiqueta da conversa.
 */
import { X } from 'lucide-react';

import { TextoCortado } from '@/components/texto-cortado';
import { cn } from '@/lib/utils';

import { classesDaCor } from '../lib/etiquetas';
import { TEXTOS_ETIQUETAS as T } from '../lib/etiquetas-textos';

/**
 * @param {{
 *   etiqueta: { id: string, nome: string, cor: string, ativa?: boolean },
 *   onTirar?: (() => void) | null,
 *   tirando?: boolean,
 *   className?: string,
 * }} props
 *   `onTirar`: com ele, o selo tem o botão de tirar (a etiqueta desativada também sai).
 */
export function EtiquetaChip({ etiqueta, onTirar = null, tirando = false, className }) {
  const desativada = etiqueta.ativa === false;

  return (
    <span
      className={cn(
        'inline-flex h-6 max-w-full min-w-0 items-center gap-1 rounded-full border px-2 text-xs font-medium',
        classesDaCor(etiqueta.cor).chip,
        desativada && 'border-dashed opacity-75',
        className,
      )}
      data-etiqueta-id={etiqueta.id}
      title={desativada ? `${etiqueta.nome} (${T.desativadaNaConversa})` : etiqueta.nome}
    >
      <TextoCortado className="truncate">{etiqueta.nome}</TextoCortado>
      {desativada && <span className="sr-only"> ({T.desativadaNaConversa})</span>}
      {onTirar && (
        <button
          aria-label={T.tirar(etiqueta.nome)}
          className="-mr-1 inline-flex size-5 shrink-0 items-center justify-center rounded-full outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring/60 disabled:opacity-50"
          disabled={tirando}
          onClick={onTirar}
          type="button"
        >
          <X aria-hidden="true" className="size-3" />
        </button>
      )}
    </span>
  );
}
