/**
 * @file Financeiro (Negócio M7.1): rótulos das opções fixas, datas de negócio (`AAAA-MM-DD` entre
 * 2000 e 2100), validação e corpo dos formulários (lançamento, edição, baixa, conta,
 * transferência), queries das listas e as linhas do fluxo de caixa. Dinheiro sempre em centavos.
 * Puro.
 */
import { centavosDeReais } from '../../../lib/dinheiro.js';
import { comissaoDaConta, mesmaComissao, valoresDaMarcacao } from './comissao.js';

export const MODULO_FINANCEIRO = 'financeiro';
export const PAPEIS_FINANCEIRO = Object.freeze(['DONO']);

export const ROTAS_FINANCEIRO = Object.freeze({
  RAIZ: '/financeiro',
  LANCAMENTOS: '/financeiro/lancamentos',
  FLUXO: '/financeiro/fluxo',
  CONTAS: '/financeiro/contas',
  CATEGORIAS: '/financeiro/categorias',
  CONCILIACAO: '/financeiro/conciliacao',
  COMISSOES: '/financeiro/comissoes',
});

export const NATUREZAS = Object.freeze({ receber: 'A receber', pagar: 'A pagar' });
export const TIPOS_CATEGORIA = Object.freeze({ receita: 'Receitas', despesa: 'Despesas' });

export const FORMAS = Object.freeze({
  pix: 'Pix',
  boleto: 'Boleto',
  transferencia: 'Transferência',
  cartao_credito: 'Cartão de crédito',
  cartao_debito: 'Cartão de débito',
  dinheiro: 'Dinheiro',
  outro: 'Outro',
});

export const FREQUENCIAS = Object.freeze({
  semanal: 'Semanal',
  quinzenal: 'Quinzenal',
  mensal: 'Mensal',
  anual: 'Anual',
});

export const AGRUPAMENTOS = Object.freeze({ dia: 'Dia', semana: 'Semana', mes: 'Mês' });

export const STATUS_LANCAMENTO = Object.freeze({
  aberto: { rotulo: 'Em aberto', variante: 'outline' },
  parcial: { rotulo: 'Parcial', variante: 'warning' },
  quitado: { rotulo: 'Quitado', variante: 'success' },
});

/** Filtro de status da lista: os três estados e "atrasado". */
export const FILTROS_STATUS = Object.freeze({
  aberto: 'Em aberto',
  parcial: 'Parcial',
  quitado: 'Quitado',
  atrasado: 'Atrasado',
});

export const TAMANHO_LISTA = 50;
export const PARCELAS_MIN = 2;
export const PARCELAS_MAX = 120;
export const MOTIVO_ESTORNO_MAX = 500;

/** Receber usa categoria de receita; pagar, de despesa. @param {string} natureza */
export function tipoDaCategoria(natureza) {
  return natureza === 'pagar' ? 'despesa' : 'receita';
}

/** "Parcela 2/3", "Recorrente (mensal)" ou `null` (avulso). */
export function descreverSerie(serie) {
  if (!serie) {
    return null;
  }

  if (serie.tipo === 'parcelamento') {
    return `Parcela ${serie.ordem}/${serie.totalParcelas}`;
  }

  const frequencia = FREQUENCIAS[serie.frequencia]?.toLowerCase() ?? serie.frequencia;

  return `Recorrente (${frequencia})`;
}

/** Pessoa anonimizada ou na lixeira do CRM chega com `titulo: null`. */
export function nomeDaPessoa(pessoa) {
  if (!pessoa) {
    return null;
  }

  return pessoa.titulo || 'Pessoa indisponível';
}

/** Quem é a outra parte: a pessoa do CRM ou o texto livre. */
export function contraparteDoLancamento(lancamento) {
  return nomeDaPessoa(lancamento?.pessoa) ?? lancamento?.contraparte ?? null;
}

const DIA = /^(\d{4})-(\d{2})-(\d{2})$/;
const DIA_MIN = '2000-01-01';
const DIA_MAX = '2100-12-31';

