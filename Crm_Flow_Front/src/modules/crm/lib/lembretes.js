/**
 * @file Regras puras dos lembretes de tarefa (Negócio M6.2): agrupar regras por tipo, o limite de
 * 3 por tipo, inserir variável no cursor, o formulário da regra e o texto de cada envio.
 */
import { formatarInstante } from './formatadores.js';

/** Até 3 regras por tipo de tarefa: a 4ª dá 400 em `tipoAtividade`. */
export const MAX_REGRAS_POR_TIPO = 3;

export const LIMITES_LEMBRETE = Object.freeze({ ASSUNTO: 200, TEXTO: 5000, EMAIL: 255 });

export const MENSAGENS_LEMBRETE = Object.freeze({
  SEM_EMAIL_RESPOSTA: 'Configure o e-mail para respostas antes de ativar',
  LIMITE_DO_TIPO: `Este tipo já tem ${MAX_REGRAS_POR_TIPO} regras, o máximo permitido.`,
  TIPO: 'Escolha o tipo de tarefa.',
  ANTECEDENCIA: 'Escolha a antecedência.',
  ASSUNTO: 'Informe o assunto do e-mail.',
  TEXTO: 'Informe o texto do e-mail.',
  EMAIL_INVALIDO: 'Informe um e-mail válido.',
});

/**
 * Regras agrupadas pelo tipo, na ordem da lista de tipos; tipo que sumiu da lista vai no fim.
 * Dentro do grupo, da maior antecedência para a menor (a ordem em que saem).
 *
 * @param {import('../api/lembretes.api.js').RegraLembrete[]} regras
 * @param {{ key: string }[] | undefined} tipos
 * @returns {{ tipo: string, regras: import('../api/lembretes.api.js').RegraLembrete[] }[]}
 */
export function agruparRegrasPorTipo(regras, tipos) {
  const ordem = new Map((tipos ?? []).map((tipo, indice) => [tipo.key, indice]));
  const porTipo = new Map();

  for (const regra of regras ?? []) {
    porTipo.set(regra.tipoAtividade, [...(porTipo.get(regra.tipoAtividade) ?? []), regra]);
  }

  const posicao = (tipo) => ordem.get(tipo) ?? Number.MAX_SAFE_INTEGER;

  return [...porTipo.entries()]
    .sort(([a], [b]) => posicao(a) - posicao(b) || a.localeCompare(b))
    .map(([tipo, lista]) => ({
      tipo,
      regras: [...lista].sort((a, b) => b.antecedenciaMinutos - a.antecedenciaMinutos),
    }));
}

/**
 * @param {import('../api/lembretes.api.js').RegraLembrete[]} regras
 * @param {string} tipo
 * @param {string} [ignorarId] a regra em edição não conta contra o próprio tipo
 */
export function podeCriarNoTipo(regras, tipo, ignorarId) {
  const doTipo = (regras ?? []).filter(
    (regra) => regra.tipoAtividade === tipo && regra.id !== ignorarId,
  );

  return doTipo.length < MAX_REGRAS_POR_TIPO;
}

/** @param {import('../api/lembretes.api.js').RegraLembrete[] | undefined} regras */
export const temRegraAtiva = (regras) => (regras ?? []).some((regra) => regra.ativo);

/**
 * @param {import('../api/lembretes.api.js').OpcaoAntecedencia[] | undefined} opcoes
 * @param {number} minutos
 */
export function rotuloDaAntecedencia(opcoes, minutos) {
  return (opcoes ?? []).find((opcao) => opcao.minutos === minutos)?.label ?? `${minutos} minutos`;
}

/**
 * Troca a seleção `[inicio, fim)` pela variável; o cursor vai para logo depois dela.
 *
 * @param {string} texto
 * @param {number | null | undefined} inicio
 * @param {number | null | undefined} fim
 * @param {string} variavel
 * @returns {{ texto: string, cursor: number }}
 */
export function inserirVariavel(texto, inicio, fim, variavel) {
  const atual = texto ?? '';
  const de = Number.isInteger(inicio) ? Math.min(Math.max(inicio, 0), atual.length) : atual.length;
  const ate = Number.isInteger(fim) ? Math.min(Math.max(fim, de), atual.length) : de;

  return {
    texto: `${atual.slice(0, de)}${variavel}${atual.slice(ate)}`,
    cursor: de + variavel.length,
  };
}

/** O assunto não aceita quebra de linha (colar um texto com Enter, por exemplo). */
export const semQuebraDeLinha = (texto) => String(texto ?? '').replace(/[\r\n]+/g, ' ');

