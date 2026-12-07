/**
 * @file Espaços do inbox: os filtros com contagem no topo da lista (S1-E02, INB-03), o painel do
 * rascunho do bot (S1-D01-front), acima do campo de resposta, e o espaço da fila de aprovações
 * (S1-D03). O rascunho e a fila ainda não ocupam espaço; quem entrega a tarefa troca o conteúdo.
 */
import { FiltrosDaLista } from './filtros-da-lista';

/**
 * Topo da lista de conversas: os cinco filtros com contagem (INB-03). O filtro "aguardando
 * aprovação" com contador (S1-D03) entra aqui também.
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
 * (S1-D01-front). Recebe a conversa aberta; a query do rascunho é `inboxKeys.rascunho`, que o
 * aviso `rascunho` do socket já invalida.
 *
 * @param {{ conversaId: string }} props
 */
export function EspacoDoRascunho({ conversaId }) {
  return (
    <div className="empty:hidden" data-conversa-id={conversaId} data-inbox-espaco="rascunho" />
  );
}
