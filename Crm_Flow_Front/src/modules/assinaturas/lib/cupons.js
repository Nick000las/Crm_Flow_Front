/**
 * @file Cupons das assinaturas (M9.1): situação, textos do desconto e os corpos de criar e editar.
 * Código, tipo, valor e duração não mudam depois de criados. Puro.
 */
import { centavosDeReais, textoDeCentavos } from '../../../lib/dinheiro.js';
import { dataValida, formatarDia } from '../../financeiro/lib/financeiro.js';
import { lerInteiro, soOQueMudou, textoOuNull } from './assinaturas.js';

export const SITUACAO_ARQUIVADO = 'arquivado';
export const SITUACAO_ATIVO = 'ativo';

const SITUACOES = Object.freeze({
  [SITUACAO_ATIVO]: { rotulo: 'Ativo', variante: 'success' },
  agendado: { rotulo: 'Agendado', variante: 'info' },
  expirado: { rotulo: 'Expirado', variante: 'warning' },
  esgotado: { rotulo: 'Esgotado', variante: 'warning' },
  [SITUACAO_ARQUIVADO]: { rotulo: 'Arquivado', variante: 'outline' },
});

/** @param {string} situacao */
export const situacaoDoCupom = (situacao) =>
  SITUACOES[situacao] ?? { rotulo: situacao, variante: 'outline' };

const TIPOS = Object.freeze({ percentual: 'Percentual', fixo: 'Valor fixo' });
const DURACOES = Object.freeze({
  uma_vez: 'Uma vez',
  meses: 'Por alguns meses',
  sempre: 'Sempre',
});

/** Lista do back → opções do select. */
const opcoes = (chaves, rotulos) =>
  chaves.map((valor) => ({ valor, rotulo: rotulos[valor] ?? valor }));

export const opcoesDeTipo = (chaves) => opcoes(chaves, TIPOS);
export const opcoesDeDuracao = (chaves) => opcoes(chaves, DURACOES);

const MESES_MAX = 120;
const CODIGO = /^[A-Z0-9_-]{3,30}$/;
const PERCENTUAL = /^\d{1,3}([.,]\d{1,2})?$/;

/** "12,5" → 12.5. @returns {{ valor: number } | { erro: string }} */
export function lerPercentual(digitado) {
  const texto = digitado.trim();
  const valor = PERCENTUAL.test(texto) ? Number(texto.replace(',', '.')) : 0;

  return valor > 0 && valor <= 100
    ? { valor }
    : { erro: 'Use um percentual maior que zero e até 100, com até duas casas.' };
}

/** "12,5%" ou "R$ 50,00". */
export const textoDoDesconto = ({ tipo, percentual, valorCentavos }) =>
  tipo === 'percentual'
    ? `${percentual.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`
    : textoDeCentavos(valorCentavos);

/** "Por 3 meses", "Uma vez" ou "Sempre". */
export function textoDaDuracao({ duracao, meses }) {
  return duracao === 'meses'
    ? `Por ${meses} ${meses === 1 ? 'mês' : 'meses'}`
    : (DURACOES[duracao] ?? duracao);
}

/** "3 de 50" ou, sem limite, "3". */
export const textoDosUsos = ({ usos, limiteUsos }) =>
  [usos, limiteUsos]
    .filter((numero) => typeof numero === 'number')
    .map((numero) => numero.toLocaleString('pt-BR'))
    .join(' de ');

export function textoDaValidade({ validoDe, validoAte }) {
  if (validoDe && validoAte) {
    return `De ${formatarDia(validoDe)} a ${formatarDia(validoAte)}`;
  }

  if (validoDe) {
    return `A partir de ${formatarDia(validoDe)}`;
  }

  return validoAte ? `Até ${formatarDia(validoAte)}` : 'Sem prazo';
}

/** O que dá para editar, em textos do formulário. */
export function valoresDaValidade(cupom) {
  return {
    descricao: cupom?.descricao ?? '',
    validoDe: cupom?.validoDe ?? '',
    validoAte: cupom?.validoAte ?? '',
    limiteUsos: cupom?.limiteUsos ? String(cupom.limiteUsos) : '',
  };
}

export const valoresDoCupomNovo = () => ({
  codigo: '',
  tipo: 'percentual',
  percentual: '',
  valorCentavos: '',
  duracao: 'uma_vez',
  meses: '',
  ...valoresDaValidade(null),
});

function lerValidade(valores, erros) {
  const limite = lerInteiro(valores.limiteUsos);
  const validoDe = textoOuNull(valores.validoDe);
  const validoAte = textoOuNull(valores.validoAte);

  if ('erro' in limite) {
    erros.limiteUsos = limite.erro;
  }

  for (const [chave, dia] of Object.entries({ validoDe, validoAte })) {
    if (dia && !dataValida(dia)) {
      erros[chave] = 'Use uma data entre 2000 e 2100.';
    }
  }

  if (validoDe && validoAte && validoAte < validoDe) {
    erros.validoAte = 'O fim da validade vem antes do começo.';
  }

  return {
    descricao: textoOuNull(valores.descricao),
    validoDe,
    validoAte,
    limiteUsos: limite.valor ?? null,
  };
}

const resultado = (corpo, erros) => (Object.keys(erros).length > 0 ? { erros } : { corpo });

/** Corpo do `POST`. Só vai o campo do tipo e da duração escolhidos: o do outro dá 400. */
export function lerCupomNovo(valores) {
  const erros = {};
  const codigo = valores.codigo.trim().toUpperCase();
  const corpo = { codigo, tipo: valores.tipo, duracao: valores.duracao };

  if (!CODIGO.test(codigo)) {
    erros.codigo = 'Use de 3 a 30 letras, números, hífen ou sublinhado.';
  }

  if (valores.tipo === 'percentual') {
    const lido = lerPercentual(valores.percentual);

    if ('erro' in lido) {
      erros.percentual = lido.erro;
    } else {
      corpo.percentual = lido.valor;
    }
  } else {
    const lido = centavosDeReais(valores.valorCentavos);

    corpo.valorCentavos = 'valor' in lido ? lido.valor : 0;

    if (corpo.valorCentavos <= 0) {
      erros.valorCentavos = 'Informe um valor maior que zero, como 50,00.';
    }
  }

  if (valores.duracao === 'meses') {
    const meses = lerInteiro(valores.meses, { max: MESES_MAX });

    corpo.meses = meses.valor ?? null;

    if (corpo.meses === null) {
      erros.meses = meses.erro ?? 'Informe por quantos meses.';
    }
  }

  return resultado({ ...corpo, ...lerValidade(valores, erros) }, erros);
}

/** Corpo do `PATCH`: só o que mudou na validade, no limite e na descrição. */
export function lerEdicaoDoCupom(cupom, valores) {
  const erros = {};
  const depois = lerValidade(valores, erros);

  return resultado(soOQueMudou(lerValidade(valoresDaValidade(cupom), {}), depois), erros);
}