/** `AAAA-MM-DD` real, entre 2000-01-01 e 2100-12-31. @param {string} dia */
export function dataValida(dia) {
  const partes = DIA.exec(dia ?? '');

  if (!partes || dia < DIA_MIN || dia > DIA_MAX) {
    return false;
  }

  const data = new Date(`${dia}T12:00:00Z`);

  return data.getUTCDate() === Number(partes[3]) && data.getUTCMonth() + 1 === Number(partes[2]);
}

/** `AAAA-MM-DD` → "31/01/2027" (sem fuso: é o dia civil). */
export function formatarDia(dia) {
  const partes = DIA.exec(dia ?? '');

  return partes ? `${partes[3]}/${partes[2]}/${partes[1]}` : '—';
}

const ERRO_DATA = 'Use uma data entre 2000 e 2100.';
const vazioParaNull = (texto) => {
  const limpo = String(texto ?? '').trim();

  return limpo ? limpo : null;
};

/** Valor obrigatório e maior que zero. */
const ERRO_VALOR_DA_BAIXA = 'Informe um valor maior que zero.';

function valorPositivo(texto) {
  const lido = centavosDeReais(texto);

  return 'valor' in lido && lido.valor > 0 ? lido.valor : null;
}

/** Valor opcional (juros, desconto): vazio = 0. */
function valorOpcional(texto) {
  if (!String(texto ?? '').trim()) {
    return 0;
  }

  const lido = centavosDeReais(texto);

  return 'valor' in lido ? lido.valor : null;
}

export const DETALHE_MAX = 120;

/** A categoria "Outro" (`exigeDetalhe`) pede um texto livre. @param {object[] | undefined} categorias */
export function categoriaExigeDetalhe(categorias, categoriaId, atual) {
  const escolhida = (categorias ?? []).find((categoria) => categoria.id === categoriaId);

  return Boolean((escolhida ?? (atual?.id === categoriaId ? atual : null))?.exigeDetalhe);
}

/** Texto da categoria na lista: "Outras receitas: Doação". */
export function rotuloDaCategoria(lancamento) {
  const nome = lancamento?.categoria?.nome;

  if (!nome) {
    return '—';
  }

  return lancamento.categoriaDetalhe ? `${nome}: ${lancamento.categoriaDetalhe}` : nome;
}

function erroDoDetalhe(detalhe) {
  if (!detalhe) {
    return 'Descreva a categoria "Outro".';
  }

  return detalhe.length > DETALHE_MAX ? `No máximo ${DETALHE_MAX} caracteres.` : null;
}

/**
 * Menor primeiro vencimento de uma recorrência: 1 mês antes de hoje (o back confere no fuso do
 * tenant; aqui é só o limite do seletor, com o dia do navegador).
 *
 * @param {Date} [agora]
 */
export function vencimentoMinimoDaRecorrencia(agora = new Date()) {
  const ano = agora.getFullYear();
  const mes = agora.getMonth() - 1;
  const ultimoDia = new Date(ano, mes + 1, 0).getDate();
  const dia = Math.min(agora.getDate(), ultimoDia);
  const limite = new Date(ano, mes, dia);
  const dois = (n) => String(n).padStart(2, '0');

  return `${limite.getFullYear()}-${dois(limite.getMonth() + 1)}-${dois(limite.getDate())}`;
}

/**
 * Formulário de lançamento novo → `{ corpo }` ou `{ erros }`. O valor é o total no parcelamento e
 * o de cada ocorrência na recorrência.
 *
 * @param {{ natureza: string, descricao: string, valor: string, vencimento: string,
 *   categoriaId?: string, categoriaDetalhe?: string, pessoaId?: string | null,
 *   contraparte?: string, observacao?: string,
 *   repeticao: 'avulso' | 'parcelamento' | 'recorrencia', parcelas?: string | number,
 *   frequencia?: string, termino?: string } & import('./comissao.js').MarcacaoDaConta} valores
 * @param {object[]} [categorias] da API; diz quais pedem o texto (`exigeDetalhe`)
 */
