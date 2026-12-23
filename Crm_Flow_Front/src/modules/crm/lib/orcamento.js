/**
 * @file Orçamento do negócio (S2-D02), puro: prévia do total com a MESMA regra do back (só para
 * exibir enquanto se edita; o valor salvo vem sempre da resposta), conversão de percentual
 * ("10,5" → 10.5), validação do formulário, aviso de teto de desconto, rótulos das situações,
 * ações permitidas por situação e mapeamento dos erros do back para mensagens por linha.
 */
import { centavosDeReais, reaisDeCentavos, textoDeCentavos } from '../../../lib/dinheiro.js';

/**
 * @typedef {'rascunho' | 'enviado' | 'aceito' | 'recusado' | 'expirado'} SituacaoDoOrcamento
 * @typedef {{
 *   id: string, posicao: number, catalogoItemId: string | null, nome: string, quantidade: number,
 *   precoUnitarioCentavos: number, descontoPercentual: number, brutoCentavos: number,
 *   descontoCentavos: number, totalCentavos: number,
 * }} ItemDoOrcamento
 * @typedef {{
 *   id: string, oportunidadeId: string, numero: number, situacao: SituacaoDoOrcamento,
 *   situacaoGravada: 'rascunho' | 'enviado' | 'aceito' | 'recusado', expirado: boolean,
 *   validade: string, observacoes: string | null, moeda: string, descontoGeralPercentual: number,
 *   itens: ItemDoOrcamento[], subtotalCentavos: number, descontoItensCentavos: number,
 *   descontoGeralCentavos: number, descontoCentavos: number, totalCentavos: number,
 *   excecaoDeTeto: { por: { id: string, nome: string } | null, em: string } | null,
 *   versao: number, criadoPor: { id: string, nome: string } | null, criadoEm: string,
 *   atualizadoEm: string, enviadoEm: string | null, decididoEm: string | null,
 * }} Orcamento
 * @typedef {{
 *   definido: boolean, percentualMaximo: number | null,
 *   porProduto: { produtoId: string, percentualMaximo: number }[],
 * }} TetoDeDesconto
 * @typedef {{
 *   itens: number, quantidadeMaxima: number, observacoes: number, validadeMaximaDias: number,
 * }} LimitesDoOrcamento
 * @typedef {{
 *   itens: Orcamento[], teto: TetoDeDesconto, podeExcederTeto: boolean, hoje: string,
 *   limites: LimitesDoOrcamento, validadePadrao: string,
 * }} RespostaOrcamentos
 * @typedef {{
 *   chave: string, catalogoItemId: string | null, nome: string, quantidade: string,
 *   preco: string, desconto: string, precoMinimoCentavos: number | null,
 * }} LinhaDoFormulario
 * @typedef {{
 *   itens: LinhaDoFormulario[], descontoGeral: string, validade: string, observacoes: string,
 * }} FormularioDoOrcamento
 */

export const LIMITES_PADRAO = Object.freeze({
  itens: 50,
  quantidadeMaxima: 9999,
  observacoes: 500,
  validadeMaximaDias: 365,
});

export const LIMITE_NOME_ITEM = 120;
export const PRECO_MAXIMO_CENTAVOS = 2147483647;

export const MENSAGENS_ORCAMENTO = Object.freeze({
  SEM_ITENS: 'Adicione ao menos um item ao orçamento.',
  NOME: 'Informe o nome do item.',
  NOME_LONGO: `O nome pode ter até ${LIMITE_NOME_ITEM} caracteres.`,
  QUANTIDADE: 'Informe uma quantidade inteira.',
  PRECO: 'Informe um valor em reais, como 150,00.',
  PRECO_MAXIMO: 'O valor é alto demais.',
  PERCENTUAL: 'Informe um percentual de 0 a 100, com até 2 casas (ex.: 10,5).',
  VALIDADE: 'Informe a validade do orçamento.',
  VALIDADE_PASSADA: 'A validade não pode ser anterior a hoje.',
  CONFLITO: 'Este orçamento foi alterado por outra pessoa. Recarregamos a versão atual.',
  GENERICA: 'Não foi possível concluir. Tente novamente.',
});

