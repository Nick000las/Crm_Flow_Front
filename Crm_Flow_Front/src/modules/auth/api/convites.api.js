/**
 * @file O link de convite para a equipe (U1), sem login. O token vai no corpo, nunca na URL.
 */
import { api } from '@/services/api';

/** @param {string} convite o token do link @returns {Promise<{ empresa: string, nome: string, email: string, expiraEm: string }>} */
export function consultarConvite(convite) {
  // Só leitura: nada de cookie de outra sessão deste navegador.
  return api.post('/auth/convites/consultar', { convite }, { credentials: 'omit' });
}

/**
 * Cria a senha e grava o cookie da sessão, como o login.
 *
 * @param {{ convite: string, senha: string, nome?: string }} corpo
 * @returns {Promise<{ accessToken: string }>}
 */
export function aceitarConvite(corpo) {
  return api.post('/auth/convites/aceitar', corpo, { credentials: 'include' });
}
