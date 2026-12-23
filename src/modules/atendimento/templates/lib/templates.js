/**
 * @file Regras puras do editor de templates: variáveis `{{campo}}` e `{{n}}`, valores do formulário,
 * corpo da requisição, validação mínima, prévia e erros da API.
 */
import { ESTADOS_EDITAVEIS, TIPOS_DE_BOTAO } from '../constants.js';

const MARCADOR = /\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g;
const SO_NUMERO = /^\d+$/;
const NOME_VALIDO = /^[a-z0-9_]+$/;
const SUFIXO_DE_LINK_DINAMICO = '{{1}}';

export const podeEditar = (template) => !template || ESTADOS_EDITAVEIS.includes(template.estado);

export const podeExcluir = (template) => template.estado === 'rascunho' && !template.metaTemplateId;

export const linkDinamico = (url) => Boolean(url?.endsWith(SUFIXO_DE_LINK_DINAMICO));

/** Variáveis do texto, sem repetição, na ordem em que aparecem. */
export function variaveisDoTexto(corpo) {
  return [...new Set([...corpo.matchAll(MARCADOR)].map(([, token]) => token))];
}

export const ehVariavelNumerada = (token) => SO_NUMERO.test(token);

/** O nome em minúsculas, sem acento e com `_`, como a Meta exige. */
export function normalizarNome(texto) {
  return texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[\s-]+/g, '_')
    .replace(/[^a-z0-9_]/g, '');
}

/**
 * O que o back guarda (`{{1}}` + campo) volta a aparecer como `{{campo}}` no editor.
 *
 * @param {import('../api/templates.api').Template | null} template
 * @param {{ canalId?: string }} [padroes]
 */
export function valoresDoTemplate(template, { canalId = '' } = {}) {
  const variaveis = template?.variaveis ?? [];
  const campoDa = new Map(
    variaveis.filter((v) => v.campo).map((v) => [String(v.posicao), v.campo]),
  );
  const exemplos = {};

  for (const { posicao, campo, exemplo } of variaveis) {
    exemplos[campo ?? String(posicao)] = exemplo ?? '';
  }

  return {
    canalId: template?.canalId ?? canalId,
    nome: template?.nome ?? '',
    idioma: template?.idioma ?? 'pt_BR',
    categoria: template?.categoria ?? 'utility',
    cabecalho: template?.cabecalho ?? '',
    corpo: (template?.corpo ?? '').replace(MARCADOR, (inteiro, token) =>
      campoDa.has(token) ? `{{${campoDa.get(token)}}}` : inteiro,
    ),
    rodape: template?.rodape ?? '',
    botoes: (template?.botoes ?? []).map(({ tipo, texto, url, telefone, exemplo }) => ({
      tipo,
      texto,
      url: url ?? '',
      telefone: telefone ?? '',
      exemplo: exemplo ?? '',
    })),
    exemplos,
  };
}

function botaoParaApi({ tipo, texto, url, telefone, exemplo }) {
  const base = { tipo, texto: texto.trim() };

  if (tipo === TIPOS_DE_BOTAO.URL) {
    return {
      ...base,
      url: url.trim(),
      ...(linkDinamico(url.trim()) ? { exemplo: exemplo.trim() } : {}),
    };
  }

  return tipo === TIPOS_DE_BOTAO.TELEFONE ? { ...base, telefone: telefone.trim() } : base;
}

/** Corpo do POST; o PUT usa o mesmo sem o canal (ver `corpoDeEdicao`). */
export function corpoDeCriacao(valores) {
  const variaveis = variaveisDoTexto(valores.corpo).map((token) => {
    const exemplo = (valores.exemplos[token] ?? '').trim();

    if (ehVariavelNumerada(token)) {
      return { posicao: Number(token), exemplo };
    }

    return exemplo ? { campo: token, exemplo } : { campo: token };
  });

  return {
    canalId: valores.canalId,
    nome: valores.nome,
    idioma: valores.idioma,
    categoria: valores.categoria,
    cabecalho: valores.cabecalho.trim() || null,
    corpo: valores.corpo.trim(),
    rodape: valores.rodape.trim() || null,
    variaveis,
    botoes: valores.botoes.map(botaoParaApi),
  };
}

export function corpoDeEdicao(valores) {
  const corpo = corpoDeCriacao(valores);

  delete corpo.canalId;

  return corpo;
}

/** Só o que impede salvar o rascunho; as regras da Meta quem confere é o back, no envio. */
export function validarRascunho(valores) {
  const erros = {};

  if (!valores.canalId) {
    erros.canalId = 'Escolha o canal.';
  }

  if (!NOME_VALIDO.test(valores.nome)) {
    erros.nome = 'Informe o nome com letras minúsculas, números e _.';
  }

  if (!valores.corpo.trim()) {
    erros.corpo = 'Escreva o texto da mensagem.';
  }

  return erros;
}

/** Texto da prévia: cada variável vira o exemplo, o rótulo do campo ou o próprio marcador. */
export function textoDaPrevia(corpo, exemplos, campos) {
  const rotulos = new Map(campos.map((campo) => [campo.chave, campo.rotulo]));

  return corpo.replace(
    MARCADOR,
    (inteiro, token) => exemplos[token]?.trim() || rotulos.get(token) || inteiro,
  );
}

/** Insere `{{chave}}` na posição do cursor e devolve onde o cursor deve ficar. */
export function inserirVariavel(corpo, chave, inicio = corpo.length, fim = inicio) {
  const marcador = `{{${chave}}}`;

  return {
    texto: `${corpo.slice(0, inicio)}${marcador}${corpo.slice(fim)}`,
    cursor: inicio + marcador.length,
  };
}

/** Próximo número livre para uma variável preenchida à mão. */
export function proximoNumero(corpo) {
  const numeros = variaveisDoTexto(corpo).filter(ehVariavelNumerada).map(Number);

  return Math.max(0, ...numeros) + 1;
}

/**
 * `fields` da API (`nome`, `corpo`, `botoes.0`...) vira uma frase por campo; o que sobra é o erro
 * geral do formulário.
 */
export function errosDaApi(error) {
  const porCampo = {};

  for (const [campo, mensagens] of Object.entries(error?.fields ?? {})) {
    porCampo[campo] = [mensagens].flat().join(' ');
  }

  return { porCampo, geral: error ?? null };
}

/**
 * O texto que os Lembretes sugerem, no formato de um template, para abrir "Nova mensagem" já
 * preenchida (variáveis numeradas, com o exemplo da sugestão).
 *
 * @param {{ nome: string, idioma: string, corpo: string, botoes?: string[], exemplo?: string[],
 *   variaveis: string[] }} sugerido
 */
export const templateDoModelo = (sugerido) => ({
  nome: sugerido.nome,
  idioma: sugerido.idioma,
  categoria: 'utility',
  corpo: sugerido.corpo,
  variaveis: sugerido.variaveis.map((_, indice) => ({
    posicao: indice + 1,
    exemplo: sugerido.exemplo?.[indice] ?? '',
  })),
  botoes: (sugerido.botoes ?? []).map((texto) => ({ tipo: 'resposta_rapida', texto })),
});
