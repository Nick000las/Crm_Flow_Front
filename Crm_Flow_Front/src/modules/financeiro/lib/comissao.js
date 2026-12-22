/**
 * @file Comissão e repasse (Negócio M7.4): quem recebe marcado na conta a receber, o formulário da
 * regra (`/regras`, tipo `financeiro.comissao`) e a descrição dela em português, a query da lista de
 * comissões geradas e os avisos. Puro.
 */
import { centavosDeReais, reaisDeCentavos, textoDeCentavos } from '../../../lib/dinheiro.js';

export const TIPO_DA_REGRA = 'financeiro.comissao';
/** Regra de dinheiro: só ativa com a confirmação da prévia. */
export const TIPO_COMISSAO = Object.freeze({ tipo: TIPO_DA_REGRA, sensivel: true });

export const NOME_MAX = 80;
export const OBSERVACAO_MAX = 1000;
export const PESSOAS_MAX = 20;
export const DIAS_MAX = 365;
export const DIA_DO_MES_MAX = 31;
export const COMISSOES_POR_PAGINA = 50;

const INTEIRO = 100;
/** Percentuais têm até 2 casas: as contas são em centésimos inteiros. */
const CENTESIMOS = 100;

export const ABAS_DA_COMISSAO = Object.freeze({
  regras: 'Regras',
  geradas: 'Comissões geradas',
  cadastros: 'Cadastros',
});

export const ESTADOS_DA_COMISSAO = Object.freeze({
  gerada: { rotulo: 'Gerada', variante: 'outline' },
  pendente: { rotulo: 'Pendente', variante: 'warning' },
  resolvida: { rotulo: 'Resolvida', variante: 'success' },
  cancelada: { rotulo: 'Cancelada', variante: 'secondary' },
});

export const TIPOS_DE_CALCULO = Object.freeze({ percentual: 'Percentual', fixo: 'Valor fixo' });

export const VENCIMENTOS = Object.freeze({
  mesmo_dia: 'No mesmo dia do pagamento',
  dias_depois: 'Alguns dias depois do pagamento',
  dia_do_mes_seguinte: 'Num dia fixo do mês seguinte',
});

/** `{ id: nome }` de uma lista de cadastros. @param {...({ id: string, nome: string }[] | undefined)} listas */
export function nomesPorId(...listas) {
  return new Map(listas.flatMap((lista) => (lista ?? []).map(({ id, nome }) => [id, nome])));
}

/**
 * Opções de um select: as ativas e, na edição, a que já estava escolhida mesmo arquivada.
 *
 * @param {{ id: string, nome: string, arquivado?: boolean, arquivada?: boolean }[] | undefined} itens
 * @param {{ id: string, nome: string } | null} [atual]
 */
export function opcoesDoCadastro(itens, atual) {
  const ativas = (itens ?? [])
    .filter((item) => !item.arquivado && !item.arquivada)
    .map(({ id, nome }) => ({ valor: id, rotulo: nome }));

  return atual && !ativas.some(({ valor }) => valor === atual.id)
    ? [...ativas, { valor: atual.id, rotulo: `${atual.nome} (arquivado)` }]
    : ativas;
}

/** "33,33" → 3333 centésimos; `null` = não é um percentual de 0 a 100 com até 2 casas. */
function centesimosDe(texto) {
  const limpo = String(texto ?? '')
    .replace('%', '')
    .trim();

  if (!/^\d{1,3}([.,]\d{1,2})?$/.test(limpo)) {
    return null;
  }

  const centesimos = Math.round(Number(limpo.replace(',', '.')) * CENTESIMOS);

  return centesimos <= INTEIRO * CENTESIMOS ? centesimos : null;
}

/** 33.33 → "33,33". @param {number | null | undefined} valor */
export function textoDoPercentual(valor) {
  return typeof valor === 'number'
    ? valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
    : '';
}

/** Soma das partes digitadas, em percentual (o que não é número conta zero). */
export function somaDasPartes(recebedores) {
  return (
    recebedores.reduce((total, { parte }) => total + (centesimosDe(parte) ?? 0), 0) / CENTESIMOS
  );
}

