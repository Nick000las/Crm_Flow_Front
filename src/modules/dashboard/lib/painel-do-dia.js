/**
 * @file Regras puras do Início: quais painéis a pessoa vê, em que coluna, que conversas pedem atenção
 * primeiro, os horários que ainda faltam hoje, as etapas do funil e a lista de quadros.
 */
import { temFeature } from '../../../lib/acesso.js';
import { ROLES } from '../../../lib/roles.js';
import { ESTADOS_DA_RESERVA } from '../../agenda/constants.js';
import { FILTROS_DA_LISTA } from '../../atendimento/inbox/constants.js';
import { CATEGORIAS_STATUS, CRM_FEATURES } from '../../crm/constants.js';
import { ehQuadroDeEntidade, rotaDoQuadro } from '../../kanban/lib/board-modo.js';

const MS_POR_MINUTO = 60_000;
const MS_POR_DIA = 86_400_000;

/** Na ordem da tela: à esquerda o que pede ação; à direita o que situa o dia. */
const PRINCIPAIS = Object.freeze(['conversas', 'vencidos', 'esfriando']);
const LATERAIS = Object.freeze(['agenda', 'funil', 'quadros']);

/**
 * O que a pessoa pode ver, pelas mesmas páginas do menu (módulo, papel e flag).
 *
 * @param {{ key: string, pages: { key: string }[] }[]} modulos `modulosVisiveis(user)`
 * @param {Parameters<typeof temFeature>[0]} user
 */
export function acessosDoInicio(modulos, user) {
  const tem = (modulo, pagina) =>
    modulos.some(({ key, pages }) => key === modulo && pages.some((page) => page.key === pagina));

  return {
    leads: tem('crm', 'leads'),
    conversas: tem('atendimento', 'inbox'),
    vencidos: tem('crm', 'forecast'),
    esfriando: tem('crm', 'leads') && temFeature(user, CRM_FEATURES.INATIVIDADE),
    agenda: tem('agenda', 'agenda'),
    funil: tem('crm', 'negocios'),
    quadros: tem('kanban', 'workspace'),
  };
}

/**
 * O fuso das datas do Início: o da empresa, que a agenda devolve; sem ele, o do aparelho da pessoa.
 *
 * @param {string | undefined} daEmpresa
 */
export const fusoDoInicio = (daEmpresa) =>
  daEmpresa ?? new Intl.DateTimeFormat('pt-BR').resolvedOptions().timeZone;

/** O operador vê o que é dele; a gestão, o da empresa. @param {{ id?: string, role?: string } | null} user */
export const responsavelDoRecorte = (user) =>
  user?.role === ROLES.OPERADOR ? (user.id ?? null) : null;

/**
 * As duas colunas. Quem só tem painéis de um dos lados ganha uma área só, sem coluna vazia.
 *
 * @param {Record<string, boolean>} visiveis
 * @returns {{ principal: string[], lateral: string[] }}
 */
export function distribuirPaineis(visiveis) {
  const principal = PRINCIPAIS.filter((chave) => visiveis[chave]);
  const lateral = LATERAIS.filter((chave) => visiveis[chave]);

  return principal.length > 0 && lateral.length > 0
    ? { principal, lateral }
    : { principal: [...principal, ...lateral], lateral: [] };
}

/**
 * As conversas que pedem atenção primeiro: as que esperam a equipe, depois as respostas do bot para
 * aprovar e, sem nenhuma delas, as sem responsável.
 *
 * @param {Record<string, number> | undefined} contagens
 * @returns {{ filtro: string, quantidade: number } | null} `null` = nada esperando
 */
export function conversasPrioritarias(contagens) {
  const filas = [
    [FILTROS_DA_LISTA.AGUARDANDO_HUMANO, contagens?.aguardandoHumano],
    [FILTROS_DA_LISTA.AGUARDANDO_APROVACAO, contagens?.aguardandoAprovacao],
    [FILTROS_DA_LISTA.SEM_DONO, contagens?.semDono],
  ];
  const fila = filas.find(([, quantidade]) => quantidade > 0);

  return fila ? { filtro: fila[0], quantidade: fila[1] } : null;
}

/** @param {{ transbordo?: { desde?: string } | null, atividadeEm?: string | null }} conversa */
export const esperaDesde = (conversa) => conversa.transbordo?.desde ?? conversa.atividadeEm ?? null;

