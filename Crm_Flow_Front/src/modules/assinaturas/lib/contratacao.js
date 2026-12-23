/**
 * @file Formulários do ciclo (M9.2): contratar, trocar, pausar e cancelar ↔ API. Na troca vai só o que
 * mudou: `planoId` adota a versão atual do plano, e `addons` é a lista inteira. Puro.
 */
import { textoDeCentavos } from '../../../lib/dinheiro.js';
import { dataValida, formatarDia } from '../../financeiro/lib/financeiro.js';
import { lerInteiro } from './assinaturas.js';
import {
  estaPausada,
  rotuloDoCiclo,
  SUSPENSA,
  temCancelamentoAgendado,
  textoDoValor,
} from './ciclo.js';

const QUANTIDADE_MAX = 10_000;
const ADDONS_MAX = 30;
const MOTIVO_MIN = 3;

export const MOTIVO_MAX = 500;

const PRECOS = Object.freeze({ mensal: 'mensalCentavos', anual: 'anualCentavos' });
const precoNoCiclo = (versao, ciclo) => versao[PRECOS[ciclo]] ?? null;
const semPreco = (ciclo) => `Sem preço no ciclo ${rotuloDoCiclo(ciclo).toLowerCase()}`;

/** "R$ 249,00 por mês" ou "Sem preço no ciclo anual". */
function textoDoPreco(versao, ciclo) {
  const valorCentavos = precoNoCiclo(versao, ciclo);

  return valorCentavos === null ? semPreco(ciclo) : textoDoValor({ valorCentavos, ciclo });
}

/**
 * Opções do select de plano. Na troca, o próprio plano só aparece se tem versão mais nova: escolher
 * a mesma não muda nada.
 *
 * @param {any[]} planos
 * @param {string} ciclo
 * @param {{ id: string, versaoId: string }} [atual] o plano da assinatura
 */
export const opcoesDePlano = (planos, ciclo, atual) =>
  planos
    .filter(({ versao }) => versao.id !== atual?.versaoId)
    .map(({ id, nome, versao }) => ({
      valor: id,
      rotulo: [
        nome,
        id === atual?.id && `versão ${versao.numero}, a atual`,
        textoDoPreco(versao, ciclo),
      ]
        .filter(Boolean)
        .join(' · '),
    }));

/**
 * Um campo de quantidade por add-on: os do catálogo e os que já estão na assinatura, mesmo
 * arquivados. O que já está continua na versão que tem, e dela só se sabe o número.
 *
 * @param {any[]} catalogo
 * @param {any[]} [atuais] `assinatura.addons`
 * @returns {{ id: string, nome: string, versao: any | null, numero: number }[]}
 */
export function linhasDeAddons(catalogo, atuais = []) {
  const doCatalogo = new Map(catalogo.map((item) => [item.id, item]));
  const daAssinatura = atuais.map(({ id, nome, versaoId, numero }) => {
    const versao = doCatalogo.get(id)?.versao;

    return { id, nome, numero, versao: versao?.id === versaoId ? versao : null };
  });
  const presentes = new Set(atuais.map(({ id }) => id));

  return [
    ...daAssinatura,
    ...catalogo
      .filter(({ id }) => !presentes.has(id))
      .map(({ id, nome, versao }) => ({ id, nome, numero: versao.numero, versao })),
  ];
}

/** @param {ReturnType<typeof linhasDeAddons>[number]} linha @param {string} ciclo */
export function ajudaDoAddon({ versao, numero }, ciclo) {
  if (!versao) {
    return `Na versão ${numero}, a que está na assinatura`;
  }

  const maximo = versao.quantidadeMaxima;

  return [textoDoPreco(versao, ciclo), maximo && `até ${maximo.toLocaleString('pt-BR')}`]
    .filter(Boolean)
    .join(' · ');
}

const quantidadesDe = (addons) =>
  Object.fromEntries(addons.map(({ id, quantidade }) => [id, String(quantidade)]));

export const valoresDaContratacao = (clienteId = '') => ({
  clienteId,
  planoId: '',
  ciclo: 'mensal',
  quantidades: {},
  cupomId: '',
});

/** `planoId` vazio é "manter o plano". */
export const valoresDaTroca = ({ ciclo, addons }) => ({
  planoId: '',
  ciclo,
  quantidades: quantidadesDe(addons),
});

/** Erros de quantidade saem em `addons.<id>`; o da lista, em `addons`. */
function lerAddons(linhas, { quantidades, ciclo }, erros) {
  const addons = [];

  for (const { id, versao } of linhas) {
    const lido = lerInteiro(quantidades[id], {
      min: 0,
      max: Math.min(versao?.quantidadeMaxima ?? QUANTIDADE_MAX, QUANTIDADE_MAX),
    });

    if ('erro' in lido) {
      erros[`addons.${id}`] = lido.erro;
    } else if (lido.valor) {
      addons.push({ addonId: id, quantidade: lido.valor });

      if (versao && precoNoCiclo(versao, ciclo) === null) {
        erros[`addons.${id}`] = `${semPreco(ciclo)}.`;
      }
    }
  }

  if (addons.length > ADDONS_MAX) {
    erros.addons = `No máximo ${ADDONS_MAX} add-ons por assinatura.`;
  }

  return addons;
}