/** Rótulo, tom do `Badge` e ordem de exibição de cada situação. */
export const SITUACOES = Object.freeze({
  rascunho: { rotulo: 'Rascunho', variante: 'secondary' },
  enviado: { rotulo: 'Enviado', variante: 'info' },
  aceito: { rotulo: 'Aceito', variante: 'success' },
  recusado: { rotulo: 'Recusado', variante: 'destructive' },
  expirado: { rotulo: 'Expirado', variante: 'warning' },
});

export const TEXTO_SEM_TETO =
  'Não há teto de desconto definido: nenhum desconto é aceito. O dono define o teto em Atendimento → Configurações → O que o bot pode fazer.';

/**
 * Sem teto, a equipe não dá desconto; o dono dá, como exceção.
 *
 * @param {boolean} podeExceder
 */
export const textoSemTeto = (podeExceder) =>
  podeExceder
    ? 'Não há teto de desconto definido: só você, como dono, pode dar desconto (fica registrado como exceção). Para liberar a equipe, defina o teto em Atendimento → Configurações → O que o bot pode fazer.'
    : TEXTO_SEM_TETO;

/** Rótulos das ações do histórico do orçamento. */
export const ROTULOS_DO_HISTORICO = Object.freeze({
  criado: 'Criado',
  editado: 'Editado',
  enviado: 'Marcado como enviado',
  aceito: 'Marcado como aceito',
  recusado: 'Marcado como recusado',
  excluido: 'Excluído',
  excecao_teto: 'Exceção do teto de desconto',
});

/** @param {string} acao */
export function rotuloDoHistorico(acao) {
  return ROTULOS_DO_HISTORICO[acao] ?? acao;
}

/** @param {string} situacao */
export function situacaoDoOrcamento(situacao) {
  return SITUACOES[situacao] ?? { rotulo: situacao, variante: 'outline' };
}

/** @param {unknown} centavos "R$ 1.234,56" (centavos inteiros). */
export function formatarCentavos(centavos) {
  return textoDeCentavos(centavos);
}

// --- Percentual ----------------------------------------------------------------------------

const PERCENTUAL = /^\d{1,3}([.,]\d{1,2})?$/;

/**
 * "10,5" → 10.5 (0 a 100, até 2 casas). Vazio = 0.
 *
 * @param {string} texto
 * @returns {{ valor: number } | { erro: true }}
 */
export function percentualDeTexto(texto) {
  const limpo = String(texto ?? '')
    .replace('%', '')
    .trim();

  if (limpo === '') {
    return { valor: 0 };
  }

  if (!PERCENTUAL.test(limpo)) {
    return { erro: true };
  }

  const valor = Math.round(Number(limpo.replace(',', '.')) * 100) / 100;

  return valor >= 0 && valor <= 100 ? { valor } : { erro: true };
}

/** 10.5 → "10,5"; 0 → "". @param {unknown} valor */
export function textoDePercentual(valor) {
  if (typeof valor !== 'number' || !Number.isFinite(valor) || valor === 0) {
    return '';
  }

  return String(valor).replace('.', ',');
}

/** 10.5 → "10,5%". @param {unknown} valor */
export function formatarPercentual(valor) {
  return `${textoDePercentual(valor) || '0'}%`;
}

/** Percentual em centésimos de ponto (10,25% = 1025). @param {number} percentual */
export function centesimos(percentual) {
  return Math.round(percentual * 100);
}

// --- Prévia ---------------------------------------------------------------------------------

/** floor(valor × centésimos / 10000), sem estourar 2^53. */
function descontoDe(valor, pctCentesimos) {
  return Number((BigInt(valor) * BigInt(pctCentesimos)) / 10000n);
}

/**
 * Mesma regra do back, em centavos inteiros: desconto sempre arredondado PARA BAIXO.
 *
 * @param {{ quantidade: number, precoUnitarioCentavos: number, descontoPercentual: number }[]} itens
 * @param {number} descontoGeralPercentual
 */
export function calcularPrevia(itens, descontoGeralPercentual = 0) {
  const calculados = itens.map((item) => {
    const bruto = item.quantidade * item.precoUnitarioCentavos;
    const desconto = descontoDe(bruto, centesimos(item.descontoPercentual));

    return { brutoCentavos: bruto, descontoCentavos: desconto, totalCentavos: bruto - desconto };
  });
  const subtotal = calculados.reduce((soma, item) => soma + item.brutoCentavos, 0);
  const descontoItens = calculados.reduce((soma, item) => soma + item.descontoCentavos, 0);
  const somaItens = subtotal - descontoItens;
  const descontoGeral = descontoDe(somaItens, centesimos(descontoGeralPercentual));

  return {
    itens: calculados,
    subtotalCentavos: subtotal,
    descontoItensCentavos: descontoItens,
    descontoGeralCentavos: descontoGeral,
    descontoCentavos: descontoItens + descontoGeral,
    totalCentavos: somaItens - descontoGeral,
  };
}

