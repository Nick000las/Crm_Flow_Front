/**
 * @file Página pública do formulário (FM3/FM4, `/f/:token`, sem login). Os campos usam os
 * controles do CRM: aqui, o item vira o `Campo` que eles esperam, e os valores vão e voltam no
 * formato da ficha.
 */
import { CAMADA } from '../constants.js';
import { paraValorDeApi, paraValorDeForm } from './form-lead.js';

/**
 * Página pública do formulário (FM3/FM4, `/f/:token`, sem login). Os campos
 * usam os controles do CRM: aqui, o item vira o `Campo` que eles esperam, e os
 * valores vão e voltam no formato da ficha.
 *
 * @typedef {{ label: string, tipo: string, opcoes: string[] | null, opcoesLista?: { key: string, label: string }[] }} RetratoDoCampo
 * @typedef {{
 *   campoId: string, obrigatorio: boolean, campo: RetratoDoCampo, valor: unknown,
 * }} ItemPublicoDeCampo  `valor`: o salvo, quando o dono marcou "vem preenchido"
 * @typedef {{
 *   pergunta: { id: string, rotulo: string, ajuda: string | null, tipo: string, opcoes: string[] | null },
 *   obrigatorio: boolean,
 * }} ItemPublicoDePergunta
 * @typedef {ItemPublicoDeCampo | ItemPublicoDePergunta} ItemPublico
 * @typedef {{
 *   introducao: string | null,
 *   termo: string,
 *   secoes: { titulo: string | null, itens: ItemPublico[] }[],
 * }} VersaoPublica
 * @typedef {'titular' | 'responsavel'} QuemPreenche
 * @typedef {{ aceite: boolean, preenchidoPor: QuemPreenche, nomeResponsavel: string }} Envio
 */

export const QUEM_PREENCHE = Object.freeze({ TITULAR: 'titular', RESPONSAVEL: 'responsavel' });

const STATUS_INDISPONIVEL = 404;
const STATUS_MUITAS_TENTATIVAS = 429;
const PREFIXO_RESPOSTA = 'respostas.';

export const MENSAGENS_PUBLICAS = Object.freeze({
  INDISPONIVEL: 'Este link não está mais disponível. Peça um novo a quem enviou.',
  MUITAS_TENTATIVAS: 'Muitas tentativas. Aguarde um minuto e tente de novo.',
  GENERICA: 'Não foi possível carregar o formulário.',
  ERRO_ENVIO:
    'Não foi possível enviar suas respostas. Suas respostas continuam preenchidas — tente novamente.',
  OBRIGATORIA: 'Responda esta pergunta',
  ACEITE: 'É preciso aceitar o termo para enviar',
  RESPONSAVEL: 'Informe o nome de quem está preenchendo',
});

/** @param {ItemPublico} item */
const ehPerguntaPublica = (item) => 'pergunta' in item;

/** A chave do item no corpo do envio e nos erros: `campoId` ou `pergunta.id`. */
export function chaveDoItem(item) {
  return ehPerguntaPublica(item) ? item.pergunta.id : item.campoId;
}

/** @param {VersaoPublica} versao */
const itensDe = (versao) => versao.secoes.flatMap((secao) => secao.itens);

/**
 * O item no formato `Campo` do `CampoDinamico`. Sem `opcoesLista`, a opção já
 * é o texto escrito (como na Camada 3): não passa por `humanizar`.
 *
 * @param {ItemPublico} item
 * @returns {import('../types.js').Campo & { ajuda: string | null }}
 */
export function campoDoItem(item) {
  const dados = ehPerguntaPublica(item)
    ? { label: item.pergunta.rotulo, tipo: item.pergunta.tipo, opcoes: item.pergunta.opcoes }
    : item.campo;

  return {
    chave: chaveDoItem(item),
    label: dados.label,
    tipo: dados.tipo,
    camada: dados.opcoesLista ? CAMADA.CAMADA_2 : CAMADA.CAMADA_3,
    obrigatorio: item.obrigatorio,
    ordem: 0,
    opcoes: dados.opcoes ?? null,
    ...(dados.opcoesLista && { opcoesLista: dados.opcoesLista }),
    ajuda: ehPerguntaPublica(item) ? item.pergunta.ajuda : null,
  };
}

/**
 * O que o form mostra de início: o valor pré-preenchido; a pergunta vem vazia.
 *
 * @param {VersaoPublica} versao
 * @returns {Record<string, unknown>}
 */
