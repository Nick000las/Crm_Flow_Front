/**
 * @file Regras puras da Pontuação da conversa (S2-E06): o texto do selo, a cor da faixa (mapeada
 * em tokens semânticos, nunca em hexadecimal), a tendência com texto acessível e os pontos da
 * explicação com sinal ("+25", "−20", com o sinal de menos tipográfico).
 */
import { TEXTOS_PONTUACAO as T } from './pontuacao-textos.js';

/** Sinal de menos tipográfico (U+2212), que o leitor de tela lê como "menos". */
export const SINAL_DE_MENOS = '−';

/** Cores que o back aceita numa faixa, na ordem do seletor. */
export const CORES_DA_FAIXA = Object.freeze([
  Object.freeze({ valor: 'cinza', rotulo: 'Cinza' }),
  Object.freeze({ valor: 'azul', rotulo: 'Azul' }),
  Object.freeze({ valor: 'amarelo', rotulo: 'Amarelo' }),
  Object.freeze({ valor: 'laranja', rotulo: 'Laranja' }),
  Object.freeze({ valor: 'verde', rotulo: 'Verde' }),
  Object.freeze({ valor: 'vermelho', rotulo: 'Vermelho' }),
]);

/** A cor do contrato vira classe de fundo de um token existente em `index.css`. */
const CLASSE_DO_MARCADOR = Object.freeze({
  cinza: 'bg-muted-foreground',
  azul: 'bg-info',
  amarelo: 'bg-warning',
  laranja: 'bg-destructive/60',
  verde: 'bg-success',
  vermelho: 'bg-destructive',
});

/** @param {string | undefined | null} cor */
export const classeDoMarcador = (cor) => CLASSE_DO_MARCADOR[cor ?? ''] ?? CLASSE_DO_MARCADOR.cinza;

/** @param {string | undefined | null} cor */
export const rotuloDaCor = (cor) => CORES_DA_FAIXA.find((item) => item.valor === cor)?.rotulo ?? '';

/**
 * Pontos com o sinal sempre à vista: "+25", "−20" e "0".
 *
 * @param {number} pontos
 * @returns {string}
 */
export function formatarPontos(pontos) {
  const numero = Math.trunc(Number(pontos));

  if (!Number.isFinite(numero) || numero === 0) {
    return '0';
  }

  return numero > 0 ? `+${numero}` : `${SINAL_DE_MENOS}${Math.abs(numero)}`;
}

/**
 * Tendência para a tela: o texto lido e a direção do ícone. `null` (sem histórico) não mostra nada.
 *
 * @param {'subiu' | 'caiu' | 'estavel' | null | undefined} tendencia
 * @returns {{ chave: 'subiu' | 'caiu' | 'estavel', texto: string } | null}
 */
export function descreverTendencia(tendencia) {
  if (tendencia !== 'subiu' && tendencia !== 'caiu' && tendencia !== 'estavel') {
    return null;
  }

  return { chave: tendencia, texto: T.tendencia[tendencia] };
}

/**
 * O que o selo mostra: o rótulo da faixa e o número (a cor nunca é a única pista). Sem faixa, só o
 * número.
 *
 * @param {{ score: number, faixa?: { rotulo: string } | null }} pontuacao
 */
export function textoDoSelo({ score, faixa }) {
  return faixa?.rotulo ? `${faixa.rotulo} · ${score}` : String(score);
}

/**
 * Frase para o leitor de tela: "Pontuação da conversa: 82, faixa Quente".
 *
 * @param {{ score: number, faixa?: { rotulo: string } | null }} pontuacao
 */
export function descricaoDoSelo({ score, faixa }) {
  return faixa?.rotulo ? `${T.titulo}: ${score}, faixa ${faixa.rotulo}` : `${T.titulo}: ${score}`;
}

/**
 * A explicação pronta para listar: o rótulo do back e os pontos com sinal, sem repetir sinal.
 *
 * @param {{ sinal: string, rotulo: string, pontos: number }[] | undefined} explicacao
 * @returns {{ chave: string, rotulo: string, pontos: string, positivo: boolean }[]}
 */
export function linhasDaExplicacao(explicacao) {
  return (explicacao ?? []).map((item, indice) => ({
    chave: `${item.sinal}-${indice}`,
    rotulo: item.rotulo,
    pontos: formatarPontos(item.pontos),
    positivo: item.pontos > 0,
  }));
}

/**
 * Opções do filtro por faixa, vindas da configuração (na ordem do menor para o maior mínimo).
 * Sem configuração (403, carregando), só a opção "todas" existe e a lista é vazia.
 *
 * @param {{ chave: string, rotulo: string }[] | undefined | null} faixas
 * @returns {{ valor: string, rotulo: string }[]}
 */
export function opcoesDeFaixa(faixas) {
  return (faixas ?? []).map((faixa) => ({ valor: faixa.chave, rotulo: faixa.rotulo }));
}
