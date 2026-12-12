/**
 * @file Regras puras da "Conferência da configuração" ao publicar o bot (S2-AJ10): lê o resultado
 * do back (`GET /conferencia`), separa bloqueios e avisos, diz se dá para continuar, para onde cada
 * item leva ("ir para" a tela do item) e o texto de cada estado. Sem React, sem rede.
 */
import { caminhoDaSecaoAtendimento } from './secoes-configuracoes.js';

/** Severidades que o back devolve (`bloqueia` impede publicar; `avisa` pede "li os avisos"). */
export const SEVERIDADES = Object.freeze({ BLOQUEIA: 'bloqueia', AVISA: 'avisa' });

/** A tela do item em conflito (`onde.tela` do back) e a subseção das Configurações que a abre. */
export const TELAS_DA_CONFERENCIA = Object.freeze({
  rotinas: Object.freeze({ secao: 'rotinas', rotulo: 'Rotinas' }),
  autonomia: Object.freeze({ secao: 'autonomia', rotulo: 'Autonomia' }),
  etapas: Object.freeze({ secao: 'etapas', rotulo: 'Etapas do funil' }),
  politicas: Object.freeze({ secao: 'politicas', rotulo: 'Políticas' }),
});

/** Estados do painel, em ordem de gravidade. */
export const ESTADOS_DA_CONFERENCIA = Object.freeze({
  OK: 'ok',
  AVISA: 'avisa',
  BLOQUEIA: 'bloqueia',
});

export const TEXTOS_CONFERENCIA = Object.freeze({
  titulo: 'Conferência da configuração',
  descricaoPublicar:
    'Antes de rodar os casos, o Flow confere se rotinas, autonomia, etapas do funil e políticas não se contradizem. A conferência é automática e não usa IA.',
  descricaoVerificar:
    'O Flow confere se rotinas, autonomia, etapas do funil e políticas não se contradizem. A conferência é automática e não usa IA.',
  carregando: 'Conferindo a configuração…',
  erroTitulo: 'Não foi possível conferir a configuração',
  tudoCerto: 'Tudo certo: nenhuma contradição na configuração.',
  tudoCertoDetalhe: 'Você pode seguir para rodar os casos.',
  bloqueia: (n) =>
    `${n} ${n === 1 ? 'problema impede' : 'problemas impedem'} de publicar. Corrija e confira de novo.`,
  avisa: (n) =>
    `${n} ${n === 1 ? 'aviso' : 'avisos'} na configuração. Você pode seguir se leu e concorda.`,
  bloqueiaECom: (b, a) =>
    `${b} ${b === 1 ? 'problema impede' : 'problemas impedem'} de publicar e há ${a} ${a === 1 ? 'aviso' : 'avisos'}.`,
  listaTitulo: 'Itens da conferência',
  severidade: Object.freeze({ bloqueia: 'Bloqueia', avisa: 'Aviso' }),
  oQue: 'O que está em conflito',
  porQue: 'Por que importa',
  comoCorrigir: 'Como corrigir',
  irPara: (tela) => `Ir para ${tela}`,
  irParaLabel: (tela, item) => `Ir para ${tela}${item ? `: ${item}` : ''}`,
  liOsAvisos: 'Li os avisos e quero continuar assim mesmo',
  continuar: 'Continuar para os casos',
  conferirDeNovo: 'Conferir de novo',
  conferindoDeNovo: 'Conferindo…',
  fechar: 'Fechar',
  voltar: 'Voltar',
  verificarAgora: 'Verificar agora',
  verificarAjuda: 'Confere a configuração sem publicar nem gastar IA.',
});

/**
 * Normaliza a resposta (campos ausentes viram vazio) e calcula o estado.
 *
 * @param {unknown} dados  o `data` de `GET /conferencia`
 * @returns {{ inconsistencias: object[], bloqueios: number, avisos: number, estado: string }}
 */
export function resumoDaConferencia(dados) {
  const lista = Array.isArray(/** @type {any} */ (dados)?.inconsistencias)
    ? /** @type {any} */ (dados).inconsistencias
    : [];
  const bloqueios = lista.filter((item) => item.severidade === SEVERIDADES.BLOQUEIA).length;
  const avisos = lista.length - bloqueios;
  let estado = ESTADOS_DA_CONFERENCIA.OK;

  if (bloqueios > 0) {
    estado = ESTADOS_DA_CONFERENCIA.BLOQUEIA;
  } else if (avisos > 0) {
    estado = ESTADOS_DA_CONFERENCIA.AVISA;
  }

  return { inconsistencias: lista, bloqueios, avisos, estado };
}

/**
 * A frase que abre o painel, conforme o estado.
 *
 * @param {{ bloqueios: number, avisos: number, estado: string }} resumo
 */
export function fraseDoEstado({ bloqueios, avisos, estado }) {
  if (estado === ESTADOS_DA_CONFERENCIA.OK) {
    return TEXTOS_CONFERENCIA.tudoCerto;
  }

  if (estado === ESTADOS_DA_CONFERENCIA.BLOQUEIA) {
    return avisos > 0
      ? TEXTOS_CONFERENCIA.bloqueiaECom(bloqueios, avisos)
      : TEXTOS_CONFERENCIA.bloqueia(bloqueios);
  }

  return TEXTOS_CONFERENCIA.avisa(avisos);
}

/**
 * Dá para seguir para os casos? Bloqueio nunca; aviso só com "li os avisos".
 *
 * @param {{ estado: string }} resumo
 * @param {boolean} liOsAvisos
 */
export function podeContinuar({ estado }, liOsAvisos) {
  if (estado === ESTADOS_DA_CONFERENCIA.BLOQUEIA) {
    return false;
  }

  return estado === ESTADOS_DA_CONFERENCIA.OK || liOsAvisos === true;
}

/**
 * O "ir para" de um item: a subseção das Configurações e o rótulo da tela. Tela desconhecida (uma
 * regra nova de outro trabalho) cai nas Rotinas, sem quebrar.
 *
 * @param {{ onde?: { tela?: string, itemNome?: string | null } }} inconsistencia
 */
export function destinoDoItem(inconsistencia) {
  const tela =
    TELAS_DA_CONFERENCIA[inconsistencia?.onde?.tela ?? ''] ?? TELAS_DA_CONFERENCIA.rotinas;

  return {
    caminho: caminhoDaSecaoAtendimento(tela.secao),
    rotulo: tela.rotulo,
    item: inconsistencia?.onde?.itemNome ?? null,
  };
}

/**
 * O corpo de `POST /publicacoes` leva `confirmarAvisos` só quando havia aviso e a pessoa leu.
 *
 * @param {{ estado: string } | null | undefined} resumo
 * @param {boolean} liOsAvisos
 */
export function confirmouAvisos(resumo, liOsAvisos) {
  return resumo?.estado === ESTADOS_DA_CONFERENCIA.AVISA && liOsAvisos === true;
}
