/**
 * @file Páginas públicas, atendidas fora da sessão: o formulário (`/f/:token`, FM3), a página de
 * status (`/status`, M4), o descadastro dos lembretes de tarefa (`/lembretes/…`, M6.2) e o convite
 * para a equipe (`/convite`, U1). O formulário, os lembretes e o convite levam `no-referrer` e `noindex`: o token está na URL.
 */
/** Caminho da página pública do formulário (FM3). */
const PREFIXO_FORMULARIO_PUBLICO = '/f/';

/** Página de status (M4) e suas subpáginas. */
const RAIZ_STATUS = '/status';

/** Links dos e-mails de lembrete de tarefa (M6.2): hoje, só `/lembretes/descadastro`. */
const PREFIXO_LEMBRETES = '/lembretes/';

/** Link do e-mail de convite para a equipe (U1). */
const CAMINHO_CONVITE = '/convite';

/** @param {string} pathname */
export const ehLinkDeConvite = (pathname) => pathname.replace(/\/+$/, '') === CAMINHO_CONVITE;

/** @param {string} pathname */
export const ehLinkDeLembrete = (pathname) => pathname.startsWith(PREFIXO_LEMBRETES);

/** @param {string} pathname */
export const ehFormularioPublico = (pathname) => pathname.startsWith(PREFIXO_FORMULARIO_PUBLICO);

/** @param {string} pathname */
export const ehPaginaDeStatus = (pathname) =>
  pathname === RAIZ_STATUS || pathname.startsWith(`${RAIZ_STATUS}/`);

/** @param {string} pathname */
export const ehPaginaPublica = (pathname) =>
  ehFormularioPublico(pathname) ||
  ehPaginaDeStatus(pathname) ||
  ehLinkDeLembrete(pathname) ||
  ehLinkDeConvite(pathname);

/**
 * Metas das páginas com token na URL (formulário, lembretes e convite): nada de `Referer` para fora e nada
 * de indexação. Entram antes do primeiro pedido. A página de status pode ser indexada.
 *
 * @param {string} pathname
 */
export function prepararCabecalhoPublico(pathname) {
  if (!ehFormularioPublico(pathname) && !ehLinkDeLembrete(pathname) && !ehLinkDeConvite(pathname)) {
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
