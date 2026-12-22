/**
 * @file Regras puras dos alertas da equipe (Negócio M8.3): quem vê, rótulos, valores do
 * formulário, validação e o corpo enviado (na edição, só o que mudou).
 */
import { ROLES } from '../../../lib/roles.js';

/**
 * @typedef {import('../api/alertas.api.js').Alerta} Alerta
 * @typedef {import('../api/alertas.api.js').TipoDeAlerta} TipoDeAlerta
 * @typedef {{
 *   tipo: string,
 *   tempo: string,
 *   prioridade: string,
 *   canais: string[] | null,
 *   destinatario: string,
 *   ativo: boolean,
 * }} ValoresDoAlerta  `canais: null` = segue a prioridade
 */

export const ROTA_ALERTAS = '/alertas';
export const PAPEIS_ALERTAS = Object.freeze([ROLES.DONO]);

/** Sessão de suporte lê, mas não escreve. */
export const podeEditarAlertas = (user) => user?.role === ROLES.DONO && !user?.impersonacao;

/** A preferência é da pessoa: DONO e OPERADOR, nunca o suporte no lugar dela. */
export const temPreferenciaDeResumo = (user) =>
  [ROLES.DONO, ROLES.OPERADOR].includes(user?.role) && !user?.impersonacao;

export const CANAIS = Object.freeze([
  { valor: 'sino', rotulo: 'Sino' },
  { valor: 'email', rotulo: 'E-mail na hora' },
  { valor: 'resumo', rotulo: 'Resumo diário' },
]);

export const PRIORIDADES = Object.freeze([
  { valor: 'urgente', rotulo: 'Urgente', saida: 'sino e e-mail na hora' },
  { valor: 'normal', rotulo: 'Normal', saida: 'sino e resumo diário' },
  { valor: 'informativo', rotulo: 'Informativo', saida: 'só no resumo diário' },
]);

const DESTINATARIOS = Object.freeze({
  responsavel: 'O responsável (sem ele, o proprietário)',
  dono: 'O proprietário',
});

const rotuloEm = (lista, valor) => lista.find((item) => item.valor === valor)?.rotulo ?? valor;

export const rotuloDaPrioridade = (prioridade) => rotuloEm(PRIORIDADES, prioridade);
export const rotuloDoDestinatario = (destinatario) => DESTINATARIOS[destinatario] ?? destinatario;
export const rotuloDosCanais = (canais) =>
  canais.map((canal) => rotuloEm(CANAIS, canal)).join(', ');

/** "30 minutos", "1 dia". @param {number} tempo @param {string | null} unidade */
export function rotuloDoTempo(tempo, unidade) {
  return `${tempo} ${tempo === 1 ? String(unidade).replace(/s$/, '') : unidade}`;
}

/** Título do tipo, com o tempo quando houver: é o que separa dois alertas do mesmo tipo. */
export function tituloDoAlerta(alerta, tipo) {
  const titulo = tipo?.titulo ?? alerta.tipo;

  return tipo?.tempo && alerta.tempo !== null
    ? `${titulo} (${rotuloDoTempo(alerta.tempo, tipo.unidade)})`
    : titulo;
}

/** Na ordem dos tipos do back; em cada tipo, o padrão primeiro. */
export function alertasEmOrdem(alertas, tipos) {
  const posicao = new Map(tipos.map(({ tipo }, indice) => [tipo, indice]));

  return [...alertas].sort(
    (a, b) =>
      (posicao.get(a.tipo) ?? tipos.length) - (posicao.get(b.tipo) ?? tipos.length) ||
      Number(b.padrao) - Number(a.padrao),
  );
}

/** Um alerta novo parte do padrão do tipo. @param {TipoDeAlerta} tipo @returns {ValoresDoAlerta} */
export const valoresDoTipo = (tipo) => ({
  tipo: tipo.tipo,
  tempo: tipo.tempo ? String(tipo.tempo.padrao) : '',
  prioridade: tipo.prioridade,
  canais: null,
  destinatario: tipo.destinatarios[0],
  ativo: true,
});

/** @param {Alerta} alerta @returns {ValoresDoAlerta} */
const valoresDoAlerta = (alerta) => ({
  tipo: alerta.tipo,
  tempo: alerta.tempo === null ? '' : String(alerta.tempo),
  prioridade: alerta.prioridade,
  canais: alerta.canaisEscolhidos,
  destinatario: alerta.destinatario,
  ativo: alerta.ativo,
});

/**
 * De onde o formulário parte: o alerta em edição ou o padrão do tipo, com a proposta do assistente
 * por cima.
 *
 * @param {Alerta | null} alerta
 * @param {{ dados: Record<string, any> } | null} sugestao
 * @param {TipoDeAlerta[]} tipos
 * @returns {ValoresDoAlerta}
 */
export function valoresIniciais(alerta, sugestao, tipos) {
  const dados = sugestao?.dados ?? {};
  const base = alerta
    ? valoresDoAlerta(alerta)
    : valoresDoTipo(tipos.find(({ tipo }) => tipo === dados.tipo) ?? tipos[0]);

  return {
    ...base,
    ...dados,
    tempo: Number.isInteger(dados.tempo) ? String(dados.tempo) : base.tempo,
  };
}

/** Os mesmos limites do back. @returns {Record<string, string>} erros por campo */
export function validarAlerta(valores, tipo) {
  const erros = {};

  if (tipo?.tempo) {
    const { minimo, maximo } = tipo.tempo;
    const texto = valores.tempo.trim();
    const tempo = Number(texto);

    if (!/^\d+$/.test(texto) || tempo < minimo || tempo > maximo) {
      erros.tempo = `Escolha de ${minimo} a ${maximo} ${tipo.unidade}.`;
    }
  }

  if (valores.canais?.length === 0) {
    erros.canais = 'Escolha ao menos um meio de aviso.';
  }

  return erros;
}

const mesmosCanais = (a, b) =>
  a === null || b === null
    ? a === b
    : a.length === b.length && a.every((canal) => b.includes(canal));

/**
 * O corpo do POST (tudo) ou do PUT (só o que mudou, sem `tipo`); `null` = nada mudou.
 *
 * @param {ValoresDoAlerta} valores já validados
 * @param {TipoDeAlerta} tipo
 * @param {Alerta | null} alerta
 */
export function corpoDoAlerta(valores, tipo, alerta) {
  const completo = {
    ...(tipo.tempo && { tempo: Number(valores.tempo) }),
    prioridade: valores.prioridade,
    canais: valores.canais,
    destinatario: valores.destinatario,
    ativo: valores.ativo,
  };

  if (!alerta) {
    return { tipo: valores.tipo, ...completo };
  }

  const atual = { ...alerta, canais: alerta.canaisEscolhidos };
  const mudancas = Object.entries(completo).filter(([campo, valor]) =>
    campo === 'canais' ? !mesmosCanais(valor, atual.canais) : valor !== atual[campo],
  );

  return mudancas.length > 0 ? Object.fromEntries(mudancas) : null;
}

/** O back recusou porque a lista daqui está velha: vale reler. */
const CODIGOS_DE_LISTA_VELHA = new Set(['ALERTA_LIMITE', 'ALERTA_PADRAO', 'RESOURCE_NOT_FOUND']);

/** @param {{ code?: string } | null | undefined} erro */
export const listaDesatualizada = (erro) => CODIGOS_DE_LISTA_VELHA.has(erro?.code);