/** Partes iguais que somam 100; a sobra dos centésimos vai na primeira. */
export function dividirIgualmente(recebedores) {
  const total = INTEIRO * CENTESIMOS;
  const base = Math.floor(total / recebedores.length);
  const sobra = total - base * recebedores.length;

  return recebedores.map((pessoa, indice) => ({
    ...pessoa,
    parte: textoDoPercentual((base + (indice === 0 ? sobra : 0)) / CENTESIMOS),
  }));
}

/** @typedef {{ recebedores?: { id: string, nome: string, parte: string }[], custo?: string, convenioId?: string }} MarcacaoDaConta */

/** A comissão do lançamento (API) → os campos do formulário. @returns {Required<MarcacaoDaConta>} */
export function valoresDaMarcacao(comissao) {
  return {
    recebedores: (comissao?.profissionais ?? []).map(({ id, nome, parte }) => ({
      id,
      nome,
      parte: textoDoPercentual(parte),
    })),
    custo: comissao?.custoCentavos ? reaisDeCentavos(comissao.custoCentavos) : '',
    convenioId: comissao?.convenio?.id ?? '',
  };
}

/**
 * Quem recebe pela conta → o campo `comissao` (`null` = ninguém) ou os erros, com as chaves do back.
 *
 * @param {MarcacaoDaConta} valores
 * @returns {{ comissao: object | null } | { erros: Record<string, string> }}
 */
export function comissaoDaConta({ recebedores = [], custo = '', convenioId = '' }) {
  if (recebedores.length === 0) {
    return { comissao: null };
  }

  const erros = {};
  const sozinho = recebedores.length === 1;
  const partes = recebedores.map(({ parte }) => centesimosDe(parte));

  if (!sozinho && partes.some((parte) => !parte)) {
    erros['comissao.profissionais'] = 'Informe a parte de cada pessoa, maior que zero.';
  } else if (!sozinho && partes.reduce((a, b) => a + b, 0) !== INTEIRO * CENTESIMOS) {
    erros['comissao.profissionais'] = 'As partes precisam somar 100%.';
  }

  const lido = String(custo).trim() ? centavosDeReais(custo) : { valor: 0 };

  if (!('valor' in lido)) {
    erros['comissao.custoCentavos'] = 'Use um valor como 200,00.';
  }

  if (Object.keys(erros).length > 0) {
    return { erros };
  }

  return {
    comissao: {
      profissionais: recebedores.map(({ id }, indice) =>
        sozinho ? { id } : { id, parte: partes[indice] / CENTESIMOS },
      ),
      custoCentavos: lido.valor,
      convenioId: convenioId || null,
    },
  };
}

/** A mesma marcação, qualquer que seja a ordem das pessoas e a forma (API ou corpo). */
export function mesmaComissao(a, b) {
  const chave = (comissao) =>
    comissao &&
    JSON.stringify([
      comissao.profissionais.map(({ id, parte }) => `${id}:${parte ?? INTEIRO}`).sort(),
      comissao.custoCentavos ?? 0,
      comissao.convenioId ?? comissao.convenio?.id ?? null,
    ]);

  return (chave(a) ?? null) === (chave(b) ?? null);
}

/** De quem é o custo digitado: da venda, de cada ocorrência ou da parcela em edição. */
export function rotuloDoCusto({ editando = false, serie = null, repeticao = 'avulso' }) {
  const parcelado = editando ? serie?.tipo === 'parcelamento' : repeticao === 'parcelamento';
  const recorrente = editando ? serie?.tipo === 'recorrencia' : repeticao === 'recorrencia';

  if (recorrente) {
    return { rotulo: 'Custo de cada ocorrência (R$)' };
  }

  if (parcelado) {
    return editando
      ? { rotulo: 'Custo de cada parcela (R$)', ajuda: 'É o custo por parcela, como o valor.' }
      : { rotulo: 'Custo da venda inteira (R$)', ajuda: 'Dividimos entre as parcelas.' };
  }

  return { rotulo: 'Custo (R$)' };
}

/** Junta nomes: "Ana", "Ana e Bia", "Ana, Bia e Caio". */
const juntar = (nomes) =>
  nomes.length < 2 ? nomes.join('') : `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`;