export function validarLancamento(valores, categorias) {
  const erros = {};
  const descricao = String(valores.descricao ?? '').trim();
  const valorCentavos = valorPositivo(valores.valor);

  if (!descricao) {
    erros.descricao = 'Informe a descrição.';
  }

  if (valorCentavos === null) {
    erros.valorCentavos = 'Informe um valor maior que zero, como 129,90.';
  }

  if (!dataValida(valores.vencimento)) {
    erros.vencimento = valores.vencimento ? ERRO_DATA : 'Informe o vencimento.';
  }

  const detalhe = String(valores.categoriaDetalhe ?? '').trim();
  const exigeDetalhe = categoriaExigeDetalhe(categorias, valores.categoriaId);

  if (!valores.categoriaId) {
    erros.categoriaId = 'Escolha a categoria.';
  } else if (exigeDetalhe && erroDoDetalhe(detalhe)) {
    erros.categoriaDetalhe = erroDoDetalhe(detalhe);
  }

  let repeticao;

  if (valores.repeticao === 'parcelamento') {
    const parcelas = Number(valores.parcelas);

    if (!Number.isInteger(parcelas) || parcelas < PARCELAS_MIN || parcelas > PARCELAS_MAX) {
      erros.parcelas = `De ${PARCELAS_MIN} a ${PARCELAS_MAX} parcelas.`;
    }

    if (valorCentavos !== null && Number.isInteger(parcelas) && valorCentavos < parcelas) {
      erros.valorCentavos = 'O total precisa ter ao menos 1 centavo por parcela.';
    }

    repeticao = { tipo: 'parcelamento', parcelas, frequencia: valores.frequencia || 'mensal' };
  } else if (valores.repeticao === 'recorrencia') {
    const termino = vazioParaNull(valores.termino);

    if (termino && !dataValida(termino)) {
      erros.termino = ERRO_DATA;
    } else if (termino && dataValida(valores.vencimento) && termino < valores.vencimento) {
      erros.termino = 'O término precisa ser depois do primeiro vencimento.';
    }

    repeticao = {
      tipo: 'recorrencia',
      frequencia: valores.frequencia || 'mensal',
      ...(termino && { termino }),
    };
  }

  // Só a conta a receber gera comissão (em conta a pagar o back dá 400).
  const marcacao = valores.natureza === 'receber' ? comissaoDaConta(valores) : { comissao: null };

  Object.assign(erros, marcacao.erros);

  if (Object.keys(erros).length > 0) {
    return { erros };
  }

  return {
    corpo: {
      natureza: valores.natureza,
      descricao,
      valorCentavos,
      vencimento: valores.vencimento,
      categoriaId: valores.categoriaId,
      ...(exigeDetalhe && { categoriaDetalhe: detalhe }),
      pessoaId: vazioParaNull(valores.pessoaId),
      contraparte: vazioParaNull(valores.contraparte),
      observacao: vazioParaNull(valores.observacao),
      ...(marcacao.comissao && { comissao: marcacao.comissao }),
      ...(repeticao && { repeticao }),
    },
  };
}

/** Lançamento da API → valores iniciais do formulário de edição. */
export function valoresDoLancamento(lancamento) {
  return {
    natureza: lancamento.natureza,
    descricao: lancamento.descricao ?? '',
    valor: (lancamento.valorCentavos / 100).toFixed(2).replace('.', ','),
    vencimento: lancamento.vencimento ?? '',
    categoriaId: lancamento.categoria?.id ?? '',
    categoriaDetalhe: lancamento.categoriaDetalhe ?? '',
    pessoaId: lancamento.pessoa?.id ?? null,
    pessoaNome: nomeDaPessoa(lancamento.pessoa),
    contraparte: lancamento.contraparte ?? '',
    observacao: lancamento.observacao ?? '',
    ...valoresDaMarcacao(lancamento.comissao),
    repeticao: 'avulso',
  };
}

