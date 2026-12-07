/**
 * @file Espaços reservados do inbox para o Bloco D e os filtros: o painel do rascunho do bot
 * (S1-D01-front), acima do campo de resposta, e os filtros com a fila de aprovações (S1-E02 e
 * S1-D03), no topo da lista. Hoje não ocupam espaço; quem entrega a tarefa troca o conteúdo.
 */

/**
 * Topo da lista de conversas: os filtros com contagem (S1-E02) e o filtro "aguardando
 * aprovação" com contador (S1-D03) entram aqui.
 */
export function EspacoDosFiltros() {
  return <div className="empty:hidden" data-inbox-espaco="filtros" />;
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
