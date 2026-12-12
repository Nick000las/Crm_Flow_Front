/**
 * @file Log de acessos do painel MASTER (M4): rótulos dos eventos, o que conta como falha e a
 * query de `GET /admin/acessos` a partir dos filtros (datas no dia de Brasília). Puro.
 */

export const TAMANHO_ACESSOS = 50;

export const EVENTOS_DE_ACESSO = Object.freeze({
  login_sucesso: 'Login',
  login_falha: 'Falha de login',
  login_bloqueado: 'Login bloqueado',
  mfa_enviado: 'Código de verificação enviado',
  mfa_falha: 'Falha na verificação',
  refresh: 'Sessão renovada',
  refresh_falha: 'Falha ao renovar sessão',
  logout: 'Saída',
  impersonacao_inicio: 'Início de sessão de suporte',
});

const FALHAS = new Set(['login_falha', 'login_bloqueado', 'mfa_falha', 'refresh_falha']);

/** @param {string} evento */
export function rotuloDoEvento(evento) {
  return EVENTOS_DE_ACESSO[evento] ?? String(evento ?? '—');
}

/** Falha ou bloqueio ganham o selo vermelho. @param {string} evento */
export function eventoDeFalha(evento) {
  return FALHAS.has(evento);
}

const DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Filtros da tela → query string (sem `?`). `de` começa às 00:00 e `ate` termina às 23:59:59.999,
 * no fuso de Brasília. Data inválida é ignorada.
 *
 * @param {{ evento?: string, de?: string, ate?: string, tenantId?: string, pagina?: number }} filtros
 */
export function queryDosAcessos(filtros = {}) {
  const params = new URLSearchParams();

  if (filtros.tenantId) {
    params.set('tenantId', filtros.tenantId);
  }

  if (Object.hasOwn(EVENTOS_DE_ACESSO, filtros.evento ?? '')) {
    params.set('evento', filtros.evento);
  }

  if (DATA_ISO.test(filtros.de ?? '')) {
    params.set('de', `${filtros.de}T00:00:00.000-03:00`);
  }

  if (DATA_ISO.test(filtros.ate ?? '')) {
    params.set('ate', `${filtros.ate}T23:59:59.999-03:00`);
  }

  params.set('pagina', String(Math.max(1, Number(filtros.pagina) || 1)));
  params.set('tamanho', String(TAMANHO_ACESSOS));

  return params.toString();
}
