/**
 * @file Regras puras do resumo do transbordo (S1-D05): quando buscar, a chave da query, o texto do
 * motivo e o aviso dos dados coletados.
 */
import { STATUS_DA_CONVERSA } from '../constants.js';
import { inboxKeys } from '../query-keys.js';
import { TEXTOS_RESUMO as T } from './resumo-textos.js';

/** `resumo.origem` do back. */
export const ORIGEM_IA = 'ia';

/**
 * Início do transbordo em vigor na conversa, ou `null` (sem transbordo ou já resolvida).
 *
 * @param {{ status?: string, transbordo?: { desde: string } | null } | null | undefined} conversa
 */
export function inicioDoTransbordo(conversa) {
  if (!conversa || conversa.status === STATUS_DA_CONVERSA.RESOLVIDA) {
    return null;
  }

  return conversa.transbordo?.desde ?? null;
}

/** Sob a chave da conversa (o socket a invalida); `desde` separa um transbordo do outro. */
export const chaveDoResumo = (conversaId, desde) => [
  ...inboxKeys.conversa(conversaId),
  'resumo-do-transbordo',
  desde,
];

/** @param {{ gatilho: string | null, motivo: string | null, termo: string | null }} transbordo */
export function textoDoMotivo({ gatilho, motivo, termo }) {
  if (motivo === 'etapa_parar_bot' && termo) {
    return T.etapaQueParaOBot(termo);
  }

  const texto = T.motivos[motivo] ?? T.gatilhos[gatilho] ?? T.gatilhos.regra;

  return termo ? `${texto} (${T.termo(termo)})` : texto;
}

/** O que dizer no lugar da lista de dados; `null` quando há itens. */
export function avisoDosDados({ situacao, itens }) {
  if (situacao === 'sem_pessoa') {
    return T.semPessoa;
  }

  if (situacao === 'sem_acesso') {
    return T.semAcesso;
  }

  return itens.length === 0 ? T.semDados : null;
}