/**
 * Edição → `{ corpo }` (só o que mudou, mais o `escopo`) ou `{ erros }`. Com baixa ativa, valor,
 * vencimento e comissão não vão (o back daria 409).
 *
 * @param {object} lancamento o original, da API
 * @param {object} valores o formulário
 * @param {{ escopo?: 'esta' | 'proximas', comBaixa?: boolean, categorias?: object[] }} [opcoes]
 */
export function corpoDaEdicao(
  lancamento,
  valores,
  { escopo = 'esta', comBaixa = false, categorias } = {},
) {
  const erros = {};
  const corpo = {};
  const descricao = String(valores.descricao ?? '').trim();

  if (!descricao) {
    erros.descricao = 'Informe a descrição.';
  } else if (descricao !== lancamento.descricao) {
    corpo.descricao = descricao;
  }

  const comparar = (chave, novo, antigo) => {
    if ((novo ?? null) !== (antigo ?? null)) {
      corpo[chave] = novo;
    }
  };

  // Categoria é obrigatória; "Outro" leva o texto (trocar de categoria o reenvia ou apaga).
  if (!valores.categoriaId) {
    erros.categoriaId = 'Escolha a categoria.';
  } else {
    const trocou = valores.categoriaId !== lancamento.categoria?.id;
    const exigeDetalhe = categoriaExigeDetalhe(
      categorias,
      valores.categoriaId,
      lancamento.categoria,
    );
    const detalhe = String(valores.categoriaDetalhe ?? '').trim();

    if (trocou) {
      corpo.categoriaId = valores.categoriaId;
    }

    if (exigeDetalhe && (trocou || detalhe !== (lancamento.categoriaDetalhe ?? ''))) {
      if (erroDoDetalhe(detalhe)) {
        erros.categoriaDetalhe = erroDoDetalhe(detalhe);
      } else {
        corpo.categoriaDetalhe = detalhe;
      }
    }
  }

  comparar('pessoaId', vazioParaNull(valores.pessoaId), lancamento.pessoa?.id);
  comparar('contraparte', vazioParaNull(valores.contraparte), lancamento.contraparte);
  comparar('observacao', vazioParaNull(valores.observacao), lancamento.observacao);

  if (!comBaixa) {
    const valorCentavos = valorPositivo(valores.valor);

    if (valorCentavos === null) {
      erros.valorCentavos = 'Informe um valor maior que zero, como 129,90.';
    } else if (valorCentavos !== lancamento.valorCentavos) {
      corpo.valorCentavos = valorCentavos;
    }

    if (!dataValida(valores.vencimento)) {
      erros.vencimento = ERRO_DATA;
    } else if (valores.vencimento !== lancamento.vencimento) {
      corpo.vencimento = valores.vencimento;
    }

    if (lancamento.natureza === 'receber') {
      const marcacao = comissaoDaConta(valores);

      if (marcacao.erros) {
        Object.assign(erros, marcacao.erros);
      } else if (!mesmaComissao(marcacao.comissao, lancamento.comissao)) {
        corpo.comissao = marcacao.comissao;
      }
    }
  }

  if (Object.keys(erros).length > 0) {
    return { erros };
  }

  return {
    corpo: { ...corpo, ...(lancamento.serie && { escopo }) },
    mudou: Object.keys(corpo).length > 0,
  };
}

/** Desconto que fecha o saldo com o valor digitado (botão "Quitar com desconto"). */
export function descontoParaQuitar(saldoCentavos, valorCentavos) {
  return Math.max(0, saldoCentavos - (Number(valorCentavos) || 0));
}

/** Preferência local: a última conta usada na baixa, por tenant e natureza. */
export const chaveDaUltimaConta = (tenantId, natureza) =>
  `financeiro:ultima-conta:${tenantId ?? 'anonimo'}:${natureza}`;

/**
 * Conta que a baixa já traz escolhida: a única ativa ou a última usada, se ainda estiver ativa.
 *
 * @param {{ id: string }[]} contasAtivas
 * @param {unknown} ultimaContaId
 * @returns {string} `''` quando a pessoa precisa escolher
 */
