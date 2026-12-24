/**
 * @file Regras puras do painel do rascunho (S1-D01-front): o que o erro de uma ação significa,
 * o aviso depois da decisão, quais ações estão disponíveis e qual ação uma tecla pede.
 */
import { textoDoAvisoDeLimite } from '../../lib/equipes.js';
import { ESTADOS_DO_ENVIO } from '../constants.js';
import {
  ACOES_DO_RASCUNHO,
  CONFLITOS_DO_RASCUNHO,
  FILA_DE_ENVIO_FORA,
  PAPEIS_QUE_DECIDEM_RASCUNHO,
  TECLAS_DO_RASCUNHO,
} from '../rascunho-constants.js';
import { TEXTOS_RASCUNHO as T } from './rascunho-textos.js';

const HTTP_CONFLITO = 409;
const HTTP_ERRO_DO_SERVIDOR = 500;

/**
 * `details.codigo` do 409 do rascunho, ou `null` para qualquer outro erro.
 *
 * @param {unknown} erro
 * @returns {string | null}
 */
export function conflitoDoRascunho(erro) {
  const apiError = /** @type {{ status?: number, details?: { codigo?: string } }} */ (erro);
  const codigo = apiError?.status === HTTP_CONFLITO ? apiError.details?.codigo : undefined;

  return Object.values(CONFLITOS_DO_RASCUNHO).includes(codigo) ? codigo : null;
}

/**
 * O back avisou que a fila de envio está fora (R-25): a mensagem NÃO saiu e o rascunho continua
 * pendente para tentar de novo.
 *
 * @param {unknown} erro
 */
export function envioForaDaFila(erro) {
  return /** @type {{ code?: string }} */ (erro)?.code === FILA_DE_ENVIO_FORA;
}

/**
 * Falha sem resposta do back (rede) ou 5xx: não dá para saber se a mensagem saiu. A fila fora
 * (503 `QUEUE_UNAVAILABLE`) não é incerta: o back garante que nada saiu.
 *
 * @param {unknown} erro
 */
export function envioIncerto(erro) {
  const status = /** @type {{ status?: number | null }} */ (erro)?.status;

  return !envioForaDaFila(erro) && (!status || status >= HTTP_ERRO_DO_SERVIDOR);
}

/**
 * O título do erro de uma ação no rascunho.
 *
 * @param {unknown} erro
 */
export function tituloDoErroDaAcao(erro) {
  if (envioForaDaFila(erro)) {
    return T.erroFilaFora;
  }

  return envioIncerto(erro) ? T.erroIncerto : T.erroAcao;
}

/**
 * O aviso de uma decisão que o back aceitou. Aprovar e editar respondem 200 mesmo quando o envio
 * falha na hora (fila fora): aí o aviso não pode dizer que a mensagem foi enviada.
 *
 * @param {string} acao  um valor de `ACOES_DO_RASCUNHO`
 * @param {{ envioEstado?: string | null, erroMotivo?: string | null }} [envio]  ausente ao assumir
 */
export function avisoDaDecisao(acao, envio, aviso) {
  const texto =
    envio?.envioEstado === ESTADOS_DO_ENVIO.FALHOU
      ? T.envioFalhou(envio.erroMotivo)
      : T.feito[acao];

  // S3-C06: decidir o rascunho de uma conversa sem dono a assume, e pode passar do limite.
  return [texto, textoDoAvisoDeLimite(aviso)].filter(Boolean).join(' ');
}

/**
 * O que a pessoa pode fazer com o rascunho. Fora da janela de 24 h nada sai (só assumir); sem
 * texto (titular anonimizado) não há o que aprovar, só editar.
 *
 * @param {{ papel?: string, texto: string | null, janelaFechada: boolean }} entrada
 */
export function acoesDoRascunho({ papel, texto, janelaFechada }) {
  const decide = PAPEIS_QUE_DECIDEM_RASCUNHO.includes(papel);

  return {
    decide,
    [ACOES_DO_RASCUNHO.APROVAR]: decide && !janelaFechada && Boolean(texto),
    [ACOES_DO_RASCUNHO.EDITAR]: decide && !janelaFechada,
    [ACOES_DO_RASCUNHO.ASSUMIR]: decide,
  };
}

const MINUTO_MS = 60_000;
const DIA_E_HORA = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

/**
 * A linha abaixo do rascunho, com o prazo de verdade: até quando a equipe decide e o que acontece
 * depois. Sem a configuração (só o dono a lê) ou sem a data do rascunho, o texto não afirma nada.
 *
 * @param {{ criadoEm?: string } | null | undefined} rascunho
 * @param {{ prazoMinutos: number | null, acao: string, atualizadoEm?: string | null } | null | undefined} prazo
 */
export function explicacaoDoRascunho(rascunho, prazo) {
  if (!prazo || prazo.prazoMinutos === undefined) {
    return T.explicacaoSemPrazoLido;
  }

  if (prazo.prazoMinutos === null) {
    return T.semPrazo;
  }

  const criadoEm = Date.parse(rascunho?.criadoEm ?? '');
  const texto = T.comPrazo[prazo.acao];

  if (Number.isNaN(criadoEm) || !texto) {
    return T.explicacaoSemPrazoLido;
  }

  // O back só aplica o prazo ao rascunho criado depois da última mudança da configuração.
  if (criadoEm < Date.parse(prazo.atualizadoEm ?? '')) {
    return T.semPrazo;
  }

  return texto(DIA_E_HORA.format(new Date(criadoEm + prazo.prazoMinutos * MINUTO_MS)));
}

/**
 * @param {string | undefined} tecla  `event.key`
 * @returns {string | null} um valor de `ACOES_DO_RASCUNHO`
 */
export function acaoDaTecla(tecla) {
  const procurada = String(tecla ?? '').toUpperCase();

  return (
    Object.values(ACOES_DO_RASCUNHO).find((acao) => TECLAS_DO_RASCUNHO[acao] === procurada) ?? null
  );
}
