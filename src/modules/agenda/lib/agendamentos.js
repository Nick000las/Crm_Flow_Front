/**
 * @file Lógica pura da agenda na ficha e no painel da conversa (S2-B08): quem vê e quem agenda,
 * data e hora no fuso do tenant, estado da reserva, horários agrupados por dia, a janela de busca,
 * a mensagem do conflito e as etapas para "mover a oportunidade ao agendar".
 */
import { podeVer, temFeature } from '../../../lib/acesso.js';
import {
  AGENDA_FEATURES,
  DIAS_POR_JANELA,
  ESTADOS_DA_RESERVA,
  JANELAS_MAXIMAS,
  MODULO_AGENDA,
  PAPEIS_QUE_AGENDAM,
} from '../constants.js';
import { TEXTOS_AGENDAMENTOS as T } from './agendamentos-textos.js';

const UM_DIA_MS = 86_400_000;
const FUSO_PADRAO = 'America/Sao_Paulo';

/**
 * A agenda está contratada (módulo) e liberada (flag) para a empresa? Sem ela, a seção some. É
 * UX: o back responde 403 do mesmo jeito. Sem `modulosAtivos` na sessão, conta como NÃO
 * contratada (diferente do menu): a seção nova não aparece por engano.
 *
 * @param {{ modulosAtivos?: string[], featuresAtivas?: string[] } | null | undefined} user
 */
export function agendaDisponivel(user) {
  return (
    Array.isArray(user?.modulosAtivos) &&
    user.modulosAtivos.includes(MODULO_AGENDA) &&
    temFeature(user, AGENDA_FEATURES.BASE)
  );
}

/**
 * @param {{ role?: string, modulosAtivos?: string[], featuresAtivas?: string[] } | null | undefined} user
 */
export function podeAgendar(user) {
  return agendaDisponivel(user) && podeVer({ roles: PAPEIS_QUE_AGENDAM }, user);
}

/**
 * Instante seguro para o `Intl`: fuso inválido volta ao padrão em vez de lançar.
 *
 * @param {string | undefined} fuso
 */
function fusoValido(fuso) {
  try {
    new Intl.DateTimeFormat('pt-BR', { timeZone: fuso });

    return fuso ?? FUSO_PADRAO;
  } catch {
    return FUSO_PADRAO;
  }
}

/** Sem pontos de abreviação, para ficar igual em qualquer navegador ("ter, 10/03"). */
const semPonto = (texto) => texto.replace(/\./g, '');

/**
 * "ter, 10/03/2030 às 14:30" no fuso do tenant (o ano só quando não é o corrente).
 *
 * @param {string} instante  ISO 8601
 * @param {string} [fuso]
 * @param {Date} [agora]
 */
export function formatarDataHora(instante, fuso, agora = new Date()) {
  const timeZone = fusoValido(fuso);
  const data = new Date(instante);
  const ano = (valor) =>
    new Intl.DateTimeFormat('pt-BR', { timeZone, year: 'numeric' }).format(valor);
  const dia = semPonto(
    new Intl.DateTimeFormat('pt-BR', {
      timeZone,
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
      ...(ano(data) === ano(agora) ? {} : { year: 'numeric' }),
    }).format(data),
  );

  return `${dia} às ${formatarHora(instante, timeZone)}`;
}

/**
 * "14:30" no fuso do tenant.
 *
 * @param {string} instante
 * @param {string} [fuso]
 */
export function formatarHora(instante, fuso) {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: fusoValido(fuso),
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(instante));
}

/**
 * "ter, 10/03" a partir de `AAAA-MM-DD` (a data local que o back já devolve).
 *
 * @param {string} data
 */
export function rotuloDoDia(data) {
  return semPonto(
    new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'UTC',
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
    }).format(new Date(`${data}T12:00:00Z`)),
  );
}

/**
 * Reserva que ainda dá para remarcar ou cancelar: confirmada ou pendente, que ainda não acabou.
 *
 * @param {Pick<import('../api/reservas.api.js').Reserva, 'estado' | 'fim'>} reserva
 * @param {Date} [agora]
 */
export function podeMudarReserva(reserva, agora = new Date()) {
  return reserva.estado !== ESTADOS_DA_RESERVA.CANCELADA && new Date(reserva.fim) > agora;
}

/**
 * O selo da reserva: o estado e, quando cancelada, quem cancelou ou se expirou.
 *
 * @param {Pick<import('../api/reservas.api.js').Reserva, 'estado' | 'fim' | 'motivoCancelamento'>} reserva
 * @param {Date} [agora]
 * @returns {{ rotulo: string, variante: 'success' | 'warning' | 'outline' | 'destructive' }}
 */
export function estadoDaReserva(reserva, agora = new Date()) {
  if (reserva.estado === ESTADOS_DA_RESERVA.CANCELADA) {
    return {
      rotulo: T.motivos[reserva.motivoCancelamento] ?? T.estados.cancelada,
      variante: 'destructive',
    };
  }

  if (new Date(reserva.fim) <= agora) {
    return { rotulo: T.estados.passado, variante: 'outline' };
  }

  return reserva.estado === ESTADOS_DA_RESERVA.PENDENTE
    ? { rotulo: T.estados.pendente_confirmacao, variante: 'warning' }
    : { rotulo: T.estados.confirmada, variante: 'success' };
}