export function valoresIniciais(versao) {
  return Object.fromEntries(
    itensDe(versao).map((item) => {
      const { tipo } = campoDoItem(item);
      const valor = ehPerguntaPublica(item) ? null : item.valor;

      return [chaveDoItem(item), paraValorDeForm(tipo, valor)];
    }),
  );
}

/**
 * Corpo do `POST /public/f/:token/respostas`. Campo vazio fica de fora: ele
 * nunca apaga o que a pessoa já tem.
 *
 * @param {VersaoPublica} versao
 * @param {Record<string, unknown>} valores
 * @param {Envio} envio
 */
export function corpoDoEnvio(versao, valores, envio) {
  const respostas = {};

  for (const item of itensDe(versao)) {
    const chave = chaveDoItem(item);
    const valor = paraValorDeApi(campoDoItem(item).tipo, valores[chave]);

    if (valor !== null && valor !== undefined) {
      respostas[chave] = valor;
    }
  }

  const comResponsavel = envio.preenchidoPor === QUEM_PREENCHE.RESPONSAVEL;

  return {
    respostas,
    aceite: envio.aceite,
    preenchidoPor: envio.preenchidoPor,
    ...(comResponsavel && { nomeResponsavel: envio.nomeResponsavel.trim() }),
  };
}

/**
 * Só UX, antes de gastar um envio; quem decide é o back. Número inválido fica
 * para o back responder no campo.
 *
 * @param {VersaoPublica} versao
 * @param {Record<string, unknown>} valores
 * @param {Envio} envio
 * @returns {{ porChave: Record<string, string>, aceite?: string, nomeResponsavel?: string }}
 */
export function validarEnvio(versao, valores, envio) {
  const porChave = {};

  for (const item of itensDe(versao).filter((atual) => atual.obrigatorio)) {
    const chave = chaveDoItem(item);
    const valor = paraValorDeApi(campoDoItem(item).tipo, valores[chave]);

    if (valor === null || valor === undefined) {
      porChave[chave] = MENSAGENS_PUBLICAS.OBRIGATORIA;
    }
  }

  return {
    porChave,
    ...(!envio.aceite && { aceite: MENSAGENS_PUBLICAS.ACEITE }),
    ...(envio.preenchidoPor === QUEM_PREENCHE.RESPONSAVEL &&
      !envio.nomeResponsavel.trim() && { nomeResponsavel: MENSAGENS_PUBLICAS.RESPONSAVEL }),
  };
}

/** @param {ReturnType<typeof validarEnvio>} erros */
export function temErros(erros) {
  return Object.keys(erros.porChave).length > 0 || Boolean(erros.aceite || erros.nomeResponsavel);
}

/**
 * 400 do envio → onde mostrar. O link continua valendo.
 *
 * @param {Record<string, string[]> | null | undefined} fields
 * @returns {ReturnType<typeof validarEnvio> & { outros: string[] }}
 */
export function errosDoEnvio(fields) {
  const erros = { porChave: {}, outros: [] };

  for (const [caminho, mensagens] of Object.entries(fields ?? {})) {
    const mensagem = Array.isArray(mensagens) ? mensagens[0] : String(mensagens);

    if (caminho.startsWith(PREFIXO_RESPOSTA)) {
      erros.porChave[caminho.slice(PREFIXO_RESPOSTA.length)] = mensagem;
    } else if (caminho === 'aceite' || caminho === 'nomeResponsavel') {
      erros[caminho] = mensagem;
    } else {
      erros.outros.push(mensagem);
    }
  }

  return erros;
}

/**
 * A mensagem de um erro que fecha a página. Não diferencia por que o link
 * acabou: a API responde igual para vencido, cancelado e respondido.
 *
 * @param {{ status?: number | null, retryAfter?: number | null } | null | undefined} erro
 * @returns {{ texto: string, tentarDeNovo: boolean } | null} `null` = não fecha a página
 */
export function mensagemDoErroPublico(erro) {
  if (!erro) {
    return null;
  }

  if (erro.status === STATUS_INDISPONIVEL) {
    return { texto: MENSAGENS_PUBLICAS.INDISPONIVEL, tentarDeNovo: false };
  }

  if (erro.status === STATUS_MUITAS_TENTATIVAS) {
    const segundos = Number(erro.retryAfter);
    const texto =
      segundos > 0
        ? `Muitas tentativas. Aguarde ${segundos} segundos e tente de novo.`
        : MENSAGENS_PUBLICAS.MUITAS_TENTATIVAS;

    return { texto, tentarDeNovo: true };
  }

  return { texto: MENSAGENS_PUBLICAS.GENERICA, tentarDeNovo: true };
}