export function contaSugerida(contasAtivas, ultimaContaId) {
  if (contasAtivas.length === 1) {
    return contasAtivas[0].id;
  }

  return contasAtivas.some(({ id }) => id === ultimaContaId) ? String(ultimaContaId) : '';
}

/**
 * "Quitar com desconto": o desconto que fecha o saldo com o valor digitado. Só olha o valor: conta,
 * forma e data podem ainda estar em branco.
 *
 * @param {string} valor em reais
 * @param {number} saldoCentavos
 * @returns {{ descontoCentavos: number } | { erros: Record<string, string> }}
 */
export function descontoDaQuitacao(valor, saldoCentavos) {
  const valorCentavos = valorPositivo(valor);

  if (valorCentavos === null) {
    return { erros: { valorCentavos: ERRO_VALOR_DA_BAIXA } };
  }

  return { descontoCentavos: descontoParaQuitar(saldoCentavos, valorCentavos) };
}

/**
 * Baixa → `{ corpo }` (sem a `chave`) ou `{ erros }`. Valor abate o saldo; juros é o que se pagou a
 * mais; desconto só quitando (valor + desconto = saldo). Data vazia = hoje no fuso do tenant.
 *
 * @param {{ contaId: string, forma: string, valor: string, juros?: string, desconto?: string,
 *   data?: string }} valores
 * @param {number} saldoCentavos
 */
export function validarBaixa(valores, saldoCentavos) {
  const erros = {};
  const valorCentavos = valorPositivo(valores.valor);
  const jurosCentavos = valorOpcional(valores.juros);
  const descontoCentavos = valorOpcional(valores.desconto);
  const data = vazioParaNull(valores.data);

  if (!valores.contaId) {
    erros.contaId = 'Escolha a conta.';
  }

  if (!valores.forma) {
    erros.forma = 'Escolha a forma de pagamento.';
  }

  if (valorCentavos === null) {
    erros.valorCentavos = ERRO_VALOR_DA_BAIXA;
  } else if (valorCentavos > saldoCentavos) {
    erros.valorCentavos = 'O valor passa do saldo em aberto. Lance o excedente em juros/multa.';
  }

  if (jurosCentavos === null) {
    erros.jurosCentavos = 'Valor inválido.';
  }

  if (descontoCentavos === null) {
    erros.descontoCentavos = 'Valor inválido.';
  } else if (
    descontoCentavos > 0 &&
    valorCentavos !== null &&
    valorCentavos + descontoCentavos !== saldoCentavos
  ) {
    erros.descontoCentavos =
      'O desconto só vale quitando: valor + desconto precisa fechar o saldo.';
  }

  if (data && !dataValida(data)) {
    erros.data = ERRO_DATA;
  }

  if (Object.keys(erros).length > 0) {
    return { erros };
  }

  return {
    corpo: {
      contaId: valores.contaId,
      forma: valores.forma,
      valorCentavos,
      jurosCentavos,
      descontoCentavos,
      ...(data && { data }),
    },
  };
}

/**
 * Assinatura do pedido idempotente: a mesma chave só vale para o mesmo conteúdo, então uma
 * assinatura nova pede uma chave nova.
 */
export function assinaturaDoPedido(corpo) {
  return JSON.stringify(Object.entries(corpo).sort(([a], [b]) => a.localeCompare(b)));
}

/** Gerador de chave de pedido (UUID). Isolado para o teste injetar um fixo. */
export function novaChave(gerar = () => globalThis.crypto.randomUUID()) {
  return gerar();
}

/** @returns {{ chave: string, assinatura: string | null }} `assinatura`: a do último envio */
export const novoPedido = (gerar) => ({ chave: novaChave(gerar), assinatura: null });

/** Repete a chave no reenvio igual; conteúdo diferente do último envio ganha outra. */
export function pedidoDoEnvio(pedido, corpo, gerar) {
  const assinatura = assinaturaDoPedido(corpo);
  const mudou = pedido.assinatura !== null && pedido.assinatura !== assinatura;

  return { chave: mudou ? novaChave(gerar) : pedido.chave, assinatura };
}

