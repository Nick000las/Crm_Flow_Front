/**
 * @file Documentos legais e aceite (M2): rótulos dos tipos, leitura de `user.legal` e do 403
 * `ACEITE_LEGAL_PENDENTE`. Puro; usado pela sessão do tenant e pelo painel MASTER.
 */

export const CODIGO_ACEITE_PENDENTE = 'ACEITE_LEGAL_PENDENTE';

export const ROTULOS_DOCUMENTO = Object.freeze({
  termos_uso: 'Termos de uso',
  privacidade: 'Política de privacidade',
  dpa: 'Acordo de tratamento de dados (DPA)',
  termos_ia: 'Termos de IA',
});

/** Tipo desconhecido aparece cru, em vez de sumir. @param {string | null | undefined} tipo */
export function rotuloDoDocumento(tipo) {
  if (!tipo) {
    return 'Documento';
  }

  return ROTULOS_DOCUMENTO[tipo] ?? tipo;
}

/**
 * @typedef {Object} PendenciaLegal
 * @property {string} documentoId
 * @property {string} tipo
 * @property {number} versao
 * @property {string} vigenteDesde
 * @property {'usuario' | 'dono'} quemAceita
 * @property {boolean} podeAceitar
 */

/**
 * `user.legal` normalizado. Sem o campo (back antigo, MASTER), nada pendente.
 *
 * @param {{ legal?: unknown } | null | undefined} user
 * @returns {{ pendentes: PendenciaLegal[], aguardandoDono: boolean }}
 */
export function pendenciasLegais(user) {
  const legal = user?.legal;
  const pendentes = Array.isArray(legal?.pendentes)
    ? legal.pendentes.filter((item) => typeof item?.documentoId === 'string')
    : [];

  return { pendentes, aguardandoDono: legal?.aguardandoDono === true };
}

/** Com algum pendente, o app inteiro dá lugar à tela de aceite. */
export function temAceitePendente(user) {
  return pendenciasLegais(user).pendentes.length > 0;
}

/** O que o próprio usuário pode aceitar. @param {PendenciaLegal[]} pendentes */
export function aceitaveis(pendentes) {
  return pendentes.filter((item) => item.podeAceitar === true);
}

/** @param {{ code?: string } | null | undefined} erro */
export function ehAceitePendente(erro) {
  return erro?.code === CODIGO_ACEITE_PENDENTE;
}

const DATA = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'America/Sao_Paulo',
});

/** ISO → `10/01/2027` no dia de São Paulo. @param {string | null | undefined} iso */
export function formatarDataLegal(iso) {
  const data = iso ? new Date(iso) : null;

  return data && !Number.isNaN(data.getTime()) ? DATA.format(data) : '—';
}