/** Inteiro de 1 a `maximo` ou `null`. */
function quantidadeDeTexto(texto, maximo) {
  const limpo = String(texto ?? '').trim();

  if (!/^\d{1,5}$/.test(limpo)) {
    return null;
  }

  const valor = Number(limpo);

  return valor >= 1 && valor <= maximo ? valor : null;
}

/** Valores numéricos de uma linha; o que não entende vira 0 (a prévia nunca quebra). */
function numerosDaLinha(linha, limites) {
  const preco = centavosDeReais(linha.preco);

  return {
    quantidade: quantidadeDeTexto(linha.quantidade, limites.quantidadeMaxima) ?? 0,
    precoUnitarioCentavos: 'valor' in preco ? preco.valor : 0,
    descontoPercentual: percentualDeTexto(linha.desconto).valor ?? 0,
  };
}

/**
 * Prévia do formulário, para mostrar o total enquanto se edita.
 *
 * @param {FormularioDoOrcamento} form
 * @param {LimitesDoOrcamento} [limites]
 */
export function previaDoFormulario(form, limites = LIMITES_PADRAO) {
  return calcularPrevia(
    form.itens.map((linha) => numerosDaLinha(linha, limites)),
    percentualDeTexto(form.descontoGeral).valor ?? 0,
  );
}

// --- Teto -----------------------------------------------------------------------------------

/**
 * Teto que vale para o item: o do produto (pelo `catalogoItemId`) ou o geral; `null` = sem teto.
 *
 * @param {TetoDeDesconto | null | undefined} teto
 * @param {string | null} catalogoItemId
 */
export function tetoDoItem(teto, catalogoItemId) {
  const doProduto = catalogoItemId
    ? teto?.porProduto?.find((item) => item.produtoId === catalogoItemId)
    : null;

  return doProduto?.percentualMaximo ?? teto?.percentualMaximo ?? null;
}

/** Desconto efetivo (item e geral combinados), em %: 100 − (100 − item)(100 − geral)/100. */
export function descontoEfetivoPercentual(pctItem, pctGeral) {
  const item = centesimos(pctItem);
  const geral = centesimos(pctGeral);

  return (10000 - ((10000 - item) * (10000 - geral)) / 10000) / 100;
}

/**
 * Quais itens passam do teto na prévia. Sem teto (nem do produto), qualquer desconto > 0 passa.
 *
 * @param {FormularioDoOrcamento} form
 * @param {TetoDeDesconto | null | undefined} teto
 * @param {LimitesDoOrcamento} [limites]
 * @returns {{ indice: number, tetoPercentual: number | null, descontoEfetivoPercentual: number }[]}
 */
export function itensAcimaDoTeto(form, teto, limites = LIMITES_PADRAO) {
  const pctGeral = percentualDeTexto(form.descontoGeral).valor ?? 0;
  const acima = [];

  form.itens.forEach((linha, indice) => {
    const pctItem = percentualDeTexto(linha.desconto).valor ?? 0;
    const limite = tetoDoItem(teto, linha.catalogoItemId);
    const efetivo = descontoEfetivoPercentual(pctItem, pctGeral);
    const passa =
      limite === null
        ? pctItem > 0 || pctGeral > 0
        : (10000 - centesimos(pctItem)) * (10000 - centesimos(pctGeral)) <
          (10000 - centesimos(limite)) * 10000;

    if (passa && numerosDaLinha(linha, limites).quantidade > 0) {
      acima.push({ indice, tetoPercentual: limite, descontoEfetivoPercentual: efetivo });
    }
  });

  return acima;
}

/**
 * Texto do aviso de teto da prévia.
 *
 * @param {ReturnType<typeof itensAcimaDoTeto>} acima
 * @param {TetoDeDesconto | null | undefined} teto
 * @param {string[]} nomes nomes das linhas, por índice
 */
