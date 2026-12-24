/**
 * @file Regras puras de validação, payloads de criação/edição, ações de estado e erros dos canais WhatsApp.
 */
import { podeVer } from '../../../lib/acesso.js';
import { ROLES } from '../../../lib/roles.js';
import { ApiError } from '../../../services/api-error.js';
import {
  ATENDIMENTO_FEATURES,
  ESTADOS_CANAL,
  PAPEIS_CANAIS,
  PAPEIS_GESTAO_BOT,
} from '../constants.js';
import { TEXTOS_CANAIS } from './canais-textos.js';

/**
 * Canais do WhatsApp (B6), regras da tela. Puro.
 *
 * O token nunca volta do back (`tokenConfigurado` diz se existe): no form ele
 * nasce vazio, vazio mantém o gravado e só `token: null` o remove (canal fora
 * de `ativo`). `estado` não é do form: é a ação da linha. Os limites
 * espelham o back, que tem a palavra final (400).
 *
 * @typedef {import('../api/canais.api.js').Canal} Canal
 * @typedef {{
 *   nome: string,
 *   phoneNumberId: string,
 *   numeroExibicao: string,
 *   wabaId: string,
 *   token: string,
 *   ativarAgora: boolean,
 * }} ValoresCanal
 */

/** Campos cujo erro do back aparece no próprio campo (ou na linha, o `estado`). */
const CAMPOS_DO_CANAL = Object.freeze([
  'nome',
  'phoneNumberId',
  'numeroExibicao',
  'wabaId',
  'token',
  'estado',
]);

/**
 * As colunas que esta pessoa vai ver, pelas mesmas permissões das consultas (`useQualidadeDosCanais`,
 * `useFilas`, `useConfiguracaoBot`): a tabela já nasce com elas.
 *
 * @param {Parameters<typeof podeVer>[1]} user
 */
export const colunasDosCanais = (user) => ({
  qualidade: podeVer({ roles: PAPEIS_CANAIS, feature: ATENDIMENTO_FEATURES.CANAL_WHATSAPP }, user),
  fila: podeVer(
    { roles: [ROLES.MASTER, ROLES.DONO, ROLES.OPERADOR], feature: ATENDIMENTO_FEATURES.INBOX },
    user,
  ),
  bot: podeVer({ roles: PAPEIS_GESTAO_BOT, feature: ATENDIMENTO_FEATURES.IA }, user),
});

const SO_DIGITOS = /^\d+$/;

/** `details.motivo` do 503 do back quando a Meta não respondeu à conferência de posse. */
const MOTIVO_META_INDISPONIVEL = 'meta_indisponivel';

const texto = (valor) => (typeof valor === 'string' ? valor.trim() : '');

/** @param {Canal | null | undefined} canal @returns {ValoresCanal} */
export function valoresDoCanal(canal) {
  return {
    nome: canal?.nome ?? '',
    phoneNumberId: canal?.phoneNumberId ?? '',
    numeroExibicao: canal?.numeroExibicao ?? '',
    wabaId: canal?.wabaId ?? '',
    // Nunca vem da resposta: o campo de senha abre sempre vazio.
    token: '',
    // Número novo já entra em uso; quem não quer, desmarca.
    ativarAgora: !canal,
  };
}

/**
 * @param {ValoresCanal} valores
 * @returns {Record<string, string>} campo → mensagem
 */
export function validarCanal(valores) {
  const erros = {};
  const nome = texto(valores.nome);
  const phoneNumberId = texto(valores.phoneNumberId);
  const wabaId = texto(valores.wabaId);
  const token = texto(valores.token);

  if (nome.length < 1 || nome.length > 100) {
    erros.nome = TEXTOS_CANAIS.erroNome;
  }

  if (!SO_DIGITOS.test(phoneNumberId) || phoneNumberId.length < 5 || phoneNumberId.length > 30) {
    erros.phoneNumberId = TEXTOS_CANAIS.erroPhoneNumberId;
  }

  if (texto(valores.numeroExibicao).length > 30) {
    erros.numeroExibicao = TEXTOS_CANAIS.erroNumeroExibicao;
  }

  if (wabaId && (!SO_DIGITOS.test(wabaId) || wabaId.length > 30)) {
    erros.wabaId = TEXTOS_CANAIS.erroWabaId;
  }

  // O back só ativa depois de conferir o número no WABA (R-30).
  if (valores.ativarAgora && !wabaId) {
    erros.wabaId = TEXTOS_CANAIS.erroWabaParaAtivar;
  }

  if (valores.ativarAgora && !token) {
    erros.token = TEXTOS_CANAIS.erroTokenParaAtivar;
  }

  if (token && (token.length < 20 || token.length > 1000)) {
    erros.token = TEXTOS_CANAIS.erroToken;
  }

  return erros;
}

/**
 * Corpo do POST: opcional vazio não vai; `estado` só ao "Ativar agora" (o
 * padrão do back é `inativo`).
 *
 * @param {ValoresCanal} valores
 */
export function payloadDeCriacao(valores) {
  const corpo = {
    nome: texto(valores.nome),
    phoneNumberId: texto(valores.phoneNumberId),
  };

  for (const campo of ['numeroExibicao', 'wabaId', 'token']) {
    const valor = texto(valores[campo]);

    if (valor) {
      corpo[campo] = valor;
    }
  }

  if (valores.ativarAgora) {
    corpo.estado = ESTADOS_CANAL.ATIVO;
  }

  return corpo;
}

/**
 * Corpo do PUT: só o que mudou. Opcional esvaziado vira `null`; token vazio
 * não vai (mantém o gravado). Nada mudou = `null`, e a tela não chama o PUT
 * (corpo vazio dá 400).
 *
 * @param {ValoresCanal} valores
 * @param {Canal} canal
 * @returns {Record<string, string | null> | null}
 */
