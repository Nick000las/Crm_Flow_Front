/**
 * @file Seções da área Configurações do Atendimento (`/atendimento/configuracoes/:secao`), em 6
 * grupos com abas. A chave da seção é o segmento da URL; seção que saiu do menu redireciona para a
 * que ficou no lugar dela (`SECOES_ANTIGAS`).
 */
import { podeVer } from '../../../lib/acesso.js';
import {
  ATENDIMENTO_FEATURES,
  MODULO_ATENDIMENTO,
  PAPEIS_CANAIS,
  PAPEIS_GESTAO_BOT,
  ROTAS_ATENDIMENTO,
} from '../constants.js';

/**
 * @typedef {Object} SecaoAtendimento
 * @property {string} key segmento de `/atendimento/configuracoes/:secao`
 * @property {string} label
 * @property {string} [termos] outras palavras que acham a seção na busca (nomes antigos)
 * @property {string} [feature] flag que libera a seção (sem ela, basta o módulo)
 * @property {readonly string[]} [roles] papéis que veem a seção (sem ela, quem abre a página)
 *
 * @typedef {Object} GrupoAtendimento
 * @property {string} key
 * @property {string} label
 * @property {string} descricao
 * @property {readonly SecaoAtendimento[]} secoes
 */

const secao = (key, label, termos, acesso = {}) => Object.freeze({ key, label, termos, ...acesso });

/** As seções do bot: a mesma flag das rotas do back. */
const comIA = (key, label, termos = '') =>
  secao(key, label, termos, { feature: ATENDIMENTO_FEATURES.IA });

const grupo = (key, label, descricao, secoes) =>
  Object.freeze({ key, label, descricao, secoes: Object.freeze(secoes) });

/** @type {readonly GrupoAtendimento[]} */
export const GRUPOS_CONFIGURACOES_ATENDIMENTO = Object.freeze([
  grupo('ligar', 'Ligar o bot', 'Ligar, aprovar respostas e passo a passo.', [
    comIA('bot', 'Início', 'bot ligar prazo de aprovação'),
    secao('guiada', 'Configuração guiada', 'passo a passo começar', {
      feature: ATENDIMENTO_FEATURES.IA,
      roles: PAPEIS_GESTAO_BOT,
    }),
  ]),
  grupo('saber', 'O que o bot sabe', 'Empresa, respostas, catálogo e arquivos.', [
    comIA('instrucoes', 'Sobre a empresa', 'instruções promessas proibidas cidades políticas'),
    comIA('base', 'Perguntas e documentos', 'base de conhecimento faq páginas do site'),
    comIA('catalogo', 'Catálogo', 'produtos serviços preços'),
    comIA('arquivos', 'Arquivos', 'biblioteca cardápio fotos'),
  ]),
  grupo('agir', 'Como o bot age', 'O que ele faz, rotinas e jeito de falar.', [
    comIA('autonomia', 'O que o bot pode fazer', 'autonomia visão desconto observação permissões'),
    comIA('rotinas', 'Rotinas', 'fluxo exemplos'),
    comIA('persona', 'Jeito de conversar', 'persona nome tom de voz mensagens automáticas imagens'),
    comIA('campos', 'Dados que pergunta', 'campos coletados'),
    comIA('etapas', 'Etapas do funil', 'parar o bot'),
  ]),
  grupo('testar', 'Testar', 'Converse com o bot e rode testes.', [
    comIA('simulador', 'Conversa de teste', 'simulador'),
    comIA('testes', 'Testes salvos', 'testes do bot casos'),
  ]),
  grupo('equipe', 'Equipe e horários', 'Quem atende, quando e como.', [
    comIA('horario', 'Horário', 'feriados fora do horário'),
    comIA('equipes', 'Equipe e filas', 'distribuição roteamento limite prazo'),
    secao('etiquetas', 'Etiquetas', 'marcas', {
      feature: ATENDIMENTO_FEATURES.INBOX,
      roles: PAPEIS_GESTAO_BOT,
    }),
    comIA('assinatura', 'Assinatura', 'nome do atendente'),
    comIA('pontuacao', 'Interesse', 'pontuação nota o que mais conta frio morno quente'),
  ]),
  grupo('whatsapp', 'WhatsApp e avisos', 'Números, lembretes e limpeza.', [
    secao('canais', 'Números de WhatsApp', 'canais do whatsapp token', {
      feature: ATENDIMENTO_FEATURES.CANAL_WHATSAPP,
      roles: PAPEIS_CANAIS,
    }),
    comIA('lembretes', 'Lembretes', 'confirmação anamnese'),
    comIA('pesquisa', 'Pesquisa de satisfação', 'nota'),
    // S3-F03: a limpeza vale para todo tenant com o módulo, com ou sem IA.
    secao('privacidade', 'Limpeza de conversas', 'privacidade lgpd expurgo'),
  ]),
]);

/** Todas as seções, na ordem dos grupos. @type {readonly SecaoAtendimento[]} */
export const SECOES_CONFIGURACOES_ATENDIMENTO = Object.freeze(
  GRUPOS_CONFIGURACOES_ATENDIMENTO.flatMap((item) => item.secoes),
);

/** Seção que saiu do menu → a que ficou no lugar (links salvos, avisos e favoritos seguem valendo). */
export const SECOES_ANTIGAS = Object.freeze({
  visao: 'autonomia',
  politicas: 'instrucoes',
});

const visivel = (user) => (item) => podeVer({ ...item, moduleKey: MODULO_ATENDIMENTO }, user);

/**
 * Seções que a sessão enxerga; a primeira abre quando o segmento de `:secao` falta, não existe ou
 * não está liberado.
 *
 * @param {Parameters<typeof podeVer>[1]} user
 */
export const secoesVisiveisDoAtendimento = (user) =>
  SECOES_CONFIGURACOES_ATENDIMENTO.filter(visivel(user));

/**
 * Os grupos com ao menos uma seção visível, só com as seções que a sessão enxerga.
 *
 * @param {Parameters<typeof podeVer>[1]} user
 * @returns {GrupoAtendimento[]}
 */
export const gruposVisiveisDoAtendimento = (user) =>
  GRUPOS_CONFIGURACOES_ATENDIMENTO.map((item) => ({
    ...item,
    secoes: item.secoes.filter(visivel(user)),
  })).filter((item) => item.secoes.length > 0);

/** @param {string} key */
export const caminhoDaSecaoAtendimento = (key) =>
  `${ROTAS_ATENDIMENTO.CONFIGURACOES}/${encodeURIComponent(key)}`;
