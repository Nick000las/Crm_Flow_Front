/**
 * @file Uma etapa na seção "Etapas do funil" (S2-A09): interruptor "Parar o bot ao entrar",
 * seletor "Rotina preferida", selo de Ganho/Perdido e os avisos da própria linha.
 */
import { useId } from 'react';
import { TriangleAlert } from 'lucide-react';

import { FieldError } from '@/components/field-error';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { SelectSimples } from '@/modules/crm/components/select-simples';

import { seloDaCategoria } from '../../lib/gatilhos-de-etapa';
import { TEXTOS_GATILHOS as T } from '../../lib/gatilhos-de-etapa-textos';

/**
 * @param {{
 *   funil: import('../../api/gatilhos-de-etapa.api').FunilDoGatilho,
 *   etapa: import('../../api/gatilhos-de-etapa.api').EtapaDoGatilho,
 *   valor: { pararBot: boolean, rotinaId: string | null },
 *   opcoes: { valor: string, rotulo: string }[],
 *   erro?: string,
 *   somenteLeitura?: boolean,
 *   onAlterar: (campo: 'pararBot' | 'rotinaId', valor: boolean | string | null) => void,
 * }} props
 */
export function LinhaDeEtapa({ funil, etapa, valor, opcoes, erro, somenteLeitura, onAlterar }) {
  const id = useId();
  const selo = seloDaCategoria(etapa.categoria);
  const semRotinas = opcoes.length === 0;

  return (
    <li className="grid min-w-0 gap-2 px-5 py-4" data-etapa={etapa.chave}>
      <div className="grid min-w-0 gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,15rem)] md:items-center">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-medium">{etapa.nome}</span>
          {selo && <Badge variant={selo.variante}>{selo.rotulo}</Badge>}
        </div>

        <div className="flex items-center gap-2.5">
          <Switch
            aria-labelledby={`${id}-parar-rotulo ${id}-contexto`}
            checked={valor.pararBot}
            disabled={somenteLeitura}
            id={`${id}-parar`}
            onCheckedChange={(ligado) => onAlterar('pararBot', ligado)}
          />
          <Label className="text-sm" htmlFor={`${id}-parar`} id={`${id}-parar-rotulo`}>
            {T.pararBot}
          </Label>
          <span className="sr-only" id={`${id}-contexto`}>
            {T.contextoDaEtapa(etapa.nome, funil.nome)}
          </span>
        </div>

        <div className="grid min-w-0 gap-1">
          <SelectSimples
            aria-describedby={semRotinas ? `${id}-sem-rotinas` : undefined}
            aria-label={T.rotuloRotina(etapa.nome, funil.nome)}
            disabled={somenteLeitura || semRotinas}
            id={`${id}-rotina`}
            onChange={(escolhida) => onAlterar('rotinaId', escolhida || null)}
            opcoes={opcoes}
            value={valor.rotinaId ?? ''}
            vazio={T.nenhuma}
          />
          {semRotinas && (
            <p className="text-xs text-muted-foreground" id={`${id}-sem-rotinas`}>
              {T.semRotinas}
            </p>
          )}
        </div>
      </div>

      {etapa.rotinaIndisponivel && (
        <p className="flex items-start gap-1.5 text-xs text-warning" role="note">
          <TriangleAlert aria-hidden="true" className="mt-px size-3.5 shrink-0" />
          <span>{T.rotinaIndisponivel}</span>
        </p>
      )}
      <FieldError id={`${id}-erro`} message={erro} />
    </li>
  );
}
