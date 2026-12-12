/**
 * @file Espaços do inbox: os filtros com contagem no topo da lista (S1-E02, INB-03; inclui a fila
 * de aprovações, S1-D03) e o painel do rascunho do bot (S1-D01-front), acima do campo de resposta.
 */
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
  return (
    <div
      className="shrink-0 empty:hidden"
      data-conversa-id={conversaId}
      data-inbox-espaco="rascunho"
    >
      <PainelDeSugestoes conversaId={conversaId} />
      <PainelDoRascunho conversaId={conversaId} janelaFechada={janelaFechada} />
    </div>
  );
}

/**
 * Ponto de extensão do painel lateral da conversa (S2-E03): as ações da pessoa. O botão "Enviar
 * anamnese" (S2-E02) entra AQUI, dentro deste `div`, sem mexer no resto do painel. Vazio, o
 * espaço some (`empty:hidden`) e não deixa buraco.
 *
 * @param {{ conversaId: string, pessoaId: string | null }} props  `pessoaId`: `null` sem pessoa ligada
 */
export function EspacoDasAcoesDoPainel({ conversaId, pessoaId }) {
  return (
    <div
      className="grid min-w-0 gap-2 empty:hidden"
      data-conversa-id={conversaId}
      data-inbox-espaco="acoes-do-painel"
      data-pessoa-id={pessoaId ?? undefined}
    />
  );
}
