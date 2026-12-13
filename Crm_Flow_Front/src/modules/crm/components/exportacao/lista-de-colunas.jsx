/**
 * @file Checklist ordenável das colunas do export: marcar/desmarcar e subir/descer. Serve ao
 * dialog da lista de leads e à página "Exportar dados".
 */
import { ArrowDown, ArrowUp } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';

const SUBIR = -1;
const DESCER = 1;

/**
 * @param {{
 *   itens: import('../../lib/colunas-export').ItemExport[],
 *   onAlternar: (chave: string) => void,
 *   onMover: (indice: number, direcao: -1 | 1) => void,
 *   prefixo?: string,
 * }} props `prefixo` separa os ids quando há mais de uma lista na tela
 */
export function ListaDeColunas({ itens, onAlternar, onMover, prefixo = 'exportar' }) {
  return (
    <fieldset className="grid gap-1.5">
      <legend className="mb-1.5 text-sm font-medium">Colunas, na ordem da planilha</legend>
      {itens.some((item) => item.sensivel) && (
        <p className="text-xs text-muted-foreground">
          Campos sensíveis começam desmarcados. Marque só se a planilha precisar deles.
        </p>
      )}
      <ol className="max-h-72 divide-y divide-border overflow-y-auto border border-border">
        {itens.map((item, indice) => {
          const id = `${prefixo}-${item.chave}`;

          return (
            <li className="flex items-center gap-2 px-2 py-1.5" key={item.chave}>
              <Checkbox
                checked={item.marcada}
                id={id}
                onCheckedChange={() => onAlternar(item.chave)}
              />
              <label className="flex-1 text-sm" htmlFor={id}>
                {item.label}
              </label>
              <Button
                aria-label={`Subir ${item.label}`}
                disabled={indice === 0}
                onClick={() => onMover(indice, SUBIR)}
                size="icon-xs"
                type="button"
                variant="ghost"
              >
                <ArrowUp aria-hidden="true" />
              </Button>
              <Button
                aria-label={`Descer ${item.label}`}
                disabled={indice === itens.length - 1}
                onClick={() => onMover(indice, DESCER)}
                size="icon-xs"
                type="button"
                variant="ghost"
              >
                <ArrowDown aria-hidden="true" />
              </Button>
            </li>
          );
        })}
      </ol>
    </fieldset>
  );
}