export function textoDoAvisoDeTeto(acima, teto, nomes = []) {
  if (acima.length === 0) {
    return null;
  }

  const semTeto = !teto?.definido && acima.every((item) => item.tetoPercentual === null);
  const lista = acima.map((item) => nomes[item.indice] || `Item ${item.indice + 1}`).join(', ');

  if (semTeto) {
    return `Não há teto de desconto definido: nenhum desconto é aceito (${lista}). O dono define o teto em Atendimento → Configurações → O que o bot pode fazer.`;
  }

  const limites = [...new Set(acima.map((item) => item.tetoPercentual ?? 0))]
    .map(formatarPercentual)
    .join(' ou ');

  return `O desconto passa do teto de ${limites} definido pelo dono (${lista}).`;
}

// --- Formulário -----------------------------------------------------------------------------

let contador = 0;

function novaChave() {
  contador += 1;

  return `linha-${contador}`;
}

/** @param {string} validadePadrao @returns {FormularioDoOrcamento} */
export function formularioVazio(validadePadrao = '') {
  return { itens: [], descontoGeral: '', validade: validadePadrao, observacoes: '' };
}

/** Linha de um item avulso (nome e preço digitados). @returns {LinhaDoFormulario} */
export function linhaAvulsa() {
  return {
    chave: novaChave(),
    catalogoItemId: null,
    nome: '',
    quantidade: '1',
    preco: '',
    desconto: '',
    precoMinimoCentavos: null,
  };
}

/**
 * Linha de um item do catálogo: nome e preço de partida vêm dele; o preço pode subir, nunca
 * ficar abaixo do catálogo. "Sob consulta" começa sem preço.
 *
 * @param {import('./catalogo.js').ItemDoCatalogo} item
 * @returns {LinhaDoFormulario}
 */
export function linhaDoCatalogo(item) {
  const centavos = item.preco?.centavos ?? null;

  return {
    chave: novaChave(),
    catalogoItemId: item.id,
    nome: item.nome,
    quantidade: '1',
    preco: reaisDeCentavos(centavos),
    desconto: '',
    precoMinimoCentavos: centavos,
  };
}

/**
 * Edição de um rascunho: o formulário começa com o que está salvo.
 *
 * @param {Orcamento} orcamento
 * @param {import('./catalogo.js').ItemDoCatalogo[]} [catalogo] para recuperar o preço mínimo
 * @returns {FormularioDoOrcamento}
 */
export function formularioDoOrcamento(orcamento, catalogo = []) {
  return {
    itens: orcamento.itens.map((item) => {
      const doCatalogo = item.catalogoItemId
        ? catalogo.find((entrada) => entrada.id === item.catalogoItemId)
        : null;

      return {
        chave: novaChave(),
        catalogoItemId: item.catalogoItemId,
        nome: item.nome,
        quantidade: String(item.quantidade),
        preco: reaisDeCentavos(item.precoUnitarioCentavos),
        desconto: textoDePercentual(item.descontoPercentual),
        precoMinimoCentavos: doCatalogo?.preco?.centavos ?? null,
      };
    }),
    descontoGeral: textoDePercentual(orcamento.descontoGeralPercentual),
    validade: orcamento.validade,
    observacoes: orcamento.observacoes ?? '',
  };
}

/** Data de hoje do navegador, `AAAA-MM-DD` (só se o back não mandou `hoje`). */
export function hojeLocal(agora = new Date()) {
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');

  return `${agora.getFullYear()}-${mes}-${dia}`;
}

function somarDias(data, dias) {
  const [ano, mes, dia] = data.split('-').map(Number);
  const resultado = new Date(Date.UTC(ano, mes - 1, dia + dias));

  return resultado.toISOString().slice(0, 10);
}

/**
 * @typedef {{
 *   geral: string | null, validade?: string, descontoGeral?: string, observacoes?: string,
 *   itens: Record<number, { nome?: string, quantidade?: string, preco?: string, desconto?: string }>,
 * }} ErrosDoFormulario
 */

/**
 * Valida o formulário antes de ir ao back (que valida de novo).
 *
 * @param {FormularioDoOrcamento} form
 * @param {{ hoje?: string, limites?: LimitesDoOrcamento }} [contexto]
 * @returns {{ valido: boolean, erros: ErrosDoFormulario }}
 */
