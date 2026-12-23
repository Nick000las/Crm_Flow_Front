/**
 * @file Regras puras de "O que mais conta" (S2-E06): o formulário (números como texto, para o campo
 * aceitar "-" no meio da digitação), a validação antes do envio (o back valida de novo), o corpo do
 * PUT e da prévia, o ajuste das faixas e o texto da prévia ("Hoje 12 pessoas estão em Quente; com
 * esta mudança, 18"). Sem rede e sem React.
 */
import { ROLES } from '../../../lib/roles.js';
import { SINAL_DE_MENOS } from '../../crm/lib/pontuacao.js';
import { TEXTOS_PONTUACAO_CONFIG as T } from './pontuacao-textos.js';

/** Quem lê a regra (o back devolve 403 ao MASTER) e quem altera (só o DONO). */
export const PAPEIS_QUE_LEEM_PONTUACAO = Object.freeze([ROLES.DONO, ROLES.OPERADOR]);
export const PAPEIS_QUE_EDITAM_PONTUACAO = Object.freeze([ROLES.DONO]);

/** Mesmos limites do back. */
export const LIMITES_DA_PONTUACAO = Object.freeze({
  pontosMinimo: -50,
  pontosMaximo: 50,
  faixasMinimo: 2,
  faixasMaximo: 5,
  rotuloMaximo: 20,
  notaMaxima: 100,
  diasMaximo: 365,
  passosMaximo: 6,
});

/** Atraso (ms) entre a última mudança na tela e o pedido da prévia. */
export const ATRASO_DA_PREVIA_MS = 600;

/** Sinais simples: `chave` do peso, na ordem em que aparecem na tela. */
export const CHAVES_DOS_SINAIS_SIMPLES = Object.freeze([
  'campos',
  'perguntouPreco',
  'pediuOrcamento',
  'pediuAgendamento',
  'respondeuRapido',
  'objecao',
  'origemAnuncio',
]);

/** Chaves das intenções, na ordem da tela (as chaves são fixas no back). */
export const CHAVES_DAS_INTENCOES = Object.freeze(Object.keys(T.intencoes));

/**
 * Lê um inteiro digitado; aceita o menos comum e o tipográfico. `null` = não é inteiro.
 *
 * @param {string | number} texto
 * @returns {number | null}
 */
export function lerInteiro(texto) {
  const limpo = String(texto ?? '')
    .trim()
    .replace(SINAL_DE_MENOS, '-')
    .replace(/^\+/, '');

  return /^-?\d+$/.test(limpo) ? Number(limpo) : null;
}

/** Id estável do campo a partir do caminho do corpo (`pesos.base` vira `pontuacao-pesos-base`). */
export const idDoCampoDePontuacao = (caminho) => `pontuacao-${caminho.replaceAll('.', '-')}`;

/** @param {number | string} valor */
const paraTexto = (valor) => String(valor ?? '');

/**
 * O formulário nasce da regra do back: os números viram texto.
 *
 * @param {import('../api/pontuacao.api').CorpoDaPontuacao} corpo
 */
export function formularioDaRegra(corpo) {
  const { pesos } = corpo;

  return {
    ativo: corpo.ativo === true,
    pesos: {
      base: paraTexto(pesos.base),
      ...Object.fromEntries(
        CHAVES_DOS_SINAIS_SIMPLES.map((chave) => [chave, paraTexto(pesos[chave])]),
      ),
      trocasPorMensagem: paraTexto(pesos.trocasPorMensagem),
      trocasMaximo: paraTexto(pesos.trocasMaximo),
      intencoes: Object.fromEntries(
        CHAVES_DAS_INTENCOES.map((chave) => [chave, paraTexto(pesos.intencoes?.[chave] ?? 0)]),
      ),
      semResposta: (pesos.semResposta ?? []).map((passo) => ({
        aPartirDeDias: paraTexto(passo.aPartirDeDias),
        pontos: paraTexto(passo.pontos),
      })),
    },
    faixas: corpo.faixas.map((faixa) => ({
      chave: faixa.chave,
      rotulo: faixa.rotulo,
      minimo: paraTexto(faixa.minimo),
      cor: faixa.cor,
    })),
  };
}