/**
 * Texto em reais com sinal opcional (saldo inicial pode ser negativo) → centavos.
 *
 * @returns {{ valor: number } | { erro: true }}
 */
export function centavosComSinal(texto) {
  const limpo = String(texto ?? '').trim();

  if (!limpo) {
    return { valor: 0 };
  }

  const negativo = limpo.startsWith('-');
  const lido = centavosDeReais(negativo ? limpo.slice(1) : limpo);

  return 'valor' in lido ? { valor: negativo ? -lido.valor : lido.valor } : lido;
}

/** Conta → `{ corpo }` ou `{ erros }`. @param {{ nome: string, saldoInicial: string }} valores */
export function validarConta(valores) {
  const nome = String(valores.nome ?? '').trim();
  const saldo = centavosComSinal(valores.saldoInicial);
  const erros = {};

  if (!nome) {
    erros.nome = 'Informe o nome da conta.';
  }

  if (!('valor' in saldo)) {
    erros.saldoInicialCentavos = 'Use um valor como 1.500,00 ou -200,00.';
  }

  return Object.keys(erros).length > 0
    ? { erros }
    : { corpo: { nome, saldoInicialCentavos: saldo.valor } };
}

/**
 * Transferência → `{ corpo }` (sem a `chave`) ou `{ erros }`.
 *
 * @param {{ contaOrigemId: string, contaDestinoId: string, valor: string, data?: string,
 *   descricao?: string }} valores
 */
export function validarTransferencia(valores) {
  const erros = {};
  const valorCentavos = valorPositivo(valores.valor);
  const data = vazioParaNull(valores.data);

  if (!valores.contaOrigemId) {
    erros.contaOrigemId = 'Escolha a conta de origem.';
  }

  if (!valores.contaDestinoId) {
    erros.contaDestinoId = 'Escolha a conta de destino.';
  } else if (valores.contaDestinoId === valores.contaOrigemId) {
    erros.contaDestinoId = 'Escolha uma conta diferente da origem.';
  }

  if (valorCentavos === null) {
    erros.valorCentavos = 'Informe um valor maior que zero.';
  }

  if (data && !dataValida(data)) {
    erros.data = ERRO_DATA;
  }

  if (Object.keys(erros).length > 0) {
    return { erros };
  }

  return {
    corpo: {
      contaOrigemId: valores.contaOrigemId,
      contaDestinoId: valores.contaDestinoId,
      valorCentavos,
      ...(data && { data }),
      ...(vazioParaNull(valores.descricao) && { descricao: vazioParaNull(valores.descricao) }),
    },
  };
}

/**
 * Filtros da lista → query string (sem `?`). Na lixeira, só ela e a página.
 *
 * @param {{ natureza?: string, status?: string, vencimentoDe?: string, vencimentoAte?: string,
 *   categoriaId?: string, pessoaId?: string, busca?: string, lixeira?: boolean,
 *   page?: number }} filtros
 */
export function queryDosLancamentos(filtros = {}) {
  const params = new URLSearchParams();
  const definir = (chave, valor) => {
    if (valor !== undefined && valor !== null && String(valor).trim() !== '') {
      params.set(chave, String(valor).trim());
    }
  };

  if (filtros.lixeira) {
    params.set('lixeira', 'true');
  } else {
    if (Object.hasOwn(NATUREZAS, filtros.natureza ?? '')) {
      definir('natureza', filtros.natureza);
    }

    if (Object.hasOwn(FILTROS_STATUS, filtros.status ?? '')) {
      definir('status', filtros.status);
    }

    if (dataValida(filtros.vencimentoDe)) {
      definir('vencimentoDe', filtros.vencimentoDe);
    }

    if (dataValida(filtros.vencimentoAte)) {
      definir('vencimentoAte', filtros.vencimentoAte);
    }

    definir('categoriaId', filtros.categoriaId);
    definir('pessoaId', filtros.pessoaId);
    definir('busca', filtros.busca);
  }

  params.set('page', String(Math.max(1, Number(filtros.page) || 1)));
  params.set('perPage', String(TAMANHO_LISTA));

  return params.toString();
}