/**
 * @param {string | null | undefined} iso
 * @param {number} agora em milissegundos
 * @returns {number | null} `null` sem data válida
 */
export function minutosDesde(iso, agora) {
  const instante = Date.parse(iso ?? '');

  return Number.isNaN(instante)
    ? null
    : Math.max(0, Math.floor((agora - instante) / MS_POR_MINUTO));
}

/**
 * Dias corridos entre a data prevista e hoje, os dois como `AAAA-MM-DD` da empresa.
 *
 * @param {string | null | undefined} data
 * @param {string} hoje
 * @returns {number | null} `null` sem data ou ainda no prazo
 */
export function diasDeAtraso(data, hoje) {
  const dias = Math.round((Date.parse(hoje) - Date.parse((data ?? '').slice(0, 10))) / MS_POR_DIA);

  return dias > 0 ? dias : null;
}

/**
 * Os horários de hoje que ainda não terminaram, do mais cedo para o mais tarde.
 *
 * @template {{ estado: string, inicio: string, fim: string }} Reserva
 * @param {Reserva[] | undefined} reservas
 * @param {number} agora em milissegundos
 * @returns {{ proximas: (Reserva & { emAndamento: boolean })[], total: number }} `total` inclui os que
 *   já terminaram
 */
export function agendaDoDia(reservas, agora) {
  const ativas = (reservas ?? []).filter(({ estado }) => estado !== ESTADOS_DA_RESERVA.CANCELADA);

  return {
    total: ativas.length,
    proximas: ativas
      .filter(({ fim }) => Date.parse(fim) > agora)
      .sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio))
      .map((reserva) => ({ ...reserva, emAndamento: Date.parse(reserva.inicio) <= agora })),
  };
}

/**
 * As etapas abertas do funil com os negócios ativos de cada uma (`usos`, contado pelo back).
 *
 * @param {{ status?: { key: string, label: string, category: string, ativo?: boolean, usos?: number }[] } | null | undefined} funil
 */
export function etapasDoFunil(funil) {
  const abertas = (funil?.status ?? []).filter(
    ({ category, ativo }) => category === CATEGORIAS_STATUS.ABERTO && ativo !== false,
  );
  const maior = Math.max(1, ...abertas.map(({ usos }) => usos ?? 0));

  return {
    total: abertas.reduce((soma, { usos }) => soma + (usos ?? 0), 0),
    etapas: abertas.map(({ key, label, usos = 0 }) => ({
      key,
      label,
      quantidade: usos,
      proporcao: usos / maior,
    })),
  };
}

/** O mesmo id que `recordRecentDestination` grava ao abrir um quadro. */
const idDoQuadro = (board) =>
  ehQuadroDeEntidade(board) ? `pipeline:${board.quadroRef}` : `board:${board.id}`;

/**
 * Os abertos por último primeiro, sem repetir. Com a lista carregada, some o quadro de tarefas que a
 * pessoa não acessa mais; o funil pode não estar nela e fica.
 *
 * @param {{ id: string, path: string, label: string, kind: string }[]} recentes
 * @param {object[] | undefined} boards `undefined` = a lista não carregou
 * @param {number} limite
 * @returns {{ id: string, to: string, nome: string, recente: boolean, funil: boolean, board: object | null }[]}
 */
export function quadrosDoInicio(recentes, boards, limite) {
  const porId = new Map((boards ?? []).map((board) => [idDoQuadro(board), board]));
  const abertos = recentes
    .filter(({ id, kind }) => !boards || porId.has(id) || kind === 'pipeline')
    .map(({ id, path, label, kind }) => ({
      id,
      to: path,
      nome: porId.get(id)?.nome ?? label,
      recente: true,
      funil: kind === 'pipeline',
      board: porId.get(id) ?? null,
    }));
  const vistos = new Set(abertos.map(({ id }) => id));
  const outros = [...porId]
    .filter(([id]) => !vistos.has(id))
    .map(([id, board]) => ({
      id,
      to: rotaDoQuadro(board),
      nome: board.nome,
      recente: false,
      funil: ehQuadroDeEntidade(board),
      board,
    }));

  return [...abertos, ...outros].slice(0, limite);
}
