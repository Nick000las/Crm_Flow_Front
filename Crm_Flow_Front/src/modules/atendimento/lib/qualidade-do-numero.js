/**
 * @file Regras puras e textos da qualidade do número do WhatsApp na tela de canais (S3-D04):
 * rótulo e cor da qualidade da Meta, a pausa dos envios automáticos e quando o DONO pode retomar.
 */

/** `qualidade` (o `quality_rating` da Meta). */
export const QUALIDADES = Object.freeze({
  VERDE: 'GREEN',
  AMARELO: 'YELLOW',
  VERMELHO: 'RED',
  DESCONHECIDA: 'UNKNOWN',
});

/** `pausa` (a pausa que vale, já com a retomada manual). */
export const PAUSAS = Object.freeze({ NENHUMA: 'nenhuma', PARCIAL: 'parcial', TOTAL: 'total' });

export const TEXTOS_QUALIDADE = Object.freeze({
  colunaQualidade: 'Qualidade na Meta',
  qualidades: Object.freeze({
    GREEN: 'Alta',
    YELLOW: 'Média',
    RED: 'Baixa',
    UNKNOWN: 'Sem dado',
  }),
  pausas: Object.freeze({
    parcial: 'Automações pausadas',
    total: 'Envios automáticos pausados',
  }),
  ajudaPausas: Object.freeze({
    parcial:
      'Automações, réguas e reativações não saem por este número. Lembretes de agendamento, envio manual e respostas seguem.',
    total:
      'Automações, réguas e lembretes fora da janela de 24 h não saem por este número. Envio manual e respostas seguem.',
  }),
  errosAltos: 'Muitas recusas da Meta nas últimas 24 h',
  retomadoAMao: 'Retomado por você',
  ajudaRetomadoAMao:
    'Você liberou os envios automáticos. Se a qualidade piorar, eles param de novo; ao voltar para alta, tudo segue normal.',
  semDado: 'A Meta ainda não informou a qualidade deste número.',
  verificar: 'Verificar qualidade agora',
  verificando: 'Verificando…',
  verificado: 'Qualidade verificada na Meta.',
  retomar: 'Retomar envios automáticos',
  retomado: 'Envios automáticos retomados.',
  confirmarRetomarTitulo: (nome) => `Retomar os envios automáticos de ${nome}?`,
  confirmarRetomarDescricao:
    'Com a qualidade baixa, mandar mais mensagens automáticas pode piorar a nota do número e levar a Meta a limitar ou bloquear o envio. Os envios voltam agora e só param de novo se a qualidade piorar.',
  confirmarRetomarAcao: 'Retomar envios',
  retomando: 'Retomando…',
  erro: 'Não foi possível ler a qualidade dos números.',
  limite: (texto) => `Limite na Meta: ${texto}`,
  semLimite: 'sem limite de conversas',
  conversasPorDia: (numero) => `${numero.toLocaleString('pt-BR')} conversas por dia`,
  ultimoEvento: (texto) => `Último aviso da Meta: ${texto}`,
  eventos: Object.freeze({
    ONBOARDING: 'número em ativação',
    FLAGGED: 'número sinalizado por qualidade baixa',
    UNFLAGGED: 'sinalização removida',
    UPGRADE: 'limite aumentado',
    DOWNGRADE: 'limite reduzido',
    THROUGHPUT_UPGRADE: 'velocidade de envio aumentada',
  }),
});

/**
 * Variante do `Badge` da qualidade.
 *
 * @param {string | null | undefined} qualidade
 */
export function varianteDaQualidade(qualidade) {
  if (qualidade === QUALIDADES.VERDE) {
    return 'success';
  }

  if (qualidade === QUALIDADES.AMARELO) {
    return 'warning';
  }

  return qualidade === QUALIDADES.VERMELHO ? 'destructive' : 'outline';
}

/** @param {string | null | undefined} qualidade */
export function rotuloDaQualidade(qualidade) {
  return TEXTOS_QUALIDADE.qualidades[qualidade] ?? TEXTOS_QUALIDADE.qualidades.UNKNOWN;
}

/**
 * O limite de conversas da Meta (`TIER_250`, `TIER_2K`, `TIER_UNLIMITED`) em texto. Código
 * desconhecido aparece como veio.
 *
 * @param {string | null | undefined} limite
 */
export function rotuloDoLimite(limite) {
  if (!limite) {
    return null;
  }

  if (limite === 'TIER_UNLIMITED') {
    return TEXTOS_QUALIDADE.semLimite;
  }

  const [, numero, mil] = /^TIER_(\d+)(K?)$/.exec(limite) ?? [];

  return numero ? TEXTOS_QUALIDADE.conversasPorDia(Number(numero) * (mil ? 1000 : 1)) : limite;
}

/** @param {string | null | undefined} evento o `event` do webhook da Meta */
export function rotuloDoEvento(evento) {
  return evento ? (TEXTOS_QUALIDADE.eventos[evento] ?? evento) : null;
}

/**
 * A pausa do canal tem efeito agora?
 *
 * @param {{ pausa?: string } | null | undefined} estado
 */
export function estaPausado(estado) {
  return Boolean(estado?.pausa) && estado.pausa !== PAUSAS.NENHUMA;
}

/**
 * O DONO liberou à mão e a liberação ainda vale (sinais ruins, mas sem pausa).
 *
 * @param {{ pausa?: string, nivel?: string, liberadoAte?: string | null } | null | undefined} estado
 */
export function retomadoAMao(estado) {
  return Boolean(estado?.liberadoAte) && !estaPausado(estado) && estado.nivel !== PAUSAS.NENHUMA;
}

/**
 * O estado de cada canal pelo id.
 *
 * @param {{ canalId: string }[] | undefined} lista
 * @returns {Map<string, any>}
 */
export function qualidadePorCanal(lista) {
  return new Map((lista ?? []).map((item) => [item.canalId, item]));
}
