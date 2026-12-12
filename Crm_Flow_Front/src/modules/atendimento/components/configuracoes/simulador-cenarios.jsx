/**
 * @file "Começar de um cenário" (S2-AJ06): cenários curtos por segmento (saudação, preço, objeção,
 * desconto acima do teto, fora do horário, pedido de humano). Escolher um põe a primeira mensagem do
 * cliente no campo; o dono envia e avança turno a turno. Nada é enviado nem gravado ao escolher.
 */
import { useId, useState } from 'react';
import { ListChecks } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';

import {
  cenariosDoSegmento,
  ROTULOS_DOS_SEGMENTOS,
  SEGMENTOS_DOS_CENARIOS,
} from '../../lib/simulador-cenarios';
import { TEXTOS_SIMULADOR as T } from '../../lib/simulador-textos';

/**
 * @param {{
 *   aberto: boolean,
 *   desabilitado: boolean,
 *   aoEscolher: (cenario: import('../../lib/simulador-cenarios').Cenario) => void,
 * }} props
 */
export function SimuladorCenarios({ aberto, desabilitado, aoEscolher }) {
  const id = useId();
  const [segmento, setSegmento] = useState(SEGMENTOS_DOS_CENARIOS.GERAL);
  const cenarios = cenariosDoSegmento(segmento);

  return (
    <details className="group border-b border-border bg-surface/40 px-5 py-3" open={aberto}>
      <summary className="flex min-h-8 cursor-pointer items-center gap-2 text-sm font-medium text-foreground rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
        <ListChecks aria-hidden="true" className="size-4 text-muted-foreground" />
        {T.cenarios.titulo}
      </summary>

      <div className="mt-3 grid gap-3">
        <p className="text-xs text-muted-foreground">{T.cenarios.ajuda}</p>

        <div className="grid max-w-sm gap-1.5">
          <Label htmlFor={`${id}-segmento`}>{T.cenarios.segmento}</Label>
          <NativeSelect
            id={`${id}-segmento`}
            onChange={(event) => setSegmento(event.target.value)}
            size="sm"
            value={segmento}
          >
            {Object.entries(ROTULOS_DOS_SEGMENTOS).map(([valor, rotulo]) => (
              <option key={valor} value={valor}>
                {rotulo}
              </option>
            ))}
          </NativeSelect>
        </div>

        <ul className="grid gap-2 sm:grid-cols-2">
          {cenarios.map((cenario) => (
            <li
              className="grid content-between gap-2 rounded-lg border border-border bg-card px-3 py-2.5"
              key={cenario.id}
            >
              <div className="grid gap-0.5">
                <p className="text-sm font-medium text-foreground">{cenario.titulo}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">{cenario.descricao}</p>
              </div>
              <Button
                aria-label={`${T.cenarios.usar}: ${cenario.titulo}`}
                className="justify-self-start"
                disabled={desabilitado}
                onClick={() => aoEscolher(cenario)}
                size="sm"
                type="button"
                variant="outline"
              >
                {T.cenarios.usar}
              </Button>
            </li>
          ))}
        </ul>

        <p className="text-xs text-muted-foreground">{T.cenarios.trocaAviso}</p>
      </div>
    </details>
  );
}
