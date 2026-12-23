/**
 * @file Qual aba da ficha abrir. Links e atalhos antigos apontam para "Linha do tempo" (hoje dentro
 * de Histórico) e "Agendamentos" (hoje dentro de Atividades); aba indisponível cai em Dados.
 */
import { ABAS_LEAD as ABA } from '../rotas.js';

/**
 * @param {string} pedida
 * @param {{
 *   comAgenda: boolean,
 *   comAtividades: boolean,
 *   comFormularios: boolean,
 *   comHistorico: boolean,
 *   comProjetos: boolean,
 * }} tem
 */
export function abaVisivel(
  pedida,
  { comAgenda, comAtividades, comFormularios, comHistorico, comProjetos },
) {
  switch (pedida) {
    case ABA.LINHA_DO_TEMPO:
    case ABA.HISTORICO:
      return comHistorico ? ABA.HISTORICO : ABA.DADOS;
    case ABA.AGENDAMENTOS:
      return !comAgenda ? ABA.DADOS : comAtividades ? ABA.ATIVIDADES : ABA.AGENDAMENTOS;
    case ABA.ATIVIDADES:
      return comAtividades ? ABA.ATIVIDADES : ABA.DADOS;
    case ABA.FORMULARIOS:
      return comFormularios ? ABA.FORMULARIOS : ABA.DADOS;
    case ABA.PROJETOS:
      return comProjetos ? ABA.PROJETOS : ABA.DADOS;
    default:
      return pedida;
  }
}