/** @param {string | number} texto @param {string} caminho @param {Record<string, string>} erros */
function validarPontos(texto, caminho, erros) {
  const numero = lerInteiro(texto);
  const { pontosMinimo, pontosMaximo } = LIMITES_DA_PONTUACAO;

  if (numero === null) {
    erros[caminho] = 'Digite um número inteiro.';
  } else if (numero < pontosMinimo || numero > pontosMaximo) {
    erros[caminho] =
      `Use um valor de ${SINAL_DE_MENOS}${Math.abs(pontosMinimo)} a ${pontosMaximo}.`;
  }
}

/** @param {ReturnType<typeof formularioDaRegra>['pesos']['semResposta']} passos @param {Record<string, string>} erros */
function validarPassos(passos, erros) {
  let anterior = -1;

  passos.forEach((passo, indice) => {
    const dias = lerInteiro(passo.aPartirDeDias);
    const caminho = `pesos.semResposta.${indice}.aPartirDeDias`;

    if (dias === null || dias < 0 || dias > LIMITES_DA_PONTUACAO.diasMaximo) {
      erros[caminho] = `Use de 0 a ${LIMITES_DA_PONTUACAO.diasMaximo} dias.`;
    } else if (indice === 0 && dias !== 0) {
      erros[caminho] = 'O primeiro passo começa em 0 dias.';
    } else if (dias <= anterior) {
      erros[caminho] = 'Use um número de dias maior que o do passo anterior.';
    }

    if (dias !== null) {
      anterior = dias;
    }

    validarPontos(passo.pontos, `pesos.semResposta.${indice}.pontos`, erros);
  });
}

/** @param {ReturnType<typeof formularioDaRegra>['faixas']} faixas @param {Record<string, string>} erros */
function validarFaixas(faixas, erros) {
  const { faixasMinimo, faixasMaximo, rotuloMaximo, notaMaxima } = LIMITES_DA_PONTUACAO;
  let anterior = -1;

  if (faixas.length < faixasMinimo || faixas.length > faixasMaximo) {
    erros.faixas = `Use de ${faixasMinimo} a ${faixasMaximo} faixas.`;
  }

  faixas.forEach((faixa, indice) => {
    const nome = faixa.rotulo.trim();
    const minimo = lerInteiro(faixa.minimo);

    if (!nome) {
      erros[`faixas.${indice}.rotulo`] = 'Dê um nome à faixa.';
    } else if (nome.length > rotuloMaximo) {
      erros[`faixas.${indice}.rotulo`] = `Use até ${rotuloMaximo} letras.`;
    }

    if (minimo === null || minimo < 0 || minimo > notaMaxima) {
      erros[`faixas.${indice}.minimo`] = `Use um número de 0 a ${notaMaxima}.`;
    } else if (indice === 0 && minimo !== 0) {
      erros[`faixas.${indice}.minimo`] = 'A primeira faixa começa em 0.';
    } else if (minimo <= anterior) {
      erros[`faixas.${indice}.minimo`] = 'Use um número maior que o da faixa anterior.';
    }

    if (minimo !== null) {
      anterior = minimo;
    }
  });
}

/**
 * Valida o formulário antes do envio. As chaves de `erros` seguem o caminho do corpo
 * (`pesos.base`, `pesos.intencoes.compra`, `faixas.1.minimo`, `faixas`), o mesmo do back.
 *
 * @param {ReturnType<typeof formularioDaRegra>} form
 * @returns {{ valido: boolean, erros: Record<string, string> }}
 */
