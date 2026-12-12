/**
 * @file Chamadas do DONO às rotas do guia de configuração (M3): leitura calculada na hora e
 * dispensa (idempotente; 409 com obrigatório pendente).
 */

/**
 * `{ itens, score, obrigatoriosFeitos, obrigatoriosPendentes, podeDispensar, oculto, ... }`.
 *
 * @param {{ get(path: string, options?: object): Promise<any> }} authApi
 * @param {{ signal?: AbortSignal }} [options]
 */
export function buscarGuia(authApi, { signal } = {}) {
  return authApi.get('/onboarding', { signal });
}

/** Mesmo formato de `buscarGuia`, já com `oculto: true`. @param {{ post(path: string): Promise<any> }} authApi */
export function dispensarGuia(authApi) {
  return authApi.post('/onboarding/dispensar');
}
