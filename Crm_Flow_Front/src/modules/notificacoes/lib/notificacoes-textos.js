/**
 * @file Constantes e textos acessíveis das notificações do core (`core/evento_falho`).
 */

/** `modulo` das notificações geradas pelo core. */
export const MODULO_CORE = 'core';

/** `tipo` do aviso de automação que falhou de vez (sem rota, só marca como lida). */
export const TIPO_EVENTO_FALHO = 'evento_falho';

/** `tipo` do aviso de anonimização pendente (B8, `dados.pendenciaId`): leva ao cartão. */
export const TIPO_ANONIMIZACAO_PENDENTE = 'anonimizacao_pendente';

/** `tipo` do pedido de acesso do suporte (M4): leva à tela do DONO. */
export const TIPO_IMPERSONACAO_PEDIDA = 'impersonacao_pedida';

/** `tipo` do aviso a quem assumiu o que era de alguém desativado (U2): sem rota. */
export const TIPO_TRANSFERENCIA_RECEBIDA = 'transferencia_recebida';

/** `tipo` do aviso ao DONO de que a transferência insiste em falhar (U2): sem rota. */
export const TIPO_TRANSFERENCIA_COM_FALHA = 'transferencia_com_falha';

/** `tipo` do pagamento desfeito cujo lançamento tem baixa à mão (M9.6): leva ao lançamento. */
export const TIPO_PAGAMENTO_DESFEITO_COM_BAIXA = 'financeiro.pagamento_desfeito_com_baixa';

/** Textos só para leitor de tela (não aparecem na tela). */
export const TEXTOS_NOTIFICACAO = Object.freeze({
  prefixoAviso: 'Aviso: ',
  prefixoUrgente: 'Urgente: ',
});