export function validarFormulario(form) {
  /** @type {Record<string, string>} */
  const erros = {};
  const { pesos } = form;

  validarPontos(pesos.base, 'pesos.base', erros);

  for (const chave of CHAVES_DOS_SINAIS_SIMPLES) {
    validarPontos(pesos[chave], `pesos.${chave}`, erros);
  }

  validarPontos(pesos.trocasPorMensagem, 'pesos.trocasPorMensagem', erros);
  validarPontos(pesos.trocasMaximo, 'pesos.trocasMaximo', erros);

  for (const chave of CHAVES_DAS_INTENCOES) {
    validarPontos(pesos.intencoes[chave], `pesos.intencoes.${chave}`, erros);
  }

  validarPassos(pesos.semResposta, erros);
  validarFaixas(form.faixas, erros);

  return { valido: Object.keys(erros).length === 0, erros };
}

/**
 * O corpo do PUT e da prévia: números de verdade, só as chaves do contrato.
 *
 * @param {ReturnType<typeof formularioDaRegra>} form
 * @returns {import('../api/pontuacao.api').CorpoDaPontuacao}
 */
export function corpoDoFormulario(form) {
  const { pesos } = form;
  const numero = (texto) => lerInteiro(texto) ?? 0;

  return {
    ativo: form.ativo === true,
    pesos: {
      base: numero(pesos.base),
      campos: numero(pesos.campos),
      perguntouPreco: numero(pesos.perguntouPreco),
      pediuOrcamento: numero(pesos.pediuOrcamento),
      pediuAgendamento: numero(pesos.pediuAgendamento),
      respondeuRapido: numero(pesos.respondeuRapido),
      objecao: numero(pesos.objecao),
      origemAnuncio: numero(pesos.origemAnuncio),
      trocasPorMensagem: numero(pesos.trocasPorMensagem),
      trocasMaximo: numero(pesos.trocasMaximo),
      intencoes: Object.fromEntries(
        CHAVES_DAS_INTENCOES.map((chave) => [chave, numero(pesos.intencoes[chave])]),
      ),
      semResposta: pesos.semResposta.map((passo) => ({
        aPartirDeDias: numero(passo.aPartirDeDias),
        pontos: numero(passo.pontos),
      })),
    },
    faixas: form.faixas.map((faixa) => ({
      chave: faixa.chave,
      rotulo: faixa.rotulo.trim(),
      minimo: numero(faixa.minimo),
      cor: faixa.cor,
    })),
  };
}

/**
 * Há alteração não salva? Compara o corpo de verdade, então "+5" e "5" são o mesmo valor.
 *
 * @param {ReturnType<typeof formularioDaRegra>} a
 * @param {ReturnType<typeof formularioDaRegra>} b
 */
export function mesmoFormulario(a, b) {
  return JSON.stringify(corpoDoFormulario(a)) === JSON.stringify(corpoDoFormulario(b));
}

/**
 * Chave nova e única para uma faixa criada na tela (a do back é só um identificador estável).
 *
 * @param {string[]} existentes
 */
export function chaveNovaDaFaixa(existentes) {
  let indice = existentes.length + 1;

  while (existentes.includes(`faixa_${indice}`)) {
    indice += 1;
  }

  return `faixa_${indice}`;
}

/**
 * Acrescenta uma faixa no meio do último intervalo livre (acima da última) ou no fim.
 *
 * @param {ReturnType<typeof formularioDaRegra>['faixas']} faixas
 */
export function comFaixaNova(faixas) {
  if (faixas.length >= LIMITES_DA_PONTUACAO.faixasMaximo) {
    return faixas;
  }

  const ultimo = lerInteiro(faixas.at(-1)?.minimo ?? '0') ?? 0;
  const minimo = Math.min(
    LIMITES_DA_PONTUACAO.notaMaxima,
    ultimo + Math.max(1, Math.round((100 - ultimo) / 2)),
  );

  return [
    ...faixas,
    {
      chave: chaveNovaDaFaixa(faixas.map((faixa) => faixa.chave)),
      rotulo: T.faixas.novaFaixa,
      minimo: String(minimo),
      cor: 'azul',
    },
  ];
}

/**
 * Tira uma faixa, sem passar do mínimo de 2 nem tirar a primeira (que começa em 0).
 *
 * @param {ReturnType<typeof formularioDaRegra>['faixas']} faixas
 * @param {number} indice
 */
