/**
 * @file Regras puras da anamnese enviada pela conversa (S2-E02, CRM-08): qual formulário vem
 * marcado, por que o envio está bloqueado e o texto de cada situação. Sem rede e sem React.
 */
import { TEXTOS_FORMULARIOS as T } from './formularios-textos.js';

/** Nome que sugere anamnese ou ficha: vem marcado no diálogo (o CRM não tem tipo de formulário). */
const NOME_DE_ANAMNESE = /anamnese|ficha/i;

/** Data curta no fuso de São Paulo (`dd/mm/aaaa`). Vazio se a data não existe. */
export function dataCurta(instante) {
  if (!instante) {
    return '';
  }

  const data = new Date(instante);

  if (Number.isNaN(data.getTime())) {
    return '';
  }

  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(data);
}

/**
 * O formulário que vem marcado: o primeiro cujo nome fala de anamnese ou ficha; sem nenhum, o
 * primeiro da lista; sem lista, `null`.
 *
 * @param {{ id: string, nome: string }[]} formularios
 * @returns {string | null} o id
 */
export function formularioPadrao(formularios) {
  if (!Array.isArray(formularios) || formularios.length === 0) {
    return null;
  }

  const deAnamnese = formularios.find((formulario) => NOME_DE_ANAMNESE.test(formulario.nome));

  return (deAnamnese ?? formularios[0]).id;
}

/**
 * Por que o envio não pode ser feito agora, ou `null` se pode.
 *
 * @param {{
 *   papel: string | undefined,
 *   papeisQuePodem: readonly string[],
 *   janelaAberta: boolean,
 *   temPessoa: boolean,
 *   temFormularios: boolean,
 * }} estado
 * @returns {string | null} o texto que explica o bloqueio
 */
export function motivoParaNaoEnviar({
  papel,
  papeisQuePodem,
  janelaAberta,
  temPessoa,
  temFormularios,
}) {
  if (!papel || !papeisQuePodem.includes(papel)) {
    return T.motivoSemPapel;
  }

  if (!temPessoa) {
    return T.motivoSemPessoa;
  }

  if (!janelaAberta) {
    return T.motivoJanelaFechada;
  }

  if (!temFormularios) {
    return T.motivoSemFormularios;
  }

  return null;
}

/**
 * Situação de um envio, com a data que a tela mostra.
 *
 * @param {{ situacao: string | null, preenchidaEm?: string | null, enviadaEm?: string | null }} envio
 * @returns {{ rotulo: string, tom: 'ok' | 'neutro' | 'alerta' | 'indisponivel' }}
 */
export function situacaoDoEnvio(envio) {
  if (envio.situacao === null || envio.situacao === undefined) {
    return { rotulo: T.situacaoIndisponivel, tom: 'indisponivel' };
  }

  if (envio.situacao === 'preenchida') {
    const data = dataCurta(envio.preenchidaEm);

    return {
      rotulo: data ? T.preenchidaEm(data) : T.preenchida,
      tom: 'ok',
    };
  }

  if (envio.situacao === 'expirada') {
    return { rotulo: T.expirada, tom: 'alerta' };
  }

  const data = dataCurta(envio.enviadaEm);

  return { rotulo: data ? T.enviadaEm(data) : T.enviada, tom: 'neutro' };
}