export function validarFormulario(form, { hoje = hojeLocal(), limites = LIMITES_PADRAO } = {}) {
  /** @type {ErrosDoFormulario} */
  const erros = { geral: null, itens: {} };

  if (form.itens.length === 0) {
    erros.geral = MENSAGENS_ORCAMENTO.SEM_ITENS;
  }

  form.itens.forEach((linha, indice) => {
    const e = {};
    const nome = linha.nome.trim();

    if (!nome) {
      e.nome = MENSAGENS_ORCAMENTO.NOME;
    } else if (nome.length > LIMITE_NOME_ITEM) {
      e.nome = MENSAGENS_ORCAMENTO.NOME_LONGO;
    }

    if (quantidadeDeTexto(linha.quantidade, limites.quantidadeMaxima) === null) {
      e.quantidade = `Informe uma quantidade inteira de 1 a ${limites.quantidadeMaxima}.`;
    }

    const preco = centavosDeReais(linha.preco);

    if ('erro' in preco) {
      e.preco = MENSAGENS_ORCAMENTO.PRECO;
    } else if (preco.valor > PRECO_MAXIMO_CENTAVOS) {
      e.preco = MENSAGENS_ORCAMENTO.PRECO_MAXIMO;
    } else if (linha.precoMinimoCentavos !== null && preco.valor < linha.precoMinimoCentavos) {
      e.preco = `O preço não pode ser menor que o do catálogo (${formatarCentavos(linha.precoMinimoCentavos)}).`;
    }

    if ('erro' in percentualDeTexto(linha.desconto)) {
      e.desconto = MENSAGENS_ORCAMENTO.PERCENTUAL;
    }

    if (Object.keys(e).length > 0) {
      erros.itens[indice] = e;
    }
  });

  if (form.itens.length > limites.itens) {
    erros.geral = `Um orçamento pode ter até ${limites.itens} itens.`;
  }

  if ('erro' in percentualDeTexto(form.descontoGeral)) {
    erros.descontoGeral = MENSAGENS_ORCAMENTO.PERCENTUAL;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.validade)) {
    erros.validade = MENSAGENS_ORCAMENTO.VALIDADE;
  } else if (form.validade < hoje) {
    erros.validade = MENSAGENS_ORCAMENTO.VALIDADE_PASSADA;
  } else if (form.validade > somarDias(hoje, limites.validadeMaximaDias)) {
    erros.validade = `A validade pode ir até ${limites.validadeMaximaDias} dias a partir de hoje.`;
  }

  if (form.observacoes.length > limites.observacoes) {
    erros.observacoes = `As observações podem ter até ${limites.observacoes} caracteres.`;
  }

  const valido =
    !erros.geral &&
    !erros.validade &&
    !erros.descontoGeral &&
    !erros.observacoes &&
    Object.keys(erros.itens).length === 0;

  return { valido, erros };
}

/**
 * Corpo do POST/PUT. Quantidade e preço vão sempre como o usuário os vê.
 *
 * @param {FormularioDoOrcamento} form já validado
 * @param {{ versao?: number, excederTeto?: boolean }} [extras]
 */
export function corpoDoOrcamento(form, { versao, excederTeto } = {}) {
  const corpo = {
    itens: form.itens.map((linha) => ({
      ...(linha.catalogoItemId ? { catalogoItemId: linha.catalogoItemId } : {}),
      nome: linha.nome.trim(),
      quantidade: Number(linha.quantidade.trim()),
      precoUnitarioCentavos: centavosDeReais(linha.preco).valor,
      descontoPercentual: percentualDeTexto(linha.desconto).valor,
    })),
    descontoGeralPercentual: percentualDeTexto(form.descontoGeral).valor,
    validade: form.validade,
    observacoes: form.observacoes.trim() || null,
  };

  if (versao !== undefined) {
    corpo.versao = versao;
  }

  if (excederTeto) {
    corpo.excederTeto = true;
  }

  return corpo;
}

// --- Lista e ações --------------------------------------------------------------------------

/**
 * "vence hoje" / "expirado" / `null`, para a linha da lista.
 *
 * @param {Pick<Orcamento, 'situacao' | 'situacaoGravada' | 'validade' | 'expirado'>} orcamento
 * @param {string} hoje
 */
export function avisoDeValidade(orcamento, hoje) {
  if (orcamento.expirado || orcamento.situacao === 'expirado') {
    return 'expirado';
  }

  const aberto =
    orcamento.situacaoGravada === 'rascunho' || orcamento.situacaoGravada === 'enviado';

  return aberto && orcamento.validade === hoje ? 'vence hoje' : null;
}

