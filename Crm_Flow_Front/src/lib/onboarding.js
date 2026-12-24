/**
 * @file Guia de configuração (M3): mapa único chave → rótulo, tela e alvo do tour, e leitura do
 * resumo em `user.onboarding`, do 409 de dispensa e da conclusão. Puro; tenant e painel MASTER.
 */

export const CODIGO_OBRIGATORIOS_PENDENTES = 'ONBOARDING_OBRIGATORIOS_PENDENTES';

/** Equipe da empresa (U1), dentro de Minha conta. */
export const ROTA_DA_EQUIPE = '/configuracoes/equipe';

export const ROTA_DO_GUIA = '/guia';
/** Roteiro do assistente (M8.4). */
export const ROTA_DO_ROTEIRO = '/roteiro';

/**
 * Chaves estáveis do back (`core/onboarding/constants.js`), na mesma ordem.
 * `pagina` é `[chave do módulo, chave da página]` em `modules-registry`: sem ela visível, não há
 * botão "Ir"; `null` é tela que não depende de módulo. `alvo` é o `data-tour` destacado ao chegar na tela.
 *
 * @typedef {Object} ItemDoGuia
 * @property {string} rotulo
 * @property {string} descricao
 * @property {string | null} rota
 * @property {string | null} alvo
 * @property {readonly [string, string] | null} pagina
 */

/** @type {Readonly<Record<string, ItemDoGuia>>} */
export const ITENS_DO_GUIA = Object.freeze({
  whatsapp_conectado: {
    rotulo: 'Conectar o WhatsApp',
    descricao: 'Cadastre um canal do WhatsApp e deixe-o ativo.',
    rota: '/atendimento/canais',
    alvo: 'atendimento-canais-new',
    pagina: ['atendimento', 'canais'],
  },
  lead_respondido: {
    rotulo: 'Responder um lead',
    descricao:
      'Envie uma resposta de verdade, sua ou do bot. Textos automáticos (boas-vindas, fora do horário) e templates não contam.',
    rota: '/atendimento/inbox',
    alvo: 'atendimento-inbox-lista',
    pagina: ['atendimento', 'inbox'],
  },
  funil_configurado: {
    rotulo: 'Configurar o funil',
    descricao:
      'Crie ou edite um pipeline, ou crie, edite, reordene ou exclua uma etapa. O pipeline padrão sem mudanças não conta.',
    rota: '/crm/configuracoes/pipelines',
    alvo: 'crm-settings-content',
    pagina: ['crm', 'configuracoes'],
  },
  bot_configurado: {
    rotulo: 'Configurar o bot',
    descricao: 'Ligue o bot e salve a persona (nome e tom do assistente).',
    rota: '/atendimento/configuracoes/bot',
    alvo: 'atendimento-config-conteudo',
    pagina: ['atendimento', 'configuracoes-atendimento'],
  },
  horario_configurado: {
    rotulo: 'Definir o horário de atendimento',
    descricao: 'Cadastre pelo menos um intervalo de horário.',
    rota: '/atendimento/configuracoes/horario',
    alvo: 'atendimento-config-conteudo',
    pagina: ['atendimento', 'configuracoes-atendimento'],
  },
  campos_crm: {
    rotulo: 'Criar um campo no CRM',
    descricao: 'Crie um campo personalizado ativo. Os campos do sistema não contam.',
    rota: '/crm/configuracoes/campos',
    alvo: 'crm-settings-content',
    pagina: ['crm', 'configuracoes'],
  },
  usuario_convidado: {
    rotulo: 'Incluir outra pessoa na equipe',
    descricao: 'Convide alguém pelo e-mail. O convite enviado já conta.',
    rota: ROTA_DA_EQUIPE,
    alvo: 'equipe-convidar',
    // Fica em Minha conta, fora dos módulos: todo DONO tem.
    pagina: null,
  },
  formulario_publicado: {
    rotulo: 'Publicar um formulário',
    descricao: 'Tenha um formulário ativo com uma versão publicada.',
    rota: '/crm/formularios',
    alvo: 'crm-formularios-novo',
    pagina: ['crm', 'formularios'],
  },
});

/** Chave desconhecida aparece crua, sem tela. @param {string} chave @returns {ItemDoGuia} */
export function itemDoGuia(chave) {
  return (
    ITENS_DO_GUIA[chave] ?? {
      rotulo: String(chave ?? 'Item'),
      descricao: '',
      rota: null,
      alvo: null,
      pagina: null,
    }
  );
}

/**
 * Resumo do `/me`. `null` para quem não é DONO, se o cálculo falhou ou em back antigo.
 *
 * @param {{ onboarding?: unknown } | null | undefined} user
 * @returns {{ score: number, oculto: boolean, obrigatoriosFeitos: boolean } | null}
 */
export function resumoDoGuia(user) {
  const resumo = user?.onboarding;

  if (!resumo || typeof resumo !== 'object') {
    return null;
  }

  return {
    score: Number.isFinite(resumo.score) ? resumo.score : 0,
    oculto: resumo.oculto === true,
    obrigatoriosFeitos: resumo.obrigatoriosFeitos === true,
  };
}

/** Só o DONO vê, e só enquanto o guia não foi dispensado. */
export function mostrarGuia(user) {
  const resumo = resumoDoGuia(user);

  // Na sessão de suporte (M4) o guia some: o suporte nem pode dispensá-lo.
  return user?.role === 'DONO' && !user?.impersonacao && resumo !== null && !resumo.oculto;
}

/**
 * O roteiro do assistente abre sozinho uma vez por empresa (M8.4), nunca na sessão de suporte.
 *
 * @param {{ role?: string, impersonacao?: unknown, onboarding?: { oferecerRoteiro?: boolean } | null } | null | undefined} user
 */
export function deveOferecerRoteiro(user) {
  return user?.role === 'DONO' && !user.impersonacao && user.onboarding?.oferecerRoteiro === true;
}

/** @param {{ code?: string } | null | undefined} erro */
export function ehObrigatoriosPendentes(erro) {
  return erro?.code === CODIGO_OBRIGATORIOS_PENDENTES;
}

/** Chaves do 409 de dispensa. @param {{ details?: { pendentes?: unknown } } | null | undefined} erro */
export function pendentesDoErro(erro) {
  const pendentes = erro?.details?.pendentes;

  return Array.isArray(pendentes) ? pendentes.filter((chave) => typeof chave === 'string') : [];
}

const DATA = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'America/Sao_Paulo',
});

const MOTIVOS_DA_CONCLUSAO = Object.freeze({
  dispensa: 'guia dispensado',
  score_100: 'score 100',
});

/**
 * "Concluído em 10/01/2027 com 72% (guia dispensado)". Sem conclusão, `null`.
 *
 * @param {{ concluidoEm?: string, score?: number, motivo?: string } | null | undefined} conclusao
 */
export function descreverConclusao(conclusao) {
  if (!conclusao) {
    return null;
  }

  const data = conclusao.concluidoEm ? new Date(conclusao.concluidoEm) : null;
  const quando = data && !Number.isNaN(data.getTime()) ? ` em ${DATA.format(data)}` : '';
  const score = Number.isFinite(conclusao.score) ? ` com ${conclusao.score}%` : '';
  const motivo = MOTIVOS_DA_CONCLUSAO[conclusao.motivo];

  return `Concluído${quando}${score}${motivo ? ` (${motivo})` : ''}`;
}
