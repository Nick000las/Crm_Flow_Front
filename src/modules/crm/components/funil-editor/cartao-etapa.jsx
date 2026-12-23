/**
 * @file Cartão de uma etapa na aba Etapas: nome (renomeia em linha), categoria, probabilidade, dias
 * para esfriar, negócios em uso e as ações editar e desativar/reativar. Ganho e perdido não têm
 * puxador nem desativar.
 */
import { useState } from 'react';
import { Pencil } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

import { ROTULOS_CATEGORIA } from '../../constants';
import { ehEtapaFinal, podeDesativarEtapa } from '../../lib/etapas-funil';
import { textoDeEsfriar } from '../../lib/funil-editor';
import { comPorcento } from '../../lib/probabilidade';
import { BotaoIcone } from '../botao-icone';
import { OpcaoBadge } from '../opcao-badge';
import { PuxadorOrdem } from '../ordenavel/puxador-ordem';

/**
 * Nome da etapa: botão que vira campo. Enter ou sair do campo salva; Esc cancela.
 *
 * @param {{
 *   etapa: import('../../lib/etapas-funil').Etapa,
 *   podeEditar: boolean,
 *   onRenomear: (etapa: import('../../lib/etapas-funil').Etapa, texto: string) => void,
 * }} props
 */
function NomeEditavel({ etapa, podeEditar, onRenomear }) {
  const [texto, setTexto] = useState(null);

  if (!podeEditar) {
    return <OpcaoBadge opcao={etapa} />;
  }

  if (texto === null) {
    return (
      <button
        aria-label={`Renomear etapa ${etapa.label}`}
        className="min-w-0 cursor-text text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        onClick={() => setTexto(etapa.label)}
        title="Clique para renomear"
        type="button"
      >
        <OpcaoBadge opcao={etapa} />
      </button>
    );
  }

  function concluir() {
    onRenomear(etapa, texto);
    setTexto(null);
  }

  return (
    <Input
      aria-label={`Nome da etapa ${etapa.label}`}
      autoFocus
      className="h-8"
      onBlur={concluir}
      onChange={(event) => setTexto(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          concluir();
        } else if (event.key === 'Escape') {
          event.stopPropagation();
          setTexto(null);
        }
      }}
      value={texto}
    />
  );
}

/**
 * @param {{
 *   etapa: import('../../lib/etapas-funil').Etapa,
 *   podeEditar: boolean,
 *   ocupado: boolean,
 *   puxador?: Record<string, unknown>,
 *   editando: boolean,
 *   onRenomear: (etapa: import('../../lib/etapas-funil').Etapa, texto: string) => void,
 *   onEditar: (etapa: import('../../lib/etapas-funil').Etapa) => void,
 *   onAlternarAtivo: (etapa: import('../../lib/etapas-funil').Etapa) => void,
 * }} props `puxador`: props de `useLinhaOrdenavel`; ausente em ganho e perdido (fixos no fim)
 */
export function CartaoEtapa({
  etapa,
  podeEditar,
  ocupado,
  puxador,
  editando,
  onRenomear,
  onEditar,
  onAlternarAtivo,
}) {
  const esfria = textoDeEsfriar(etapa.staleDays);
  const final = ehEtapaFinal(etapa);

  return (
    <Card
      className={cn(
        'w-56 gap-2 p-3',
        !etapa.ativo && 'bg-muted/40',
        editando && 'ring-2 ring-ring',
      )}
      layout="plain"
    >
      <div className="flex items-center gap-1">
        {puxador && podeEditar && <PuxadorOrdem rotulo={etapa.label} {...puxador} />}
        <div className="min-w-0 flex-1">
          <NomeEditavel etapa={etapa} onRenomear={onRenomear} podeEditar={podeEditar && !ocupado} />
        </div>
        {podeEditar && (
          <BotaoIcone
            disabled={ocupado}
            icone={Pencil}
            onClick={() => onEditar(etapa)}
            rotulo={`Editar etapa ${etapa.label}`}
          />
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        {ROTULOS_CATEGORIA[etapa.category] ?? '—'}
        {typeof etapa.probabilidadePadrao === 'number' && (
          <>
            {' · '}
            <span className="tabular-nums">{comPorcento(etapa.probabilidadePadrao)}</span>
          </>
        )}
        {esfria && (
          <>
            {' · '}
            <span className="tabular-nums">{esfria}</span>
          </>
        )}
      </p>

      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="tabular-nums">
          {etapa.usos > 0
            ? `${etapa.usos.toLocaleString('pt-BR')} ${etapa.usos === 1 ? 'negócio' : 'negócios'}`
            : 'Sem negócios'}
        </span>
        {podeEditar && podeDesativarEtapa(etapa) && (
          <Button
            aria-label={`${etapa.ativo ? 'Desativar' : 'Reativar'} etapa ${etapa.label}`}
            disabled={ocupado}
            onClick={() => onAlternarAtivo(etapa)}
            size="xs"
            variant="ghost"
          >
            {etapa.ativo ? 'Desativar' : 'Reativar'}
          </Button>
        )}
        {final && <span>Fixa no fim</span>}
      </div>
    </Card>
  );
}