/**
 * O que cada situação permite. Rascunho expirado edita (a nova validade o devolve a rascunho)
 * mas não vira enviado; enviado expirado só é recusado ou vira nova versão.
 *
 * @param {Pick<Orcamento, 'situacaoGravada' | 'expirado' | 'situacao'>} orcamento
 */
export function acoesDoOrcamento(orcamento) {
  const expirado = orcamento.expirado || orcamento.situacao === 'expirado';
  const rascunho = orcamento.situacaoGravada === 'rascunho';
  const enviado = orcamento.situacaoGravada === 'enviado';

  return {
    editar: rascunho,
    enviar: rascunho && !expirado,
    excluir: rascunho,
    aceitar: enviado && !expirado,
    recusar: enviado,
    novaVersao: true,
  };
}

/** "Orçamento 2" ou "Orçamento 2 · versão atual". @param {number} numero */
export function tituloDoOrcamento(numero) {
  return `Orçamento ${numero}`;
}

/** Texto de linha: "2 × R$ 150,00 − 10% = R$ 270,00". @param {ItemDoOrcamento} item */
export function resumoDoItem(item) {
  const desconto =
    item.descontoPercentual > 0 ? ` − ${formatarPercentual(item.descontoPercentual)}` : '';

  return `${item.quantidade} × ${formatarCentavos(item.precoUnitarioCentavos)}${desconto}`;
}

// --- Erros do back --------------------------------------------------------------------------

const MENSAGENS_POR_MOTIVO = Object.freeze({
  orcamento_nao_editavel: 'Só é possível editar ou excluir orçamentos em rascunho.',
  transicao_invalida: 'Esta mudança de situação não é permitida para este orçamento.',
  orcamento_expirado:
    'A validade deste orçamento já passou. Crie uma nova versão com nova validade.',
  versao_desatualizada: MENSAGENS_ORCAMENTO.CONFLITO,
});

const CAMPO_DO_ITEM = Object.freeze({
  nome: 'nome',
  catalogoItemId: 'nome',
  quantidade: 'quantidade',
  precoUnitarioCentavos: 'preco',
  descontoPercentual: 'desconto',
});

const primeira = (mensagens) => (Array.isArray(mensagens) ? mensagens[0] : mensagens);

/**
 * Erro do back → o que a tela mostra.
 *
 * @param {{ message?: string, status?: number | null, code?: string, fields?: Record<string, string[] | string>, details?: any } | null | undefined} erro
 */
export function interpretarErro(erro) {
  const details = erro?.details && typeof erro.details === 'object' ? erro.details : {};
  const motivo = typeof details.motivo === 'string' ? details.motivo : null;
  const campos = { validade: null, descontoGeral: null, observacoes: null };
  /** @type {Record<number, Record<string, string>>} */
  const itens = {};

  for (const [chave, mensagens] of Object.entries(erro?.fields ?? {})) {
    const mensagem = primeira(mensagens);
    const doItem = /^itens\.(\d+)\.(\w+)$/.exec(chave);

    if (doItem) {
      const campo = CAMPO_DO_ITEM[doItem[2]];

      if (campo && mensagem) {
        itens[Number(doItem[1])] = { ...itens[Number(doItem[1])], [campo]: mensagem };
      }
    } else if (chave === 'validade') {
      campos.validade = mensagem;
    } else if (chave === 'descontoGeralPercentual') {
      campos.descontoGeral = mensagem;
    } else if (chave === 'observacoes') {
      campos.observacoes = mensagem;
    }
  }

  const acimaDoTeto = motivo === 'desconto_acima_do_teto';

  return {
    mensagem:
      (motivo && MENSAGENS_POR_MOTIVO[motivo]) || erro?.message || MENSAGENS_ORCAMENTO.GENERICA,
    motivo,
    conflito: erro?.status === 409 && motivo === 'versao_desatualizada',
    acimaDoTeto,
    podeExceder: acimaDoTeto && details.podeExceder === true,
    semTeto: acimaDoTeto && details.semTeto === true,
    tetoPercentual: typeof details.tetoPercentual === 'number' ? details.tetoPercentual : null,
    itensAcimaDoTeto: Array.isArray(details.itens) ? details.itens : [],
    atual: details.atual ?? null,
    campos,
    itens,
  };
}
