/**
 * @file A pessoa na escolha do "Novo agendamento" (S2-B03): como se mostra, o payload do cadastro
 * rápido e a navegação por setas na lista de resultados.
 */
import { TEXTOS_AGENDA as T } from './agenda-textos.js';

/** Índice de opção que não está ativa. */
export const SEM_ATIVO = -1;

/**
 * Nome da pessoa na lista; sem nome (campo oculto ao papel), cai para o telefone e o e-mail.
 *
 * @param {{ nome?: string | null, telefone?: string | null, email?: string | null }} lead
 */
export function rotuloDaPessoa(lead) {
  return lead.nome?.trim() || lead.telefone || lead.email || T.semNome;
}

/**
 * O corpo do `POST /crm/leads` do cadastro rápido: só o que foi preenchido, sem espaços nas pontas.
 *
 * @param {{ nome: string, telefone?: string, email?: string }} valores
 */
export function payloadDaPessoa(valores) {
  const payload = { nome: valores.nome.trim() };
  const telefone = valores.telefone?.trim();
  const email = valores.email?.trim();

  if (telefone) {
    payload.telefone = telefone;
  }

  if (email) {
    payload.email = email;
  }

  return payload;
}

/**
 * Próximo índice ativo da lista de resultados. `null` se a tecla não é de navegação.
 *
 * @param {{ atual: number, total: number, tecla: string }} entrada
 * @returns {number | null}
 */
export function proximoIndiceDaLista({ atual, total, tecla }) {
  if (tecla !== 'ArrowDown' && tecla !== 'ArrowUp') {
    return null;
  }

  if (total <= 0) {
    return SEM_ATIVO;
  }

  if (tecla === 'ArrowDown') {
    return atual < 0 || atual >= total - 1 ? 0 : atual + 1;
  }

  return atual <= 0 ? total - 1 : atual - 1;
}