/**
 * Valores do formulário de uma regra (nova ou existente).
 *
 * @param {import('../api/lembretes.api.js').RegraLembrete | null | undefined} regra
 * @param {{ tipo?: string, antecedencia?: number }} [padroes]
 */
export function valoresDaRegra(regra, { tipo = '', antecedencia = null } = {}) {
  return {
    tipoAtividade: regra?.tipoAtividade ?? tipo,
    antecedenciaMinutos: regra?.antecedenciaMinutos ?? antecedencia,
    assunto: regra?.assunto ?? '',
    texto: regra?.texto ?? '',
    ativo: regra?.ativo ?? true,
  };
}

/** Validação só de UX; quem valida é o back. */
export function validarRegra(valores) {
  const erros = {};

  if (!valores.tipoAtividade) {
    erros.tipoAtividade = MENSAGENS_LEMBRETE.TIPO;
  }

  if (!Number.isInteger(valores.antecedenciaMinutos)) {
    erros.antecedenciaMinutos = MENSAGENS_LEMBRETE.ANTECEDENCIA;
  }

  if (!valores.assunto.trim()) {
    erros.assunto = MENSAGENS_LEMBRETE.ASSUNTO;
  }

  if (!valores.texto.trim()) {
    erros.texto = MENSAGENS_LEMBRETE.TEXTO;
  }

  return erros;
}

/**
 * Corpo do POST (nova) ou o diff do PUT (edição); `null` = nada mudou.
 *
 * @param {ReturnType<typeof valoresDaRegra>} valores
 * @param {import('../api/lembretes.api.js').RegraLembrete | null | undefined} original
 */
export function payloadDaRegra(valores, original) {
  const corpo = {
    tipoAtividade: valores.tipoAtividade,
    antecedenciaMinutos: valores.antecedenciaMinutos,
    assunto: semQuebraDeLinha(valores.assunto).trim(),
    texto: valores.texto.trim(),
    ativo: valores.ativo,
  };

  if (!original) {
    return { ...corpo, canal: 'email' };
  }

  const diff = Object.fromEntries(
    Object.entries(corpo).filter(([chave, valor]) => original[chave] !== valor),
  );

  return Object.keys(diff).length > 0 ? diff : null;
}

/** E-mail para respostas: `''` vira `null` (apaga). @param {string} texto */
export const emailRespostaParaEnvio = (texto) => texto.trim().toLowerCase() || null;

/** Checagem só de UX, como a do back (`z.email`). @param {string} texto */
export const emailValido = (texto) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(texto.trim());

/**
 * Apagar o e-mail com regra ativa: os envios passam a falhar (`sem_email_resposta`).
 *
 * @param {string} texto o que está no campo
 * @param {import('../api/lembretes.api.js').RegraLembrete[] | undefined} regras
 */
export const avisoSemEmailResposta = (texto, regras) => !texto.trim() && temRegraAtiva(regras);

/** Texto de cada `estado`/`motivo` do histórico de envios (tabela do handoff). */
const TEXTO_DO_MOTIVO = Object.freeze({
  opt_out_email: 'Não enviado: o contato pediu para não receber e-mails',
  superada: 'Não enviado: há outro lembrete mais próximo da data',
  sem_email: 'Não enviado: o contato não tem e-mail',
  sem_email_resposta: 'Não enviado: configure o e-mail para respostas',
  erro_smtp: 'Não foi possível entregar o e-mail',
});

/** Tom do envio na lista: sucesso, em andamento, neutro (ignorado) ou falha. */
export const TOM_DO_ENVIO = Object.freeze({
  enviado: 'sucesso',
  enviando: 'andamento',
  ignorado: 'neutro',
  falhou: 'falha',
});

/**
 * @param {import('../api/lembretes.api.js').EnvioLembrete} envio
 * @returns {string}
 */
export function textoDoEnvio(envio) {
  if (envio.estado === 'enviado') {
    const quando = formatarInstante(envio.enviadoEm);
    const para = envio.destinatario ? ` para ${envio.destinatario}` : '';

    return `Lembrete enviado${para}${quando ? ` em ${quando}` : ''}`;
  }

  if (envio.estado === 'enviando') {
    return 'Enviando…';
  }

  if (envio.motivo && Object.hasOwn(TEXTO_DO_MOTIVO, envio.motivo)) {
    return TEXTO_DO_MOTIVO[envio.motivo];
  }

  return envio.estado === 'ignorado' ? 'Não enviado' : 'Não foi possível enviar o lembrete';
}