/** Filtros do fluxo → query string. Sem datas, o back usa o mês atual no fuso do tenant. */
export function queryDoFluxo({ de, ate, agrupar, contaId } = {}) {
  const params = new URLSearchParams();

  if (dataValida(de)) {
    params.set('de', de);
  }

  if (dataValida(ate)) {
    params.set('ate', ate);
  }

  if (Object.hasOwn(AGRUPAMENTOS, agrupar ?? '')) {
    params.set('agrupar', agrupar);
  }

  if (contaId) {
    params.set('contaId', contaId);
  }

  return params.toString();
}

const MESES = Object.freeze([
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
]);

/** Rótulo do período: "05/01" (dia), "05/01–11/01" (semana), "jan/27" (mês). */
export function rotuloDoPeriodo(periodo, agrupar) {
  const inicio = DIA.exec(periodo.inicio ?? '');
  const fim = DIA.exec(periodo.fim ?? '');

  if (!inicio) {
    return '—';
  }

  if (agrupar === 'mes') {
    return `${MESES[Number(inicio[2]) - 1]}/${inicio[1].slice(2)}`;
  }

  const curto = (partes) => `${partes[3]}/${partes[2]}`;

  return agrupar === 'semana' && fim ? `${curto(inicio)}–${curto(fim)}` : curto(inicio);
}

/** `atrasados` do fluxo (nulo com conta) → `{ receber, pagar }` ou `null`; só com algo em atraso. */
function atrasadosDoFluxo(atrasados) {
  if (!atrasados) {
    return null;
  }

  const ler = (parte) => ({
    centavos: parte?.centavos ?? 0,
    quantidade: parte?.quantidade ?? 0,
  });
  const receber = ler(atrasados.receber);
  const pagar = ler(atrasados.pagar);

  return receber.quantidade + pagar.quantidade > 0 ? { receber, pagar } : null;
}

/**
 * Resposta do fluxo → linhas do gráfico e da tabela. Saídas vêm positivas da API e seguem
 * positivas (as barras mostram o tamanho; a tabela, o sinal no rótulo).
 */
export function linhasDoFluxo(resposta) {
  const agrupar = resposta?.agrupar ?? 'dia';
  const comPrevisto = resposta?.periodos?.some((periodo) => periodo.previsto) ?? false;

  return {
    comPrevisto,
    saldoInicialCentavos: resposta?.saldoInicialCentavos ?? 0,
    atrasados: atrasadosDoFluxo(resposta?.atrasados),
    linhas: (resposta?.periodos ?? []).map((periodo) => ({
      rotulo: rotuloDoPeriodo(periodo, agrupar),
      inicio: periodo.inicio,
      fim: periodo.fim,
      entradas: periodo.realizado?.entradasCentavos ?? 0,
      saidas: periodo.realizado?.saidasCentavos ?? 0,
      transferenciasEntrada: periodo.realizado?.transferenciasEntradaCentavos ?? 0,
      transferenciasSaida: periodo.realizado?.transferenciasSaidaCentavos ?? 0,
      previstoEntradas: periodo.previsto?.entradasCentavos ?? null,
      previstoSaidas: periodo.previsto?.saidasCentavos ?? null,
      saldoRealizado: periodo.saldoRealizadoCentavos ?? 0,
      saldoProjetado: periodo.saldoProjetadoCentavos ?? null,
    })),
  };
}

/** Baixa ativa trava valor, vencimento e exclusão (o back daria 409). */
export function temBaixaAtiva(lancamento) {
  return (
    (lancamento?.abatidoCentavos ?? 0) > 0 ||
    (lancamento?.baixas ?? []).some((baixa) => !baixa.estornadaEm)
  );
}
