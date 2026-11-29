/**
 * @file Constantes e textos acessíveis das notificações do core (`core/evento_falho`).
 */

/** `modulo` das notificações geradas pelo core. */
export const MODULO_CORE = 'core';

/** `tipo` do aviso de automação que falhou de vez (sem rota, só marca como lida). */
export const TIPO_EVENTO_FALHO = 'evento_falho';

/** Textos só para leitor de tela (não aparecem na tela). */
export const TEXTOS_NOTIFICACAO = Object.freeze({
  prefixoAviso: 'Aviso: ',
});
