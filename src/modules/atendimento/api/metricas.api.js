/**
 * @file Cliente HTTP dos números do atendimento (`GET /atendimento/metricas`, S2-H01 e S2-H02).
 */
/**
 * Resolução pelo bot, transbordo, leads e oportunidades gerados, tempos e volume do período. Só
 * DONO/MASTER com a flag `atendimento.inbox`. Sem `de`/`ate`, o back usa os últimos 30 dias no
 * fuso da empresa; período inválido ou acima de 366 dias dá 400; canal de outra empresa, 404.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ de?: string | null, ate?: string | null, canalId?: string | null }} filtros
 * @param {{ signal?: AbortSignal }} [options]
 */
export function obterMetricas(authApi, filtros, options) {
  const params = new URLSearchParams();

  if (filtros?.de && filtros?.ate) {
    params.set('de', filtros.de);
    params.set('ate', filtros.ate);
  }

  if (filtros?.canalId) {
    params.set('canalId', filtros.canalId);
  }

  const consulta = params.toString();

  return authApi.get(`/atendimento/metricas${consulta ? `?${consulta}` : ''}`, options);
}
