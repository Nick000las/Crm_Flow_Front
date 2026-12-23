/**
 * @file Regras puras da "Conferência da configuração" do bot (S2-AJ10): lê o resultado
 * do back (`GET /conferencia`), separa bloqueios e avisos, diz para onde cada
 * item leva ("ir para" a tela do item) e o texto de cada estado. Sem React, sem rede.
 */
import { caminhoDaSecaoAtendimento } from './secoes-configuracoes.js';

/** Severidades que o back devolve (`bloqueia` impede de ligar; `avisa` pede "li os avisos"). */
export const SEVERIDADES = Object.freeze({ BLOQUEIA: 'bloqueia', AVISA: 'avisa' });

/** A tela do item em conflito (`onde.tela` do back) e a subseção das Configurações que a abre. */
export const TELAS_DA_CONFERENCIA = Object.freeze({
  rotinas: Object.freeze({ secao: 'rotinas', rotulo: 'Rotinas' }),
  autonomia: Object.freeze({ secao: 'autonomia', rotulo: 'O que o bot pode fazer' }),
  etapas: Object.freeze({ secao: 'etapas', rotulo: 'Etapas do funil' }),
  politicas: Object.freeze({ secao: 'instrucoes', rotulo: 'Sobre a empresa' }),
});

/** Estados do painel, em ordem de gravidade. */
export const ESTADOS_DA_CONFERENCIA = Object.freeze({
  OK: 'ok',
  AVISA: 'avisa',
  BLOQUEIA: 'bloqueia',
});

export const TEXTOS_CONFERENCIA = Object.freeze({
  titulo: 'Conferência da configuração',
  descricao:
    'Confere se rotinas, o que o bot pode fazer, etapas do funil e cidades não se contradizem. Não gasta IA.',
  carregando: 'Conferindo a configuração…',
  erroTitulo: 'Não foi possível conferir a configuração',
  tudoCerto: 'Tudo certo: nenhuma contradição na configuração.',
  bloqueia: (n) =>
    `${n} ${n === 1 ? 'problema impede' : 'problemas impedem'} de ligar o bot. Corrija e confira de novo.`,
  avisa: (n) => `${n} ${n === 1 ? 'aviso' : 'avisos'} na configuração.`,
  bloqueiaECom: (b, a) =>
    `${b} ${b === 1 ? 'problema impede' : 'problemas impedem'} de ligar o bot e há ${a} ${a === 1 ? 'aviso' : 'avisos'}.`,
  listaTitulo: 'Itens da conferência',
  severidade: Object.freeze({ bloqueia: 'Bloqueia', avisa: 'Aviso' }),
  oQue: 'O que está em conflito',
  porQue: 'Por que importa',
  comoCorrigir: 'Como corrigir',
  irPara: (tela) => `Ir para ${tela}`,
  irParaLabel: (tela, item) => `Ir para ${tela}${item ? `: ${item}` : ''}`,
  liberar: (rotina, quantas) => `${rotina}: libere ${quantas} ${quantas === 1 ? 'ação' : 'ações'}`,
  liberarAjuda:
    'A rotina usa o que está em "Nunca faz" e trava nesse passo. Libere em "O que o bot pode fazer" ("Pede minha aprovação" é o mais seguro) ou tire da rotina.',
  abrirAutonomia: 'Abrir O que o bot pode fazer',
  abrirRotina: 'Abrir a rotina',
  abrirRotinaLabel: (rotina) => `Abrir a rotina: ${rotina}`,
  conferirDeNovo: 'Conferir de novo',
  conferindoDeNovo: 'Conferindo…',
  fechar: 'Fechar',
  verificarAgora: 'Verificar configuração',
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

/** Regras que se resolvem liberando ações: viram um bloco só por rotina. */
const REGRAS_DE_LIBERAR = Object.freeze([
  'rotina_usa_ferramenta_desligada',
  'orcamento_desligado_com_rotina',
]);

/**
 * Junta os itens "libere a ação X" da mesma rotina. Os outros seguem como vieram, na mesma ordem.
 *
 * @param {object[]} inconsistencias
 * @returns {Array<{ tipo: 'item', item: object } | { tipo: 'liberar', rotinaId: string, rotina: string, acoes: string[] }>}
 */
export function agruparPorRotina(inconsistencias) {
  const grupos = new Map();
  const lista = [];

  for (const item of inconsistencias) {
    const rotinaId = item.onde?.itemId;

    if (!REGRAS_DE_LIBERAR.includes(item.regra) || !rotinaId || !item.acoes?.length) {
      lista.push({ tipo: 'item', item });
      continue;
    }

    let grupo = grupos.get(rotinaId);

    if (!grupo) {
      grupo = { tipo: 'liberar', rotinaId, rotina: item.onde.itemNome, acoes: [] };
      grupos.set(rotinaId, grupo);
      lista.push(grupo);
    }

    grupo.acoes = [...new Set([...grupo.acoes, ...item.acoes])];
  }

  return lista;
}
