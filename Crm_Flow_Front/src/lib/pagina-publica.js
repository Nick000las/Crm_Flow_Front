/**
 * @file Páginas públicas, atendidas fora da sessão: o formulário (`/f/:token`, FM3) e a página de
 * status (`/status`, M4). Só o formulário leva `no-referrer` e `noindex`: o token está na URL.
 */
/** Caminho da página pública do formulário (FM3). */
const PREFIXO_FORMULARIO_PUBLICO = '/f/';

/** Página de status (M4) e suas subpáginas. */
const RAIZ_STATUS = '/status';

/** @param {string} pathname */
export const ehFormularioPublico = (pathname) => pathname.startsWith(PREFIXO_FORMULARIO_PUBLICO);

/** @param {string} pathname */
export const ehPaginaDeStatus = (pathname) =>
  pathname === RAIZ_STATUS || pathname.startsWith(`${RAIZ_STATUS}/`);

/** @param {string} pathname */
export const ehPaginaPublica = (pathname) =>
  ehFormularioPublico(pathname) || ehPaginaDeStatus(pathname);

/**
 * Metas da página pública do formulário: o token está na URL, então nada de `Referer` para fora e
 * nada de indexação. Entram antes do primeiro pedido. A página de status pode ser indexada.
 *
 * @param {string} pathname
 */
export function prepararCabecalhoPublico(pathname) {
  if (!ehFormularioPublico(pathname)) {
    return;
  }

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