export function payloadDeEdicao(valores, canal) {
  const corpo = {};

  for (const campo of ['nome', 'phoneNumberId']) {
    const valor = texto(valores[campo]);

    if (valor !== (canal[campo] ?? '')) {
      corpo[campo] = valor;
    }
  }

  for (const campo of ['numeroExibicao', 'wabaId']) {
    const valor = texto(valores[campo]);

    if (valor !== (canal[campo] ?? '')) {
      corpo[campo] = valor || null;
    }
  }

  const token = texto(valores.token);

  if (token) {
    corpo.token = token;
  }

  return Object.keys(corpo).length > 0 ? corpo : null;
}

/**
 * Se salvar vai passar pela conferência de posse na Meta (R-30): o back confere quando há token
 * e WABA no resultado e o pedido traz número, WABA ou token (na criação, sempre). Serve só para o
 * texto do botão durante o envio; quem decide é o back.
 *
 * @param {ValoresCanal} valores
 * @param {Canal | null | undefined} canal  `null` na criação
 */
export function vaiConferirNaMeta(valores, canal) {
  const wabaId = texto(valores.wabaId);
  const token = texto(valores.token);

  if (!canal) {
    return Boolean(wabaId && token);
  }

  const parcial = payloadDeEdicao(valores, canal) ?? {};
  const mudouIdentidade = ['phoneNumberId', 'wabaId', 'token'].some((campo) => campo in parcial);

  return mudouIdentidade && Boolean(wabaId) && Boolean(token || canal.tokenConfigurado);
}

/**
 * Estados que a linha oferece. Do `erro` se sai escolhendo um dos dois.
 *
 * @param {Pick<Canal, 'estado'>} canal
 * @returns {string[]}
 */
export function acoesDeEstado(canal) {
  switch (canal.estado) {
    case ESTADOS_CANAL.ATIVO:
      return [ESTADOS_CANAL.INATIVO];
    case ESTADOS_CANAL.INATIVO:
      return [ESTADOS_CANAL.ATIVO];
    default:
      return [ESTADOS_CANAL.ATIVO, ESTADOS_CANAL.INATIVO];
  }
}

/**
 * O que falta para ativar um número que não está em uso: `null` se ele já está ativo, `'ativar'` se
 * basta um clique, `'completar'` se faltam o token ou o WABA ID.
 *
 * @param {Partial<Canal> | null | undefined} canal
 */
export function pendenciaParaAtivar(canal) {
  if (!canal || canal.estado !== ESTADOS_CANAL.INATIVO) {
    return null;
  }

  return canal.tokenConfigurado && canal.wabaId ? 'ativar' : 'completar';
}

/** @param {Pick<Canal, 'estado' | 'tokenConfigurado'>} canal */
export function podeRemoverToken(canal) {
  return Boolean(canal.tokenConfigurado) && canal.estado !== ESTADOS_CANAL.ATIVO;
}

/**
 * Por que "Remover token" está travado (canal ativo com token); `null` quando
 * não está travado ou não há token.
 *
 * @param {Pick<Canal, 'estado' | 'tokenConfigurado'>} canal
 */
export function motivoSemRemover(canal) {
  return canal.tokenConfigurado && canal.estado === ESTADOS_CANAL.ATIVO
    ? TEXTOS_CANAIS.desativeAntesDeRemover
    : null;
}

const ROTULOS_ESTADO = Object.freeze({
  [ESTADOS_CANAL.ATIVO]: TEXTOS_CANAIS.estadoAtivo,
  [ESTADOS_CANAL.INATIVO]: TEXTOS_CANAIS.estadoInativo,
  [ESTADOS_CANAL.ERRO]: TEXTOS_CANAIS.estadoErro,
});

/** Estado desconhecido sai como veio. @param {string} estado */
export const rotuloDoEstado = (estado) => ROTULOS_ESTADO[estado] ?? estado;

/** Texto do botão que leva a um estado. @param {string} estado */
export const rotuloDaAcao = (estado) =>
  estado === ESTADOS_CANAL.ATIVO ? TEXTOS_CANAIS.ativar : TEXTOS_CANAIS.desativar;

/**
 * Erro do POST/PUT → `porCampo` (409 `phoneNumberId`, 400 `estado`/`token`,
 * 400 `CANAL_POSSE_NAO_CONFIRMADA` em `token`/`wabaId`…) e `geral` (para o
 * `ApiErrorAlert`, só quando nenhum campo levou a mensagem; ex.: 429 de
 * conferências demais). O 503 com `details.motivo = meta_indisponivel` diz que
 * a Meta não respondeu; o outro 503 (servidor sem a chave de cifra) vira o
 * aviso genérico de configuração.
 *
 * @param {unknown} error
 * @returns {{ porCampo: Record<string, string>, geral: ApiError | null }}
 */
export function erroDoCanal(error) {
  if (!error) {
    return { porCampo: {}, geral: null };
  }

  if (error instanceof ApiError && error.status === 503) {
    const metaFora = error.details?.motivo === MOTIVO_META_INDISPONIVEL;

    return {
      porCampo: {},
      geral: new ApiError(metaFora ? TEXTOS_CANAIS.erroMetaIndisponivel : TEXTOS_CANAIS.erroCifra, {
        status: 503,
        code: error.code,
      }),
    };
  }

  const fields = error instanceof ApiError ? error.fields : {};
  const porCampo = {};

  for (const campo of CAMPOS_DO_CANAL) {
    const mensagem = fields?.[campo]?.[0];

    if (mensagem) {
      porCampo[campo] = mensagem;
    }
  }

  return {
    porCampo,
    geral: Object.keys(porCampo).length > 0 ? null : /** @type {ApiError} */ (error),
  };
}
