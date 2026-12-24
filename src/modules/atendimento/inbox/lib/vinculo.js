/**
 * @file Regras puras do vínculo manual da conversa a uma pessoa do CRM (S1-E06): quando o botão
 * aparece, quando a busca dispara, como a lista anda pelo teclado e como a pessoa se mostra.
 */
import { formatarTelefone } from '../../../crm/lib/formatadores.js';
import { BUSCA_DE_PESSOA, PAPEIS_DO_VINCULO } from '../constants.js';
import { TEXTOS_INBOX as T } from './inbox-textos.js';

/** Índice de opção que não está ativa. */
export const SEM_OPCAO_ATIVA = -1;

/**
 * O botão "Vincular pessoa" vale só para a conversa sem pessoa e para quem o back deixa vincular.
 * Trocar a pessoa de uma conversa já ligada não existe: o back responde 409.
 *
 * @param {{ pessoa?: unknown } | null | undefined} conversa
 * @param {string | null | undefined} papel
 */
export function podeVincularPessoa(conversa, papel) {
  return Boolean(conversa) && !conversa.pessoa && PAPEIS_DO_VINCULO.includes(papel);
}

/**
 * A busca só vai ao servidor com o mínimo de caracteres (sem contar espaços nas pontas).
 *
 * @param {string | null | undefined} texto
 */
export function ehBuscaValida(texto) {
  return (texto ?? '').trim().length >= BUSCA_DE_PESSOA.MINIMO_DE_CARACTERES;
}

/**
 * Próximo índice ativo da lista de opções, para as teclas de navegação. `null` se a tecla não é
 * de navegação (quem chamou decide o que fazer com ela).
 *
 * @param {{ atual: number, total: number, tecla: string }} entrada
 * @returns {number | null}
 */
export function proximoIndice({ atual, total, tecla }) {
  if (total <= 0) {
    return tecla === 'ArrowDown' || tecla === 'ArrowUp' || tecla === 'Home' || tecla === 'End'
      ? SEM_OPCAO_ATIVA
      : null;
  }

  switch (tecla) {
    case 'ArrowDown':
      return atual < 0 || atual >= total - 1 ? 0 : atual + 1;
    case 'ArrowUp':
      return atual <= 0 ? total - 1 : atual - 1;
    case 'Home':
      return 0;
    case 'End':
      return total - 1;
    default:
      return null;
  }
}

/**
 * Nome da pessoa na lista. O CRM manda `null` no que o papel não vê; cai para o telefone, o
 * e-mail e, por fim, um texto fixo.
 *
 * @param {{ nome: string | null, telefone: string | null, email: string | null }} pessoa
 */
export function rotuloDaPessoa(pessoa) {
  return (
    pessoa.nome?.trim() || formatarTelefone(pessoa.telefone) || pessoa.email || T.pessoaSemNome
  );
}

/**
 * Linha de apoio da pessoa na lista: telefone e e-mail, separados por " · ".
 *
 * @param {{ telefone: string | null, email: string | null }} pessoa
 */
export function detalhesDaPessoa(pessoa) {
  return [formatarTelefone(pessoa.telefone), pessoa.email].filter(Boolean).join(' · ');
}
