/**
 * @file Regras puras da visão única do bot (S2-A14, CFG-07): o resumo das rotinas e das ações, os
 * atalhos para as telas que já existem (sem duplicá-las) e os endereços que abrem o assistente
 * direto. Tudo em até 2 cliques a partir de Atendimento → Configurações.
 */
import { ROTAS_ATENDIMENTO } from '../constants.js';
import { rotuloDoNivel } from './autonomia.js';

const SECAO = (chave) => `${ROTAS_ATENDIMENTO.CONFIGURACOES}/${chave}`;

/** Endereços da visão para as telas que já existem. */
export const ATALHOS_DA_VISAO = Object.freeze({
  rotinas: SECAO('rotinas'),
  autonomia: SECAO('autonomia'),
  conhecimento: SECAO('base'),
  etiquetas: ROTAS_ATENDIMENTO.ETIQUETAS,
  /** Abre o assistente com a rotina já aberta para edição. */
  editarRotina: (id) => `${SECAO('rotinas')}?editar=${encodeURIComponent(id)}`,
  novaRotina: `${SECAO('rotinas')}?nova=1`,
  exemplos: `${SECAO('rotinas')}?exemplos=1`,
});

/**
 * Resumo das rotinas: quantas há, quantas ativas e as primeiras para mostrar (ativas antes, depois
 * por título).
 *
 * @param {{ id: string, titulo: string, ativa: boolean }[]} [rotinas]
 * @param {number} [mostrar]
 */
export function resumoDasRotinas(rotinas = [], mostrar = 5) {
  const ordenadas = [...rotinas].sort(
    (a, b) => Number(b.ativa) - Number(a.ativa) || a.titulo.localeCompare(b.titulo, 'pt-BR'),
  );

  return {
    total: rotinas.length,
    ativas: rotinas.filter((item) => item.ativa).length,
    visiveis: ordenadas.slice(0, mostrar),
    escondidas: Math.max(ordenadas.length - mostrar, 0),
  };
}

/**
 * As ações com o nível em palavras e quantas estão em cada nível.
 *
 * @param {{ nome: string, titulo?: string, autonomia: string }[]} [acoes]
 */
export function resumoDasAcoes(acoes = []) {
  const porNivel = { autonomo: 0, sombra: 0, bloqueado: 0, desligado: 0 };

  for (const item of acoes) {
    if (item.autonomia in porNivel) {
      porNivel[item.autonomia] += 1;
    }
  }

  return {
    total: acoes.length,
    porNivel,
    linhas: acoes.map((item) => ({
      nome: item.nome,
      titulo: item.titulo ?? item.nome,
      autonomia: item.autonomia,
      rotulo: rotuloDoNivel(item.autonomia),
    })),
  };
}
