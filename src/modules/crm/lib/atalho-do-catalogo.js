/**
 * @file Quem abre o catálogo do atendimento: a página é de DONO e MASTER e a seção pede o módulo e
 * a IA. Sem isso, a tela do catálogo no CRM continua sendo a única.
 */
import { PAPEIS_CANAIS } from '../../atendimento/constants.js';
import { secoesVisiveisDoAtendimento } from '../../atendimento/lib/secoes-configuracoes.js';

/** @param {Parameters<typeof secoesVisiveisDoAtendimento>[0]} user */
export const podeAbrirCatalogoDoAtendimento = (user) =>
  PAPEIS_CANAIS.includes(user?.role) &&
  Array.isArray(user?.modulosAtivos) &&
  secoesVisiveisDoAtendimento(user).some((secao) => secao.key === 'catalogo');