/**
 * Só o 404 encerra o formulário no envio (link vencido, revogado ou já respondido).
 * Falhas de rede, 5xx ou 429 mantêm o formulário montado para preservar o rascunho.
 *
 * @param {{ status?: number | null } | null | undefined} erro
 */
export function erroFechaFormularioPublico(erro) {
  return Boolean(erro && erro.status === STATUS_INDISPONIVEL);
}

/**
 * Mensagem inline para falha transitória no envio, mantendo as respostas preenchidas.
 *
 * @param {{ status?: number | null, retryAfter?: number | null } | null | undefined} erro
 * @returns {string | null}
 */
export function mensagemDoErroDeEnvio(erro) {
  if (!erro) {
    return null;
  }

  if (erro.status === STATUS_MUITAS_TENTATIVAS) {
    return mensagemDoErroPublico(erro)?.texto ?? MENSAGENS_PUBLICAS.MUITAS_TENTATIVAS;
  }

  return MENSAGENS_PUBLICAS.ERRO_ENVIO;
}

const PREFIXO_RASCUNHO = 'crm:formulario-publico:rascunho:';

/** Hash determinístico (FNV-1a 32-bit) para isolar o rascunho sem gravar o token cru no storage. */
export function chaveDoRascunhoPublico(token) {
  let hash = 0x811c9dc5;
  const texto = String(token ?? '');

  for (let indice = 0; indice < texto.length; indice += 1) {
    hash ^= texto.charCodeAt(indice);
    hash = Math.imul(hash, 0x01000193);
  }

  return `${PREFIXO_RASCUNHO}${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

function storagePadrao() {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * Restaura o rascunho salvo em `sessionStorage` para esta aba, mantendo apenas
 * chaves válidas da versão atual do formulário.
 *
 * @param {string} token
 * @param {VersaoPublica} versao
 * @param {Pick<Storage, 'getItem'> | null} [storage]
 */
export function lerRascunhoPublico(token, versao, storage = storagePadrao()) {
  const base = valoresIniciais(versao);
  const padrao = {
    valores: base,
    aceite: false,
    preenchidoPor: QUEM_PREENCHE.TITULAR,
    nomeResponsavel: '',
  };

  if (!token || !storage) {
    return padrao;
  }

  try {
    const bruto = storage.getItem(chaveDoRascunhoPublico(token));

    if (!bruto) {
      return padrao;
    }

    const salvo = JSON.parse(bruto);

    if (!salvo || typeof salvo !== 'object') {
      return padrao;
    }

    const valores = { ...base };

    if (salvo.valores && typeof salvo.valores === 'object') {
      for (const chave of Object.keys(base)) {
        if (Object.hasOwn(salvo.valores, chave)) {
          valores[chave] = salvo.valores[chave];
        }
      }
    }

    const preenchidoPor =
      salvo.preenchidoPor === QUEM_PREENCHE.RESPONSAVEL
        ? QUEM_PREENCHE.RESPONSAVEL
        : QUEM_PREENCHE.TITULAR;

    return {
      valores,
      aceite: salvo.aceite === true,
      preenchidoPor,
      nomeResponsavel: typeof salvo.nomeResponsavel === 'string' ? salvo.nomeResponsavel : '',
    };
  } catch {
    return padrao;
  }
}

/**
 * Persiste o rascunho temporário na aba (`sessionStorage`). Falhas de cota ou
 * modo privado são ignoradas sem interromper o preenchimento.
 *
 * @param {string} token
 * @param {{ valores: Record<string, unknown>, aceite: boolean, preenchidoPor: QuemPreenche, nomeResponsavel: string }} rascunho
 * @param {Pick<Storage, 'setItem'> | null} [storage]
 */
export function salvarRascunhoPublico(token, rascunho, storage = storagePadrao()) {
  if (!token || !storage) {
    return;
  }

  try {
    storage.setItem(chaveDoRascunhoPublico(token), JSON.stringify(rascunho));
  } catch {
    // Storage indisponível (navegação privada/cota cheia): o formulário segue em memória.
  }
}

/**
 * Remove o rascunho temporário após envio confirmado ou encerramento do link.
 *
 * @param {string} token
 * @param {Pick<Storage, 'removeItem'> | null} [storage]
 */
export function limparRascunhoPublico(token, storage = storagePadrao()) {
  if (!token || !storage) {
    return;
  }

  try {
    storage.removeItem(chaveDoRascunhoPublico(token));
  } catch {
    // Ignora falha de acesso ao storage.
  }
}