/**
 * Quem criou, em uma palavra, para a linha do agendamento.
 *
 * @param {'bot' | 'equipe' | 'automacao' | 'link'} origem
 */
export const textoDaOrigem = (origem) =>
  ({ bot: T.pelaConversa, equipe: T.pelaEquipe, automacao: T.porAutomacao, link: T.peloLink })[
    origem
  ] ?? '';

/**
 * Horários livres agrupados pelo dia local do tenant, na ordem em que vieram.
 *
 * @param {import('../api/reservas.api.js').HorarioLivre[]} horarios
 * @returns {{ data: string, rotulo: string, horarios: import('../api/reservas.api.js').HorarioLivre[] }[]}
 */
export function agruparHorariosPorDia(horarios) {
  const dias = new Map();

  for (const horario of horarios) {
    dias.set(horario.data, [...(dias.get(horario.data) ?? []), horario]);
  }

  return [...dias].map(([data, doDia]) => ({ data, rotulo: rotuloDoDia(data), horarios: doDia }));
}

/**
 * A janela de busca de horários: a "semana" `indice` (0 = os próximos 7 dias), em instantes ISO
 * com fuso. Nunca começa no passado.
 *
 * @param {number} indice
 * @param {Date} [agora]
 * @returns {{ de: string, ate: string }}
 */
export function janelaDeBusca(indice, agora = new Date()) {
  const base = Math.floor(agora.getTime() / 60_000) * 60_000;
  const de = base + indice * DIAS_POR_JANELA * UM_DIA_MS;

  return {
    de: new Date(de).toISOString(),
    ate: new Date(de + DIAS_POR_JANELA * UM_DIA_MS).toISOString(),
  };
}

/** @param {number} indice */
export const temSemanaSeguinte = (indice) => indice + 1 < JANELAS_MAXIMAS;

/**
 * Os recursos que atendem o serviço (ativos, na ordem do back).
 *
 * @param {import('../api/reservas.api.js').RecursoDaAgenda[]} recursos
 * @param {import('../api/reservas.api.js').ServicoDaAgenda | null | undefined} servico
 */
export function recursosDoServico(recursos, servico) {
  if (!servico) {
    return [];
  }

  const atendem = new Set(servico.recursoIds);

  return recursos.filter((recurso) => recurso.ativo && atendem.has(recurso.id));
}

/**
 * O que vale na tela: o que a pessoa escolheu ou, havendo uma opção só, ela.
 *
 * @param {{ id: string }[]} opcoes
 * @param {string} escolhido id, que pode não estar mais entre as opções
 * @returns {string} vazio = falta escolher
 */
export function escolhaOuUnica(opcoes, escolhido) {
  if (opcoes.some(({ id }) => id === escolhido)) {
    return escolhido;
  }

  return opcoes.length === 1 ? opcoes[0].id : '';
}

/**
 * Uma chave nova por abertura do diálogo: duplo clique ou reenvio devolve a mesma reserva.
 *
 * @returns {string}
 */
export function novaChaveDeAgendamento() {
  return (
    globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`
  );
}

/**
 * A frase do 409 ao agendar ou remarcar: `ocupado` e os demais motivos do back viram texto.
 *
 * @param {{ status?: number | null, details?: unknown } | null | undefined} erro
 * @returns {string | null}  `null` se não é um conflito de horário (a tela mostra a mensagem do back)
 */
export function textoDoConflito(erro) {
  if (erro?.status !== 409) {
    return null;
  }

  const motivo = /** @type {{ motivo?: string } | undefined} */ (erro.details)?.motivo;

  if (motivo === 'ocupado') {
    return T.dialogo.ocupado;
  }

  return motivo ? T.dialogo.indisponivel : null;
}

/**
 * Oportunidades abertas da pessoa que dá para mover ao agendar, com as etapas ABERTAS do funil de
 * cada uma (Ganho e Perdido pedem motivo e campos: seguem pelo "Mudar etapa" do CRM).
 *
 * @param {import('@/modules/crm/api/oportunidades.api').Oportunidade[]} oportunidades
 * @param {import('@/modules/crm/api/pipelines.api').Pipeline[]} pipelines
 * @returns {{ oportunidade: import('@/modules/crm/api/oportunidades.api').Oportunidade,
 *   rotulo: string, etapas: { valor: string, rotulo: string }[] }[]}
 */
export function oportunidadesParaMover(oportunidades, pipelines) {
  return oportunidades
    .filter((item) => item.categoria === 'aberto' && !item.arquivadaEm && item.status)
    .map((oportunidade) => {
      const funil = pipelines.find((pipeline) => pipeline.id === oportunidade.pipelineId);
      const etapas = (funil?.status ?? [])
        .filter(
          (etapa) =>
            etapa.ativo && etapa.category === 'aberto' && etapa.key !== oportunidade.status,
        )
        .map((etapa) => ({ valor: etapa.key, rotulo: etapa.label }));

      return {
        oportunidade,
        rotulo: [funil?.nome, oportunidade.titulo].filter(Boolean).join(' · ') || 'Oportunidade',
        etapas,
      };
    })
    .filter((item) => item.etapas.length > 0);
}