function conferirPlano(planos, { planoId, ciclo }, erros) {
  const plano = planos.find(({ id }) => id === planoId);

  if (plano && precoNoCiclo(plano.versao, ciclo) === null) {
    erros.ciclo = `Este plano não tem preço no ciclo ${rotuloDoCiclo(ciclo).toLowerCase()}.`;
  }
}

const resultado = (corpo, erros) => (Object.keys(erros).length > 0 ? { erros } : { corpo });

/**
 * O corpo da prévia e da contratação.
 *
 * @param {ReturnType<typeof valoresDaContratacao>} valores
 * @param {{ planos: any[], linhas: ReturnType<typeof linhasDeAddons> }} catalogo
 */
export function lerContratacao(valores, { planos, linhas }) {
  const { clienteId, planoId, ciclo, cupomId } = valores;
  const erros = {};

  if (!clienteId) {
    erros.clienteId = 'Escolha o cliente.';
  }

  if (!planoId) {
    erros.planoId = 'Escolha o plano.';
  }

  conferirPlano(planos, valores, erros);

  return resultado(
    {
      clienteId,
      planoId,
      ciclo,
      addons: lerAddons(linhas, valores, erros),
      cupomId: cupomId || null,
    },
    erros,
  );
}

const mesmosAddons = (atuais, addons) =>
  atuais.length === addons.length &&
  atuais.every(({ id, quantidade }) =>
    addons.some((novo) => novo.addonId === id && novo.quantidade === quantidade),
  );

/**
 * O corpo da prévia e da troca, só com o que mudou; `{}` quando nada mudou.
 *
 * @param {any} assinatura
 * @param {ReturnType<typeof valoresDaTroca>} valores
 * @param {{ planos: any[], linhas: ReturnType<typeof linhasDeAddons> }} catalogo
 */
export function lerTroca(assinatura, valores, { planos, linhas }) {
  const erros = {};

  conferirPlano(planos, valores, erros);

  const addons = lerAddons(linhas, valores, erros);

  return resultado(
    {
      ...(valores.planoId && { planoId: valores.planoId }),
      ...(valores.ciclo !== assinatura.ciclo && { ciclo: valores.ciclo }),
      ...(!mesmosAddons(assinatura.addons, addons) && { addons }),
    },
    erros,
  );
}

/** A diferença que a troca gera, em uma frase. @param {number} rateioCentavos */
export function textoDoRateio(rateioCentavos) {
  if (rateioCentavos === 0) {
    return 'Sem diferença a acertar.';
  }

  return rateioCentavos > 0
    ? `Diferença pelos dias que faltam: ${textoDeCentavos(rateioCentavos)} a mais.`
    : `Crédito pelos dias que faltam: ${textoDeCentavos(-rateioCentavos)}.`;
}

/** @param {string} voltaEm vazio é sem data de volta @param {string} renovaEm quando a pausa começa */
export function lerPausa(voltaEm, renovaEm) {
  if (!voltaEm) {
    return { corpo: {} };
  }

  if (!dataValida(voltaEm)) {
    return { erros: { voltaEm: 'Use uma data entre 2000 e 2100.' } };
  }

  return voltaEm > renovaEm
    ? { corpo: { voltaEm } }
    : { erros: { voltaEm: `A volta precisa ser depois de ${formatarDia(renovaEm)}.` } };
}

export const IMEDIATO = 'imediato';

/** Pausada ou suspensa, não há período a esperar: a API cancela na hora, com qualquer `quando`. */
export const cancelaNaHora = (assinatura) =>
  estaPausada(assinatura) || assinatura.situacao === SUSPENSA;

/**
 * Quando o cancelamento pode valer. Já agendado, só dá para antecipar.
 *
 * @param {any} assinatura
 * @returns {{ valor: string, rotulo: string }[]} vazio: não há o que escolher
 */
export function opcoesDeCancelamento(assinatura) {
  if (cancelaNaHora(assinatura) || temCancelamentoAgendado(assinatura)) {
    return [];
  }

  return [
    {
      valor: 'fim_do_periodo',
      rotulo: assinatura.trialAte ? 'No fim do teste' : 'No fim do período atual',
    },
    { valor: IMEDIATO, rotulo: 'Agora, sem reembolso' },
  ];
}

/** O mesmo limite em toda ação com motivo. @param {string} motivo @returns {string | null} */
export function erroDoMotivo(motivo) {
  const { length } = motivo.trim();

  return length < MOTIVO_MIN || length > MOTIVO_MAX
    ? `Escreva o motivo, com ${MOTIVO_MIN} a ${MOTIVO_MAX} caracteres.`
    : null;
}

/** Sem `quando`, vale a regra. @param {{ motivo: string, quando: string }} valores */
export function lerCancelamento({ motivo, quando }) {
  const erro = erroDoMotivo(motivo);

  return erro
    ? { erros: { motivo: erro } }
    : { corpo: { motivo: motivo.trim(), ...(quando && { quando }) } };
}
