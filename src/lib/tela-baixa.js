/**
 * @file Altura baixa (celular deitado, teclado virtual aberto, zoom alto): modais e painéis rolam
 * por inteiro. Com cabeçalho e rodapé fixos sobraria uma fresta para o conteúdo.
 */

/**
 * Para a caixa do modal. `*:flex-none` devolve aos filhos a altura do conteúdo, o que desliga a
 * rolagem interna (`min-h-0 flex-1 overflow-y-auto`) e deixa só a da caixa.
 */
export const ROLA_POR_INTEIRO =
  '[@media(max-height:500px)]:overflow-y-auto [@media(max-height:500px)]:*:flex-none';
