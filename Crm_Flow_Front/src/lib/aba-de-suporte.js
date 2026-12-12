/**
 * @file Aba de suporte (M4): o MASTER abre `/sessao-suporte/:id` numa aba nova e esta guarda só o
 * id do pedido no `sessionStorage` (por aba). O token de suporte nunca é gravado: fica em memória.
 */

export const CHAVE_ABA_DE_SUPORTE = 'flow-crm:suporte';

const PREFIXO_ENTRADA = '/sessao-suporte/';
const ID_VALIDO = /^[A-Za-z0-9-]{8,64}$/;

/** URL que o painel abre com `window.open(..., 'noopener')`. @param {string} impersonacaoId */
export function urlDaAbaDeSuporte(impersonacaoId) {
  return `${PREFIXO_ENTRADA}${encodeURIComponent(impersonacaoId)}`;
}

function armazenamento(win) {
  try {
    return win?.sessionStorage ?? null;
  } catch {
    return null;
  }
}

/** Id do pedido desta aba, ou `null`. */
export function impersonacaoDaAba(win = globalThis.window) {
  const valor = armazenamento(win)?.getItem(CHAVE_ABA_DE_SUPORTE) ?? null;

  return valor && ID_VALIDO.test(valor) ? valor : null;
}

/**
 * Roda antes do primeiro render: na URL de entrada, grava o id e troca a URL por `/dashboard`
 * (sem recarregar). Devolve o id da aba, ou `null` se esta não é uma aba de suporte.
 */
export function prepararAbaDeSuporte(win = globalThis.window) {
  const { pathname } = win.location;

  if (pathname.startsWith(PREFIXO_ENTRADA)) {
    const id = decodeURIComponent(pathname.slice(PREFIXO_ENTRADA.length).split('/')[0] ?? '');

    if (ID_VALIDO.test(id)) {
      armazenamento(win)?.setItem(CHAVE_ABA_DE_SUPORTE, id);
      win.history.replaceState(null, '', '/dashboard');
    }
  }

  return impersonacaoDaAba(win);
}

/** Esquece a sessão de suporte desta aba e recarrega no destino (a árvore normal volta). */
export function sairDaAbaDeSuporte(destino = '/admin', win = globalThis.window) {
  armazenamento(win)?.removeItem(CHAVE_ABA_DE_SUPORTE);
  win.location.assign(destino);
}

/**
 * Fim do token (ms) pelo `exp` do JWT, ou `null`. Só lê o payload para agendar a renovação; quem
 * valida o token é o back.
 *
 * @param {string | null | undefined} token
 */
export function expiracaoDoToken(token) {
  const payload = typeof token === 'string' ? token.split('.')[1] : null;

  if (!payload) {
    return null;
  }

  try {
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const json = JSON.parse(globalThis.atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')));

    return Number.isFinite(json?.exp) ? json.exp * 1000 : null;
  } catch {
    return null;
  }
}

/** Renova 60 s antes do fim do token; sem `exp`, em 12 min. Nunca antes de 5 s. */
export function atrasoDaRenovacao(token, agora = Date.now()) {
  const fim = expiracaoDoToken(token);
  const atraso = fim ? fim - agora - 60_000 : 12 * 60_000;

  return Math.max(5_000, atraso);
}