export function semFaixa(faixas, indice) {
  if (faixas.length <= LIMITES_DA_PONTUACAO.faixasMinimo || indice === 0) {
    return faixas;
  }

  return faixas.filter((_faixa, posicao) => posicao !== indice);
}

/**
 * Novo passo de "tempo sem resposta": 30 dias depois do último, com 0 pontos.
 *
 * @param {ReturnType<typeof formularioDaRegra>['pesos']['semResposta']} passos
 */
export function comPassoNovo(passos) {
  if (passos.length >= LIMITES_DA_PONTUACAO.passosMaximo) {
    return passos;
  }

  const ultimo = lerInteiro(passos.at(-1)?.aPartirDeDias ?? '0') ?? 0;

  return [...passos, { aPartirDeDias: String(ultimo + 7), pontos: '0' }];
}

/**
 * @param {ReturnType<typeof formularioDaRegra>['pesos']['semResposta']} passos
 * @param {number} indice  o primeiro (0 dias) não sai
 */
export function semPasso(passos, indice) {
  return indice === 0 ? passos : passos.filter((_passo, posicao) => posicao !== indice);
}

/**
 * Erros do 400 do back por campo. Aceita `fields` (`{ 'pesos.base': ['...'] }`); o que não for um
 * campo da tela vai para `geral`.
 *
 * @param {{ status?: number | null, fields?: Record<string, string[]>, message?: string } | null | undefined} erro
 * @returns {{ porCampo: Record<string, string>, geral: string | null }}
 */
export function errosDoServidor(erro) {
  if (!erro || erro.status !== 400) {
    return { porCampo: {}, geral: null };
  }

  const porCampo = Object.fromEntries(
    Object.entries(erro.fields ?? {}).flatMap(([campo, mensagens]) =>
      mensagens?.[0] ? [[campo.replace(/^valor\./, ''), mensagens[0]]] : [],
    ),
  );

  return {
    porCampo,
    geral: Object.keys(porCampo).length === 0 ? (erro.message ?? T.erroSalvar) : T.erroRevise,
  };
}

/** @param {{ status?: number | null } | null | undefined} erro O 409 do back: outra pessoa salvou antes. */
export const ehConflito = (erro) => erro?.status === 409;

/** @param {number} quantidade @returns {string} "1 pessoa está" / "12 pessoas estão" / "nenhuma pessoa está" */
export function pessoasEstao(quantidade) {
  if (quantidade === 0) {
    return 'nenhuma pessoa está';
  }

  return quantidade === 1 ? '1 pessoa está' : `${quantidade} pessoas estão`;
}

/**
 * Descreve a prévia: a frase da faixa mais alta (a que importa para a equipe), uma linha por faixa
 * e os totais. `vazia` quando ainda não há conversas pontuadas (a tela ensina).
 *
 * @param {import('../api/pontuacao.api').PreviaDaPontuacao | null | undefined} previa
 * @returns {{
 *   vazia: boolean,
 *   frase: string | null,
 *   linhas: { chave: string, rotulo: string, cor: string, atual: number, previa: number, texto: string }[],
 *   resumo: string | null,
 *   media: string | null,
 * }}
 */
export function descreverPrevia(previa) {
  if (!previa || previa.total === 0 || (previa.porFaixa ?? []).length === 0) {
    return { vazia: true, frase: null, linhas: [], resumo: null, media: null };
  }

  const linhas = previa.porFaixa.map((faixa) => ({
    ...faixa,
    texto: T.previa.faixaLinha(faixa.rotulo, faixa.atual, faixa.previa),
  }));
  const topo = previa.porFaixa.at(-1);
  const hoje = pessoasEstao(topo.atual);
  const frase = `Hoje ${hoje} em ${topo.rotulo}; com esta mudança, ${topo.previa}.`;

  return {
    vazia: false,
    frase: frase.charAt(0).toUpperCase() + frase.slice(1),
    linhas,
    resumo: T.previa.mudaram(previa.mudaram),
    media: T.previa.media(previa.media?.atual ?? null, previa.media?.previa ?? null),
  };
}