/** Pessoas marcadas que nenhuma regra ativa alcança. @param {{ nome: string }[] | undefined} semRegra */
export function avisoSemRegra(semRegra) {
  if (!semRegra?.length) {
    return null;
  }

  const nomes = juntar(semRegra.map(({ nome }) => nome));

  return semRegra.length === 1
    ? `${nomes} não tem regra de comissão: nada foi gerado para essa pessoa.`
    : `${nomes} não têm regra de comissão: nada foi gerado para essas pessoas.`;
}

/** Filtros das comissões geradas → query string. */
export function queryDasComissoes({ estado, profissionalId, page = 1, perPage } = {}) {
  const params = new URLSearchParams();

  if (Object.hasOwn(ESTADOS_DA_COMISSAO, estado ?? '')) {
    params.set('estado', estado);
  }

  if (profissionalId) {
    params.set('profissionalId', profissionalId);
  }

  params.set('page', String(Math.max(1, Number(page) || 1)));
  params.set('perPage', String(perPage ?? COMISSOES_POR_PAGINA));

  return params.toString();
}

/** Só o que mudou no profissional: reenviar uma especialidade arquivada daria 400. */
export function mudancasDoProfissional(atual, valores) {
  const novo = {
    nome: valores.nome.trim(),
    usuarioId: valores.usuarioId || null,
    especialidadeId: valores.especialidadeId || null,
  };

  if (!atual) {
    return novo;
  }

  const antes = {
    nome: atual.nome,
    usuarioId: atual.usuarioId ?? null,
    especialidadeId: atual.especialidade?.id ?? null,
  };

  return Object.fromEntries(
    Object.entries(novo).filter(([chave, valor]) => valor !== antes[chave]),
  );
}

/**
 * Regra guardada → campos do formulário. Este tipo guarda `dados` na mesma forma em que os recebe,
 * então editar parte do que está valendo.
 *
 * @param {string} [nome]
 * @param {any} [dados]
 */
export function valoresDaRegra(nome = '', dados = null) {
  const { limites = {}, calculo, vencimento } = dados ?? {};

  return {
    nome,
    profissionalId: limites.profissionalId ?? '',
    especialidadeId: limites.especialidadeId ?? '',
    convenioId: limites.convenioId ?? '',
    categoriaId: limites.categoriaId ?? '',
    calculo: calculo?.tipo ?? 'percentual',
    percentual: textoDoPercentual(calculo?.percentual),
    valorFixo: reaisDeCentavos(calculo?.valorCentavos),
    abaterCusto: Boolean(calculo?.abaterCusto),
    descontarTaxa: Boolean(calculo?.taxaCartao),
    taxaCredito: textoDoPercentual(calculo?.taxaCartao?.credito),
    taxaDebito: textoDoPercentual(calculo?.taxaCartao?.debito),
    vencimento: vencimento?.tipo ?? 'mesmo_dia',
    dias: String(vencimento?.dias ?? ''),
    dia: String(vencimento?.dia ?? ''),
  };
}

const inteiroEntre = (texto, maximo) => {
  const limpo = String(texto ?? '').trim();
  const numero = Number(limpo);

  return /^\d+$/.test(limpo) && numero >= 1 && numero <= maximo ? numero : null;
};

function calculoDoFormulario(valores, erros) {
  if (valores.calculo === 'fixo') {
    const lido = centavosDeReais(valores.valorFixo);

    if (!('valor' in lido) || lido.valor <= 0) {
      erros['dados.calculo.valorCentavos'] = 'Informe um valor maior que zero, como 50,00.';
    }

    return { tipo: 'fixo', valorCentavos: lido.valor };
  }

  const percentual = centesimosDe(valores.percentual);

  if (!percentual) {
    erros['dados.calculo.percentual'] = 'Informe um percentual maior que 0 e até 100, como 40.';
  }

  const calculo = {
    tipo: 'percentual',
    percentual: percentual / CENTESIMOS,
    ...(valores.abaterCusto && { abaterCusto: true }),
  };

  if (!valores.descontarTaxa) {
    return calculo;
  }

  const taxas = { credito: valores.taxaCredito, debito: valores.taxaDebito };
  const taxaCartao = {};

  for (const [tipo, texto] of Object.entries(taxas)) {
    const taxa = centesimosDe(texto);

    if (taxa === null) {
      erros[`dados.calculo.taxaCartao.${tipo}`] = 'De 0 a 100. Use 0 se não desconta.';
    }

    taxaCartao[tipo] = taxa / CENTESIMOS;
  }

  return { ...calculo, taxaCartao };
}

