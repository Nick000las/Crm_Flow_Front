/**
 * @file Regras puras das respostas rápidas (S2-G03, INB-05): o "/" do compositor, a busca por
 * atalho ou título e a troca das variáveis do contato (com fallback) pelo texto final. O texto
 * vai para o campo, onde a pessoa revisa e edita antes de enviar.
 */
import {
  FALLBACK_DAS_VARIAVEIS,
  LIMITES_DAS_RESPOSTAS_RAPIDAS,
  MAXIMO_DE_SUGESTOES,
  VARIAVEIS_DA_RESPOSTA,
} from '../respostas-rapidas-constants.js';
import { TEXTOS_RESPOSTAS_RAPIDAS as T } from './respostas-rapidas-textos.js';

const TOKEN = /\{\{\s*([a-zA-Z_]*)\s*(?:\|([^{}]*))?\}\}/g;
const COMANDO = /^\/([a-z0-9_-]*)$/i;

/**
 * O que a pessoa digitou depois da "/", se o campo é só o comando (`/`, `/ol`); senão `null`.
 * O comando só vale como texto inteiro do campo: uma barra no meio de uma frase é só uma barra.
 *
 * @param {string} texto
 * @returns {string | null}
 */
export function consultaDoComando(texto) {
  const achou = COMANDO.exec(texto);

  return achou ? achou[1].toLowerCase() : null;
}

/** @param {string} valor */
const semAcento = (valor) => valor.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/**
 * As respostas ativas que casam com a consulta: atalho que começa com ela primeiro, depois atalho
 * ou título que a contém. Sem consulta, as primeiras por atalho.
 *
 * @param {import('../api/respostas-rapidas.api').RespostaRapida[]} respostas
 * @param {string} consulta
 * @param {number} [limite]
 */
export function filtrarRespostas(respostas, consulta, limite = MAXIMO_DE_SUGESTOES) {
  const busca = semAcento(consulta);
  const ativas = respostas.filter((resposta) => resposta.ativa !== false);

  if (!busca) {
    return ativas.slice(0, limite);
  }

  const comeca = [];
  const contem = [];

  for (const resposta of ativas) {
    if (resposta.atalho.startsWith(busca)) {
      comeca.push(resposta);
    } else if (resposta.atalho.includes(busca) || semAcento(resposta.titulo).includes(busca)) {
      contem.push(resposta);
    }
  }

  return [...comeca, ...contem].slice(0, limite);
}

/**
 * Os dados que as variáveis usam: o contato da conversa e quem atende.
 *
 * @param {{ pessoa?: { nome?: string | null } | null, contato?: { nomePerfil?: string | null, telefone?: string | null } | null } | null | undefined} conversa
 * @param {{ nome?: string | null, name?: string | null } | null | undefined} usuario
 * @returns {{ nome: string, telefone: string, atendente: string }}
 */
export function contextoDasVariaveis(conversa, usuario) {
  return {
    nome: conversa?.pessoa?.nome?.trim() || conversa?.contato?.nomePerfil?.trim() || '',
    telefone: conversa?.contato?.telefone?.trim() || '',
    atendente: (usuario?.nome ?? usuario?.name ?? '').trim(),
  };
}

/** @param {string} nome */
const primeiroNome = (nome) => nome.split(/\s+/)[0] ?? '';

/**
 * Troca `{{variavel}}` e `{{variavel|fallback}}` pelos dados. O dado vazio usa o fallback do
 * próprio texto; sem ele, o padrão da variável. Variável desconhecida fica como está (o back não
 * deixa salvar uma, mas o texto pode ter vindo de outra versão).
 *
 * @param {string} texto
 * @param {{ nome?: string, telefone?: string, atendente?: string }} contexto
 * @returns {string}
 */
export function preencherVariaveis(texto, contexto) {
  const valores = {
    nome: contexto.nome?.trim() ?? '',
    primeiro_nome: primeiroNome(contexto.nome?.trim() ?? ''),
    telefone: contexto.telefone?.trim() ?? '',
    atendente: contexto.atendente?.trim() ?? '',
  };

  return texto.replace(TOKEN, (inteiro, nome, fallback) => {
    const chave = nome.toLowerCase();

    if (!VARIAVEIS_DA_RESPOSTA.includes(chave)) {
      return inteiro;
    }

    return valores[chave] || fallback?.trim() || FALLBACK_DAS_VARIAVEIS[chave];
  });
}

/**
 * Valida o formulário da resposta antes de enviar ao back (que confere de novo).
 *
 * @param {{ atalho: string, titulo: string, texto: string }} campos
 * @returns {{ atalho?: string, titulo?: string, texto?: string }}  vazio quando está tudo certo
 */
export function validarResposta({ atalho, titulo, texto }) {
  const erros = {};
  const limpo = normalizarAtalho(atalho);

  if (!limpo) {
    erros.atalho = T.erroAtalhoVazio;
  } else if (
    !new RegExp(`^[a-z0-9_-]{1,${LIMITES_DAS_RESPOSTAS_RAPIDAS.ATALHO_MAXIMO}}$`).test(limpo)
  ) {
    erros.atalho = T.erroAtalhoInvalido(LIMITES_DAS_RESPOSTAS_RAPIDAS.ATALHO_MAXIMO);
  }

  if (!titulo.trim()) {
    erros.titulo = T.erroTituloVazio;
  }

  if (!texto.trim()) {
    erros.texto = T.erroTextoVazio;
  } else if (texto.trim().length > LIMITES_DAS_RESPOSTAS_RAPIDAS.TEXTO_MAXIMO) {
    erros.texto = T.erroTextoGrande(LIMITES_DAS_RESPOSTAS_RAPIDAS.TEXTO_MAXIMO);
  } else {
    const problema = problemaNasVariaveis(texto);

    if (problema) {
      erros.texto = problema;
    }
  }

  return erros;
}

/** O atalho como o back guarda: sem a barra, em minúsculas. @param {string} atalho */
export function normalizarAtalho(atalho) {
  return atalho.trim().toLowerCase().replace(/^\/+/, '');
}

/**
 * A mensagem do primeiro problema nas variáveis do texto, ou `null`.
 *
 * @param {string} texto
 * @returns {string | null}
 */
export function problemaNasVariaveis(texto) {
  for (const [, nome] of texto.matchAll(TOKEN)) {
    if (!VARIAVEIS_DA_RESPOSTA.includes(nome)) {
      return T.erroVariavelDesconhecida(nome);
    }
  }

  const restante = texto.replace(TOKEN, '');

  return restante.includes('{{') || restante.includes('}}') ? T.erroVariavelMalFormada : null;
}

/** Quem pode cadastrar respostas. @param {string | undefined} papel @param {readonly string[]} permitidos */
export function podeGerenciarRespostas(papel, permitidos) {
  return Boolean(papel) && permitidos.includes(papel);
}

/**
 * Move o destaque da lista de sugestões, dando a volta nas pontas.
 *
 * @param {number} atual
 * @param {number} total
 * @param {1 | -1} passo
 */
export function moverIndice(atual, total, passo) {
  if (total <= 0) {
    return 0;
  }

  return (atual + passo + total) % total;
}
