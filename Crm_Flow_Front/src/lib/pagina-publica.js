/**
 * @file Metas da página pública: o token está na URL, então nada de `Referer` para fora e nada
 * de indexação. Entram antes do primeiro pedido.
 */
/**
 * Caminhos das páginas públicas, atendidas fora da sessão: o formulário (FM3) e o link de
 * autoagendamento da agenda (S3-B01).
 */
const PREFIXOS_PUBLICOS = Object.freeze(['/f/', '/agendar/']);

/** @param {string} pathname */
export const ehPaginaPublica = (pathname) =>
  PREFIXOS_PUBLICOS.some((prefixo) => pathname.startsWith(prefixo));

/**
 * Metas da página pública: o token está na URL, então nada de `Referer` para
 * fora e nada de indexação. Entram antes do primeiro pedido.
 */
export function prepararCabecalhoPublico() {
  for (const [name, content] of [
    ['referrer', 'no-referrer'],
    ['robots', 'noindex'],
  ]) {
    const meta = document.createElement('meta');

    meta.name = name;
    meta.content = content;
    document.head.append(meta);
  }
}
