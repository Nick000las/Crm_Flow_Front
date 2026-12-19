/**
 * @file Páginas públicas, atendidas fora da sessão: o formulário (`/f/:token`, FM3), a página de
 * status (`/status`, M4) e o descadastro dos lembretes de tarefa (`/lembretes/…`, M6.2). O
 * formulário e os lembretes levam `no-referrer` e `noindex`: o token está na URL.
 */
/** Caminho da página pública do formulário (FM3). */
const PREFIXO_FORMULARIO_PUBLICO = '/f/';

/** Página de status (M4) e suas subpáginas. */
const RAIZ_STATUS = '/status';

/** Links dos e-mails de lembrete de tarefa (M6.2): hoje, só `/lembretes/descadastro`. */
const PREFIXO_LEMBRETES = '/lembretes/';

/** @param {string} pathname */
export const ehLinkDeLembrete = (pathname) => pathname.startsWith(PREFIXO_LEMBRETES);

/** @param {string} pathname */
export const ehFormularioPublico = (pathname) => pathname.startsWith(PREFIXO_FORMULARIO_PUBLICO);

/** @param {string} pathname */
export const ehPaginaDeStatus = (pathname) =>
  pathname === RAIZ_STATUS || pathname.startsWith(`${RAIZ_STATUS}/`);

/** @param {string} pathname */
export const ehPaginaPublica = (pathname) =>
  ehFormularioPublico(pathname) || ehPaginaDeStatus(pathname) || ehLinkDeLembrete(pathname);

/**
 * Metas das páginas com token na URL (formulário e lembretes): nada de `Referer` para fora e nada
 * de indexação. Entram antes do primeiro pedido. A página de status pode ser indexada.
 *
 * @param {string} pathname
 */
export function prepararCabecalhoPublico(pathname) {
  if (!ehFormularioPublico(pathname) && !ehLinkDeLembrete(pathname)) {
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
