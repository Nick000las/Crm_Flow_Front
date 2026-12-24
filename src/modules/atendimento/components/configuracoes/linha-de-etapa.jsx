/**
 * @file Uma etapa na seção "Etapas do funil" (S2-A09): interruptor "Parar o bot",
 * seletor "Rotina preferida", selo de Ganho/Perdido e os avisos da própria linha.
 */
import { useId } from 'react';
import { TriangleAlert } from 'lucide-react';

import { FieldError } from '@/components/field-error';
import { Recolhivel } from '@/components/motion/recolhivel';
import { TextoCortado } from '@/components/texto-cortado';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { SelectSimples } from '@/modules/crm/components/select-simples';

import {
  COLUNAS_COM_ROTINA,
  COLUNAS_SEM_ROTINA,
  seloDaCategoria,
} from '../../lib/gatilhos-de-etapa';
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
      <div
        className={cn(
          'grid min-w-0 gap-3 md:items-center',
          semRotinas ? COLUNAS_SEM_ROTINA : COLUNAS_COM_ROTINA,
        )}
      >
        <div className="flex min-w-0 items-center gap-2">
          <TextoCortado className="truncate text-sm font-medium">{etapa.nome}</TextoCortado>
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
          <Label className="text-sm md:sr-only" htmlFor={`${id}-parar`} id={`${id}-parar-rotulo`}>
            {T.pararBot}
          </Label>
          <span className="sr-only" id={`${id}-contexto`}>
            {T.contextoDaEtapa(etapa.nome, funil.nome)}
          </span>
        </div>

        {!semRotinas && (
          <div className="grid min-w-0 gap-1">
            <span aria-hidden="true" className="text-xs text-muted-foreground md:hidden">
              {T.rotinaPreferida}
            </span>
            <SelectSimples
              aria-label={T.rotuloRotina(etapa.nome, funil.nome)}
              disabled={somenteLeitura}
              id={`${id}-rotina`}
              onChange={(escolhida) => onAlterar('rotinaId', escolhida || null)}
              opcoes={opcoes}
              value={valor.rotinaId ?? ''}
              vazio={T.nenhuma}
            />
          </div>
        )}
      </div>

      <Recolhivel aberto={Boolean(etapa.rotinaIndisponivel)}>
        <p className="flex items-start gap-1.5 text-xs text-warning" role="note">
          <TriangleAlert aria-hidden="true" className="mt-px size-3.5 shrink-0" />
          <span>{T.rotinaIndisponivel}</span>
        </p>
      </Recolhivel>
      <FieldError id={`${id}-erro`} message={erro} />
    </li>
  );
}
