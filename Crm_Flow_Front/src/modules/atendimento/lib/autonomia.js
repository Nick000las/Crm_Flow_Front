/**
 * @file Regras puras da autonomia do bot (S2-A08/S2-A10): níveis e rótulos, opções habilitadas por
 * teto e bloqueio, validação do teto de desconto, aplicação otimista e texto do histórico.
 */
import { TEXTOS_AUTONOMIA as T } from './autonomia-textos.js';

/** Do mais livre ao mais restrito, na ordem em que aparecem na tela. */
export const NIVEIS_DE_AUTONOMIA = Object.freeze(['autonomo', 'sombra', 'desligado']);

/** @param {string} nivel */
export const rotuloDoNivel = (nivel) => T.niveis[nivel] ?? nivel;

/**
 * Motivo por extenso de "Faz sozinho" estar indisponível por causa do teto, ou `null`.
 *
 * @param {{ autonomiaMaxima?: string, limite?: string | null }} item
 * @returns {string | null}
 */
export function textoDoTeto(item) {
  if (item.autonomiaMaxima === 'autonomo') {
    return null;
  }

  if (item.limite === 'irreversivel') {
    return T.limiteIrreversivel;
  }

  if (item.limite === 'sempre_pede_aprovacao') {
    return T.limiteSempreAprova;
  }

  return T.limiteGenerico;
}

/** Ação de desconto sem teto definido: só "Nunca faz" é permitido. */
export const estaBloqueadaPorDesconto = (item) => item.bloqueio === 'sem_teto_de_desconto';

/**
 * As três opções da ação, cada uma com `habilitada` e, quando não, o `motivo`.
 *
 * @param {object} item  ferramenta da API
 * @returns {{ valor: string, rotulo: string, habilitada: boolean, motivo: string | null }[]}
 */
export function opcoesDaAcao(item) {
  const bloqueada = estaBloqueadaPorDesconto(item);
  const limitada = item.autonomiaMaxima !== 'autonomo';

  return NIVEIS_DE_AUTONOMIA.map((valor) => {
    let motivo = null;

    if (bloqueada && valor !== 'desligado') {
      motivo = T.semTetoAviso;
    } else if (limitada && valor === 'autonomo') {
      motivo = textoDoTeto(item);
    }

    return { valor, rotulo: rotuloDoNivel(valor), habilitada: motivo === null, motivo };
  });
}

/**
 * Troca o nível de uma ação sem mexer no resto.
 *
 * @param {any} atual  resposta do GET (ou `undefined`)
 * @param {string} nome
 * @param {string} autonomia
 */
export function aplicarAutonomia(atual, nome, autonomia) {
  if (!atual) {
    return atual;
  }

  return {
    ...atual,
    itens: atual.itens.map((item) => (item.nome === nome ? { ...item, autonomia } : item)),
  };
}

/** @param {any} atual @param {boolean} ligado */
export function aplicarObservacao(atual, ligado) {
  return atual ? { ...atual, observacao: { ...atual.observacao, ligado } } : atual;
}

/**
 * Valida o texto do teto. Em branco = sem teto (`valor: null`, válido). Aceita vírgula ou ponto.
 *
 * @param {string} texto
 * @returns {{ valor: number | null, erro: string | null }}
 */
export function validarPercentual(texto) {
  const limpo = String(texto ?? '')
    .trim()
    .replace(',', '.');

  if (limpo === '') {
    return { valor: null, erro: null };
  }

  if (!/^\d+(\.\d+)?$/.test(limpo)) {
    return { valor: null, erro: T.tetoErroNumero };
  }

  if (!/^\d+(\.\d{1,2})?$/.test(limpo)) {
    return { valor: null, erro: T.tetoErroCasas };
  }

  const valor = Number(limpo);

  return valor > 100 ? { valor: null, erro: T.tetoErroFaixa } : { valor, erro: null };
}

/** Texto do campo para o valor salvo (`null` vira em branco; decimal com vírgula). */
export const textoDoPercentual = (valor) =>
  valor === null || valor === undefined ? '' : String(valor).replace('.', ',');

/**
 * Corpo do PUT do teto. Preserva o teto por produto, que esta tela não edita.
 *
 * @param {number | null} percentualMaximo
 * @param {{ produtoId: string, percentualMaximo: number }[]} [porProduto]
 */
export const corpoDoTeto = (percentualMaximo, porProduto) => ({
  percentualMaximo,
  ...(porProduto ? { porProduto } : {}),
});

/** "11/12 14:30" no horário local; texto vazio se a data for inválida. */
export function formatarQuando(iso) {
  const data = new Date(iso);

  if (!iso || Number.isNaN(data.getTime())) {
    return '';
  }

  const dois = (n) => String(n).padStart(2, '0');

  return `${dois(data.getDate())}/${dois(data.getMonth() + 1)} ${dois(data.getHours())}:${dois(data.getMinutes())}`;
}

/**
 * Frase de uma mudança do histórico.
 *
 * @param {{ ferramenta: string, de: string, para: string, por: { nome: string } | null, em: string }} mudanca
 * @param {{ nome: string, titulo?: string }[]} itens  para trocar o nome técnico pelo título
 */
export function descreverMudanca(mudanca, itens = []) {
  const titulo = itens.find((item) => item.nome === mudanca.ferramenta)?.titulo;

  return T.mudanca(
    mudanca.por?.nome ?? T.alguem,
    titulo ?? mudanca.ferramenta,
    rotuloDoNivel(mudanca.de),
    rotuloDoNivel(mudanca.para),
    formatarQuando(mudanca.em),
  );
}
