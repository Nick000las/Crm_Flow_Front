/**
 * @file Regras puras da exportação das conversas de um titular (S2-G11): quem vê a ação, o estado
 * do pedido e os textos. Sem React e sem rede.
 */
import { podeVer } from '../../../lib/acesso.js';
import { ROLES } from '../../../lib/roles.js';
import { ATENDIMENTO_FEATURES } from '../constants.js';

/** Quanto tempo o arquivo fica disponível (o back apaga depois). Texto da tela, não regra. */
export const DIAS_DE_DISPONIBILIDADE = 7;

export const TEXTOS_EXPORTACAO_DO_TITULAR = Object.freeze({
  acao: 'Exportar dados do titular',
  titulo: 'Exportar dados do titular',
  descricao:
    'Gera um arquivo (JSON) com as conversas desta pessoa: o que ela escreveu e o que recebeu, as transcrições dos áudios e os dados de contato no canal. Não entram notas internas da equipe nem dados de outras pessoas.',
  aviso: `O arquivo fica disponível para download por ${DIAS_DE_DISPONIBILIDADE} dias e só quem pediu (o proprietário) consegue baixá-lo. Cada pessoa pode ter um pedido por hora.`,
  gerar: 'Gerar arquivo',
  gerando: 'Gerando…',
  baixar: 'Baixar arquivo',
  preparando: 'Preparando o arquivo. Pode levar alguns instantes.',
  pronto: 'Arquivo pronto para download.',
  semPedidos: 'Nenhuma exportação pedida ainda.',
  limitado: 'Já há uma exportação desta pessoa na última hora. Tente de novo mais tarde.',
  erroTitulo: 'Não foi possível exportar',
  fechar: 'Fechar',
});

/** Mensagem por código de falha do back (`erroCodigo`). Código desconhecido cai no genérico. */
const MENSAGEM_DE_FALHA = Object.freeze({
  ARMAZENAMENTO_INDISPONIVEL: 'O armazenamento de arquivos está indisponível. Tente mais tarde.',
  EXPORTACAO_GRANDE_DEMAIS: 'As conversas desta pessoa são grandes demais para um só arquivo.',
  INTERROMPIDA: 'A geração foi interrompida. Peça um novo arquivo daqui a uma hora.',
  FALHA_INTERNA: 'Não foi possível gerar o arquivo. Tente de novo mais tarde.',
});

/**
 * Quem vê a ação no painel da pessoa: DONO, com a caixa de entrada (o back confere de novo).
 *
 * @param {object | null | undefined} user
 */
export function podeExportarOTitular(user) {
  return podeVer({ roles: [ROLES.DONO], feature: ATENDIMENTO_FEATURES.INBOX }, user);
}

/**
 * O que a tela mostra para um pedido: em preparo, pronto ou falho, com a mensagem pronta.
 *
 * @param {{ status: string, erroCodigo?: string | null, contagens?: { conversas?: number, mensagens?: number } | null } | null | undefined} pedido
 * @returns {{ estado: 'nenhum' | 'preparando' | 'pronto' | 'falhou', texto: string }}
 */
export function estadoDoPedido(pedido) {
  if (!pedido) {
    return { estado: 'nenhum', texto: TEXTOS_EXPORTACAO_DO_TITULAR.semPedidos };
  }

  if (pedido.status === 'pendente') {
    return { estado: 'preparando', texto: TEXTOS_EXPORTACAO_DO_TITULAR.preparando };
  }

  if (pedido.status === 'pronta') {
    return { estado: 'pronto', texto: resumoDasContagens(pedido.contagens) };
  }

  return {
    estado: 'falhou',
    texto: MENSAGEM_DE_FALHA[pedido.erroCodigo] ?? MENSAGEM_DE_FALHA.FALHA_INTERNA,
  };
}

/**
 * @param {{ conversas?: number, mensagens?: number } | null | undefined} contagens
 */
export function resumoDasContagens(contagens) {
  if (!contagens) {
    return TEXTOS_EXPORTACAO_DO_TITULAR.pronto;
  }

  const conversas = Number(contagens.conversas ?? 0);
  const mensagens = Number(contagens.mensagens ?? 0);
  const plural = (n, um, varios) => (n === 1 ? um : varios);

  return `${TEXTOS_EXPORTACAO_DO_TITULAR.pronto} ${conversas} ${plural(conversas, 'conversa', 'conversas')} e ${mensagens} ${plural(mensagens, 'mensagem', 'mensagens')}.`;
}
