/**
 * @file Atalhos de cenário da conversa de teste (S2-AJ06): situações comuns numa linha ("Experimente:
 * Saudação · Preço…"), com as frases do tipo de negócio escolhido. Escolher um põe a primeira mensagem do
 * cliente no campo; nada é enviado nem gravado ao escolher.
 */
import { useId, useState } from 'react';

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
 *   desabilitado: boolean,
 *   aoEscolher: (cenario: import('../../lib/simulador-cenarios').Cenario) => void,
 *   acoes?: import('react').ReactNode,
 * }} props `acoes`: botões da conversa, na ponta da linha do tipo de negócio.
 */
export function SimuladorCenarios({ desabilitado, aoEscolher, acoes }) {
  const idSegmento = useId();
  const [segmento, setSegmento] = useState(SEGMENTOS_DOS_CENARIOS.GERAL);

  return (
    <div className="grid gap-2 border-b border-border bg-surface/60 px-5 py-2.5">
      <div className="flex items-center justify-between gap-3">
        <Label className="shrink-0 text-xs text-muted-foreground" htmlFor={idSegmento}>
          {T.cenarios.segmento}
        </Label>
        <NativeSelect
          id={idSegmento}
          onChange={(event) => setSegmento(event.target.value)}
          size="sm"
          value={segmento}
          wrapperClassName="max-w-52 min-w-0 flex-1"
        >
          {Object.entries(ROTULOS_DOS_SEGMENTOS).map(([valor, rotulo]) => (
            <option key={valor} value={valor}>
              {rotulo}
            </option>
          ))}
        </NativeSelect>
        {acoes && <div className="ml-auto">{acoes}</div>}
      </div>
      <div
        aria-label={T.cenarios.titulo}
        className="flex min-w-0 flex-wrap items-center gap-1.5"
        role="group"
      >
        <span className="text-xs font-medium text-muted-foreground">{T.cenarios.experimente}</span>
        {cenariosDoSegmento(segmento).map((cenario) => (
          <Button
            aria-label={`${T.cenarios.usar}: ${cenario.titulo}`}
            disabled={desabilitado}
            key={cenario.id}
            onClick={() => aoEscolher(cenario)}
            size="xs"
            title={cenario.descricao}
            type="button"
            variant="outline"
          >
            {cenario.titulo}
          </Button>
        ))}
      </div>
    </div>
  );
}
