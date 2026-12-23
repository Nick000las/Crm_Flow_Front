/**
 * @file Espaços do inbox: os filtros com contagem no topo da lista (S1-E02, INB-03; inclui a fila
 * de aprovações, S1-D03) e o painel do rascunho do bot (S1-D01-front), acima do campo de resposta.
 */
import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';

import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { sugestoesPendentes } from '../../lib/aprovacoes';
import { useRascunho } from '../hooks/use-rascunho';
import { useSugestoes } from '../hooks/use-sugestoes';
import { TEXTOS_RASCUNHO } from '../lib/rascunho-textos';
import { AnamneseDoPainel } from './anamnese-do-painel';
import { FiltrosDaLista } from './filtros-da-lista';
import { PainelDeSugestoes } from './painel-de-sugestoes';
import { PainelDoRascunho } from './painel-do-rascunho';

/**
 * Topo da lista de conversas: os filtros com contagem (INB-03), com a fila "Aguardando
 * aprovação" (S1-D03).
 */
export function EspacoDosFiltros() {
  return (
    <div className="empty:hidden" data-inbox-espaco="filtros">
      <FiltrosDaLista />
    </div>
  );
}

/**
 * Acima do campo de resposta: o rascunho pendente do bot com Aprovar, Editar e Assumir
 * (S1-D01-front). A query é `inboxKeys.rascunho`, que o aviso `rascunho` do socket invalida.
 *
 * @param {{ conversaId: string, janelaFechada: boolean }} props
 */
export function EspacoDoRascunho({ conversaId, janelaFechada }) {
  const sugestoes = useSugestoes(conversaId);
  const rascunho = useRascunho(conversaId);
  const [aberto, setAberto] = useState(false);
  // O aviso mora aqui: dentro do corpo recolhido (`max-md:hidden`) ele sumiria no celular.
  const [aviso, setAviso] = useState('');
  const corpoId = useId();
  const acoes = sugestoesPendentes(sugestoes.data ?? []).length;
  const respostas = rascunho.data ? 1 : 0;
  const temPendencia = acoes + respostas > 0;

  return (
    <div
      className={cn(
        'shrink-0',
        temPendencia && 'max-md:flex max-md:min-h-11 max-md:shrink max-md:flex-col',
      )}
      data-conversa-id={conversaId}
      data-inbox-espaco="rascunho"
    >
      {temPendencia && (
        <Button
          aria-controls={corpoId}
          aria-expanded={aberto}
          className="h-11 w-full shrink-0 justify-between rounded-none border-x-0 md:hidden"
          onClick={() => setAberto((atual) => !atual)}
          type="button"
          variant="outline"
        >
          {TEXTOS_RASCUNHO.paraAprovar(acoes, respostas)}
          <ChevronDown aria-hidden="true" className={cn(aberto && 'rotate-180')} />
        </Button>
      )}
      <div
        className={cn(
          'max-md:max-h-[40dvh] max-md:min-h-0 max-md:overflow-y-auto',
          temPendencia && !aberto && 'max-md:hidden',
          // Só o botão do celular liga `aberto`: o corpo esmaece ao aparecer.
          aberto && 'flow-aparece',
        )}
        id={corpoId}
      >
        <PainelDeSugestoes conversaId={conversaId} onAviso={setAviso} />
        <PainelDoRascunho
          conversaId={conversaId}
          janelaFechada={janelaFechada}
          onAviso={setAviso}
        />
      </div>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </div>
  );
}

/**
 * As ações da pessoa no painel lateral da conversa (S2-E03): a anamnese (S2-E02). Vazio, o
 * espaço some (`empty:hidden`) e não deixa buraco.
 *
 * @param {{ conversa: import('../api/inbox.api').Conversa }} props
 */
export function EspacoDasAcoesDoPainel({ conversa }) {
  return (
    <div
      className="grid min-w-0 gap-2 empty:hidden"
      data-conversa-id={conversa.id}
      data-inbox-espaco="acoes-do-painel"
      data-pessoa-id={conversa.pessoa?.id ?? undefined}
    >
      <AnamneseDoPainel conversa={conversa} />
    </div>
  );
}