function vencimentoDoFormulario({ vencimento: tipo, dias, dia }, erros) {
  if (tipo === 'dias_depois') {
    const lido = inteiroEntre(dias, DIAS_MAX);

    if (lido === null) {
      erros['dados.vencimento.dias'] = `De 1 a ${DIAS_MAX} dias.`;
    }

    return { tipo, dias: lido };
  }

  if (tipo === 'dia_do_mes_seguinte') {
    const lido = inteiroEntre(dia, DIA_DO_MES_MAX);

    if (lido === null) {
      erros['dados.vencimento.dia'] = `De 1 a ${DIA_DO_MES_MAX}.`;
    }

    return { tipo, dia: lido };
  }

  return { tipo };
}

/**
 * Formulário → `{ nome, dados }` ou `{ erros }`, com as chaves que o back usa em `fields`.
 *
 * @param {ReturnType<typeof valoresDaRegra>} valores
 */
export function corpoDaRegra(valores) {
  const erros = {};
  const nome = valores.nome.trim();

  if (!nome) {
    erros.nome = 'Informe o nome.';
  } else if (nome.length > NOME_MAX) {
    erros.nome = `Use até ${NOME_MAX} caracteres.`;
  }

  const calculo = calculoDoFormulario(valores, erros);
  const vencimento = vencimentoDoFormulario(valores, erros);

  if (Object.keys(erros).length > 0) {
    return { erros };
  }

  return {
    corpo: {
      nome,
      dados: {
        limites: {
          profissionalId: valores.profissionalId || null,
          especialidadeId: valores.especialidadeId || null,
          convenioId: valores.convenioId || null,
          categoriaId: valores.categoriaId || null,
        },
        calculo,
        vencimento,
      },
    },
  };
}

function descreverCalculo(calculo) {
  if (calculo.tipo === 'fixo') {
    return `${textoDeCentavos(calculo.valorCentavos)} por venda`;
  }

  const { percentual, abaterCusto, taxaCartao } = calculo;
  const descontos = [
    abaterCusto && 'o custo',
    taxaCartao &&
      `a taxa do cartão (${textoDoPercentual(taxaCartao.credito)}% no crédito, ${textoDoPercentual(taxaCartao.debito)}% no débito)`,
  ].filter(Boolean);

  return `${textoDoPercentual(percentual)}% do que o cliente paga${
    descontos.length > 0 ? `, depois de descontar ${juntar(descontos)}` : ''
  }`;
}

function descreverVencimento({ tipo, dias, dia }) {
  if (tipo === 'dias_depois') {
    return `${dias} ${dias === 1 ? 'dia' : 'dias'} depois do pagamento`;
  }

  return tipo === 'dia_do_mes_seguinte'
    ? `no dia ${dia} do mês seguinte`
    : 'no mesmo dia do pagamento';
}

/**
 * A regra em português, para a lista e as versões (a prévia usa o texto do back).
 *
 * @param {any} dados
 * @param {Map<string, string>} nomes
 */
export function descreverRegra(dados, nomes) {
  const { limites = {}, calculo, vencimento } = dados;
  const nome = (id) => nomes.get(id) ?? 'cadastro não encontrado';
  const onde = [
    limites.especialidadeId && `especialidade ${nome(limites.especialidadeId)}`,
    limites.convenioId && `convênio ${nome(limites.convenioId)}`,
    limites.categoriaId && `categoria ${nome(limites.categoriaId)}`,
  ].filter(Boolean);

  return [
    `${limites.profissionalId ? nome(limites.profissionalId) : 'Quem estiver marcado na conta'} recebe ${descreverCalculo(calculo)}.`,
    onde.length > 0 && `Só para ${juntar(onde)}.`,
    `Vence ${descreverVencimento(vencimento)}.`,
  ]
    .filter(Boolean)
    .join(' ');
}
