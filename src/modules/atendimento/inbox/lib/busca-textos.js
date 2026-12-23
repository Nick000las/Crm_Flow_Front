/**
 * @file Textos da busca nas conversas do inbox (S2-G04).
 */
import { ORIGENS_DA_BUSCA } from '../constants.js';

export const TEXTOS_BUSCA = Object.freeze({
  rotulo: 'Buscar nas conversas',
  placeholder: 'Buscar mensagem, nome ou telefone',
  limpar: 'Limpar a busca',
  curta: (minimo) => `Digite ao menos ${minimo} letras para buscar.`,
  buscando: 'Buscando…',
  semResultadosTitulo: 'Nenhuma conversa encontrada',
  semResultadosDescricao: (termo) =>
    `Nada por “${termo}” nas conversas que você vê, com os filtros marcados. Confira a grafia ou tire um filtro.`,
  limparBusca: 'Limpar a busca',
  erro: 'Não foi possível buscar as conversas',
  origem: Object.freeze({
    [ORIGENS_DA_BUSCA.MENSAGEM]: 'Mensagem',
    [ORIGENS_DA_BUSCA.CONTATO]: 'Contato',
    [ORIGENS_DA_BUSCA.TELEFONE]: 'Telefone',
    [ORIGENS_DA_BUSCA.PESSOA]: 'Pessoa',
  }),
});
