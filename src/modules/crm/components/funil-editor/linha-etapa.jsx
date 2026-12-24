/**
 * @file Uma etapa na aba Etapas, em uma linha: posição, nome (renomeia em linha), o que ela vale,
 * negócios em uso, editar e o menu. O painel de edição abre logo abaixo. Ganho e perdido não têm
 * puxador nem menu.
 */
import { useState } from 'react';
import { MoreHorizontal, Pencil } from 'lucide-react';

import { Recolhivel } from '@/components/motion/recolhivel';
import { TextoCortado } from '@/components/texto-cortado';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { marcadorPrecisaContorno } from '@/lib/contraste';
import { cn } from '@/lib/utils';

import { ehEtapaFinal, podeDesativarEtapa } from '../../lib/etapas-funil';
import { textoDeEsfriar } from '../../lib/funil-editor';
import { comPorcento } from '../../lib/probabilidade';
import { BotaoIcone } from '../botao-icone';
import { PuxadorOrdem } from '../ordenavel/puxador-ordem';

const COR_POR_CATEGORIA = Object.freeze({ ganho: 'bg-success', perdido: 'bg-destructive' });

const contagem = (total) =>
  total > 0
    ? `${total.toLocaleString('pt-BR')} ${total === 1 ? 'negócio' : 'negócios'}`
    : 'Sem negócios';

/** A cor da etapa no quadro. */
export function CorDaEtapa({ etapa }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'size-2.5 shrink-0 rounded-full',
        !etapa.color && (COR_POR_CATEGORIA[etapa.category] ?? 'bg-muted-foreground/40'),
        marcadorPrecisaContorno(etapa.color) && 'outline outline-1 outline-foreground/40',
      )}
      style={etapa.color ? { backgroundColor: etapa.color } : undefined}
    />
  );
}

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
    return <TextoCortado className="truncate text-sm font-medium">{etapa.label}</TextoCortado>;
  }

  if (texto === null) {
    return (
      <button
        aria-label={`Renomear etapa ${etapa.label}`}
        className="flex max-w-full min-w-0 cursor-text rounded-sm text-left outline-none hover:underline hover:decoration-dotted hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring/50"
        onClick={() => setTexto(etapa.label)}
        title="Clique para renomear"
        type="button"
      >
        <TextoCortado className="truncate text-sm font-medium">{etapa.label}</TextoCortado>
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
      className="h-8 max-w-72"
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

function MenuDaEtapa({ etapa, ocupado, onAlternarAtivo, onInserir }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Mais ações da etapa ${etapa.label}`}
        className={cn(buttonVariants({ variant: 'ghost', size: 'icon-sm' }), 'alvo-de-toque')}
        disabled={ocupado}
        title="Mais ações"
      >
        <MoreHorizontal aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onClick={onInserir}>Inserir etapa abaixo</DropdownMenuItem>
        {podeDesativarEtapa(etapa) && (
          <DropdownMenuItem onClick={() => onAlternarAtivo(etapa)}>
            {etapa.ativo ? 'Desativar' : 'Reativar'}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * @param {{
 *   etapa: import('../../lib/etapas-funil').Etapa,
 *   podeEditar: boolean,
 *   ocupado: boolean,
 *   posicao?: number,
 *   puxador?: Record<string, unknown>,
 *   editando: boolean,
 *   painel: import('react').ReactNode,
 *   onRenomear: (etapa: import('../../lib/etapas-funil').Etapa, texto: string) => void,
 *   onEditar: (etapa: import('../../lib/etapas-funil').Etapa) => void,
 *   onAlternarAtivo: (etapa: import('../../lib/etapas-funil').Etapa) => void,
 *   onInserir?: () => void,
 * }} props `puxador` e `onInserir`: ausentes em ganho e perdido (fixos no fim); `painel`: a edição,
 *   aberta com `editando`
 */
export function LinhaEtapa({
  etapa,
  podeEditar,
  ocupado,
  posicao,
  puxador,
  editando,
  painel,
  onRenomear,
  onEditar,
  onAlternarAtivo,
  onInserir,
}) {
  const detalhes = [
    ehEtapaFinal(etapa) && 'Fixa no fim',
    typeof etapa.probabilidadePadrao === 'number' && comPorcento(etapa.probabilidadePadrao),
    textoDeEsfriar(etapa.staleDays),
  ].filter(Boolean);

  return (
    <>
      <div className="flex min-h-14 items-center gap-2 px-2 py-2 sm:px-3">
        {puxador && podeEditar && <PuxadorOrdem rotulo={etapa.label} {...puxador} />}
        {posicao !== undefined && (
          <span className="w-5 shrink-0 text-center text-xs text-muted-foreground tabular-nums">
            {posicao}
          </span>
        )}
        <CorDaEtapa etapa={etapa} />
        <div className={cn('grid min-w-0 flex-1 gap-0.5', !etapa.ativo && 'opacity-70')}>
          <div className="flex min-w-0 items-center gap-2">
            <NomeEditavel
              etapa={etapa}
              onRenomear={onRenomear}
              podeEditar={podeEditar && !ocupado}
            />
            {!etapa.ativo && <Badge variant="outline">Inativa</Badge>}
          </div>
          <p className="text-xs text-muted-foreground tabular-nums">
            {detalhes.join(' · ')}
            <span className="sm:hidden">
              {detalhes.length > 0 && ' · '}
              {contagem(etapa.usos)}
            </span>
          </p>
        </div>
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums max-sm:hidden">
          {contagem(etapa.usos)}
        </span>
        {podeEditar && (
          <div className="flex shrink-0 items-center">
            <BotaoIcone
              aria-expanded={editando}
              disabled={ocupado}
              icone={Pencil}
              onClick={() => onEditar(etapa)}
              rotulo={`Editar etapa ${etapa.label}`}
            />
            {onInserir && (
              <MenuDaEtapa
                etapa={etapa}
                ocupado={ocupado}
                onAlternarAtivo={onAlternarAtivo}
                onInserir={onInserir}
              />
            )}
          </div>
        )}
      </div>
      <Recolhivel aberto={Boolean(podeEditar && editando)}>{painel}</Recolhivel>
    </>
  );
}
