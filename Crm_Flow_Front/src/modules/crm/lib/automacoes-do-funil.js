/**
 * @file Regras puras da tela de gatilhos de etapa (S2-F01): rótulos na linguagem do dono, o
 * gatilho novo e o de exemplo, a validação na hora (erro que ensina), o corpo do PUT, o resumo de
 * um gatilho e o texto de cada execução do histórico.
 */

export const MODULO_AUTOMACOES = 'automacoes';

export const TIPOS_DE_ACAO = Object.freeze({
  CRIAR_TAREFA: 'criar_tarefa',
  ENVIAR_TEMPLATE: 'enviar_template',
});

/** Quando o gatilho dispara (C15 v2): entrar na etapa, X depois do ganho, lead sem resposta. */
export const QUANDO = Object.freeze({
  ENTROU_NA_ETAPA: 'entrou_na_etapa',
  GANHO: 'ganho',
  SEM_RESPOSTA: 'sem_resposta',
});

export const OPCOES_DE_QUANDO = Object.freeze([
  { valor: QUANDO.ENTROU_NA_ETAPA, rotulo: 'Quando o negócio entrar na etapa' },
  { valor: QUANDO.GANHO, rotulo: 'Depois que o negócio for ganho (pós-venda)' },
  { valor: QUANDO.SEM_RESPOSTA, rotulo: 'Quando o lead parar de responder (follow-up)' },
]);

/** Texto do botão que cria cada tipo de gatilho. */
export const ROTULO_DO_NOVO_GATILHO = Object.freeze({
  [QUANDO.ENTROU_NA_ETAPA]: 'Novo gatilho por etapa',
  [QUANDO.GANHO]: 'Novo pós-venda',
  [QUANDO.SEM_RESPOSTA]: 'Novo follow-up',
});

export const UNIDADES_DE_ESPERA = Object.freeze([
  { valor: 'horas', rotulo: 'horas' },
  { valor: 'dias', rotulo: 'dias' },
]);

export const AUTONOMIAS = Object.freeze({
  AUTONOMO: 'autonomo',
  APROVACAO: 'aprovacao',
  DESLIGADO: 'desligado',
});

/** "Faz sozinho", "Pede minha aprovação", "Nunca faz" (seção 9 do plano). */
export const OPCOES_DE_AUTONOMIA = Object.freeze([
  { valor: AUTONOMIAS.AUTONOMO, rotulo: 'Faz sozinho' },
  { valor: AUTONOMIAS.APROVACAO, rotulo: 'Pede minha aprovação' },
  { valor: AUTONOMIAS.DESLIGADO, rotulo: 'Nunca faz' },
]);

export const OPCOES_DE_ACAO = Object.freeze([
  { valor: TIPOS_DE_ACAO.CRIAR_TAREFA, rotulo: 'Criar tarefa' },
  { valor: TIPOS_DE_ACAO.ENVIAR_TEMPLATE, rotulo: 'Enviar template do WhatsApp' },
]);

export const LIMITES_DO_GATILHO = Object.freeze({
  ACOES: 5,
  POR_ETAPA: 5,
  TITULO: 200,
  PRAZO_MAXIMO_DIAS: 60,
  /** Pós-venda: de 0 a 60 dias depois do ganho. */
  ESPERA_DO_GANHO_MAXIMA_HORAS: 60 * 24,
  /** Follow-up: de 1 hora a 30 dias de silêncio. */
  SILENCIO_MINIMO_HORAS: 1,
  SILENCIO_MAXIMO_HORAS: 30 * 24,
  FOLLOW_UPS_PADRAO: 2,
  FOLLOW_UPS_TETO: 5,
});

export const ESTADOS_DA_EXECUCAO = Object.freeze({
  PROCESSANDO: 'processando',
  AGENDADA: 'agendada',
  EXECUTADA: 'executada',
  PULADA: 'pulada',
  FALHOU: 'falhou',
  AGUARDANDO_APROVACAO: 'aguardando_aprovacao',
  DESCARTADA: 'descartada',
});

const ROTULOS_DO_ESTADO = Object.freeze({
  processando: 'Em andamento',
  agendada: 'Agendada',
  executada: 'Feita',
  pulada: 'Não feita',
  falhou: 'Falhou',
  aguardando_aprovacao: 'Aguardando sua aprovação',
  descartada: 'Descartada',
});

/** Variante do `Badge` por estado. */
export const VARIANTE_DO_ESTADO = Object.freeze({
  processando: 'secondary',
  agendada: 'secondary',
  executada: 'success',
  pulada: 'outline',
  falhou: 'destructive',
  aguardando_aprovacao: 'warning',
  descartada: 'outline',
});

const ROTULOS_DO_MOTIVO = Object.freeze({
  laco: 'o mesmo gatilho já rodou neste negócio há pouco',
  cascata: 'ações demais neste negócio na última hora',
  limite_diario: 'a pessoa já recebeu o limite de mensagens automáticas do dia',
  opt_out: 'a pessoa pediu para não receber mensagens',
  anonimizada: 'a pessoa foi anonimizada',
  arquivada: 'a pessoa está arquivada',
  sem_pessoa: 'o negócio não tem pessoa',
  sem_responsavel: 'quem configurou não é mais proprietário ativo; salve os gatilhos de novo',
  modulo_desligado: 'o módulo necessário não está ligado',
  sem_permissao: 'sem permissão para esta ação',
  sem_conversa: 'a pessoa não tem conversa no WhatsApp deste template',
  template_nao_aprovado: 'o template não está mais aprovado pela Meta',
  variavel_sem_valor: 'falta um dado da pessoa para preencher o template',
  envio_falhou: 'o WhatsApp não aceitou o envio',
  aprovacao_vencida: 'o prazo para aprovar acabou',
  descartada_pelo_dono: 'você descartou',
  reaberta: 'o negócio foi reaberto antes da hora',
  gatilho_desligado: 'o gatilho foi desligado ou removido',
  cliente_respondeu: 'o cliente respondeu',
  conversa_andou: 'alguém da equipe já falou com o cliente',
  saiu_da_etapa: 'o negócio saiu da etapa',
  erro: 'erro inesperado; tente de novo mais tarde',
});

/** @param {string} estado */
export function rotuloDoEstado(estado) {
  return ROTULOS_DO_ESTADO[estado] ?? estado;
}

/** @param {string | null | undefined} motivo */
export function rotuloDoMotivo(motivo) {
  if (!motivo) {
    return null;
  }

  return ROTULOS_DO_MOTIVO[motivo] ?? motivo.replaceAll('_', ' ');
}

/** @param {string} tipo @returns {import('../api/automacoes.api').AcaoDoGatilho} */
export function acaoNova(tipo) {
  return tipo === TIPOS_DE_ACAO.ENVIAR_TEMPLATE
    ? { tipo, autonomia: AUTONOMIAS.APROVACAO, templateId: '' }
    : {
        tipo: TIPOS_DE_ACAO.CRIAR_TAREFA,
        autonomia: AUTONOMIAS.AUTONOMO,
        titulo: '',
        notas: null,
        prazoEmDias: 1,
        responsavelId: null,
      };
}

/**
 * Um gatilho novo na etapa. Mensagem nasce "Pede minha aprovação" (enviar ao cliente não volta).
 * Pós-venda: espera de 7 dias; follow-up: 24 horas de silêncio, no máximo 2 follow-ups.
 *
 * @param {string} pipelineId
 * @param {string} etapa
 * @param {() => string} [novoId]
 * @param {string} [quando]
 * @returns {import('../api/automacoes.api').GatilhoDeEtapa}
 */
export function gatilhoNovo(
  pipelineId,
  etapa,
  novoId = () => crypto.randomUUID(),
  quando = QUANDO.ENTROU_NA_ETAPA,
) {
  const ehGanho = quando === QUANDO.GANHO;
  const ehSilencio = quando === QUANDO.SEM_RESPOSTA;

  return {
    id: novoId(),
    pipelineId,
    etapa,
    quando,
    espera: ehGanho
      ? { quantidade: 7, unidade: 'dias' }
      : ehSilencio
        ? { quantidade: 24, unidade: 'horas' }
        : null,
    maximoDeFollowUps: LIMITES_DO_GATILHO.FOLLOW_UPS_PADRAO,
    nome: null,
    ativo: true,
    acoes: [
      ehGanho || ehSilencio
        ? { ...acaoNova(TIPOS_DE_ACAO.ENVIAR_TEMPLATE), templateId: '' }
        : acaoNova(TIPOS_DE_ACAO.CRIAR_TAREFA),
    ],
  };
}

/**
 * A etapa de um gatilho por tempo: pós-venda usa a primeira de ganho; follow-up, a sugerida.
 *
 * @param {{ chave: string, nome: string, categoria: string }[]} etapas
 * @param {string} quando
 * @returns {string}
 */
export function etapaInicialDo(etapas, quando) {
  if (quando === QUANDO.GANHO) {
    return etapas.find((etapa) => etapa.categoria === 'ganho')?.chave ?? '';
  }

  return etapaSugerida(etapas)?.chave ?? '';
}

/**
 * As etapas que o tipo de gatilho aceita: pós-venda só as de ganho; os outros, as abertas
 * (entrar numa etapa de ganho/perdido continua valendo para "entrou na etapa").
 *
 * @template {{ categoria: string }} E
 * @param {E[]} etapas
 * @param {string} quando
 * @returns {E[]}
 */
export function etapasDoTipo(etapas, quando) {
  if (quando === QUANDO.GANHO) {
    return etapas.filter((etapa) => etapa.categoria === 'ganho');
  }

  return quando === QUANDO.SEM_RESPOSTA
    ? etapas.filter((etapa) => etapa.categoria === 'aberto')
    : etapas;
}

/**
 * Troca o tipo do gatilho: ajusta a espera, a etapa (se a atual não serve ao novo tipo) e a
 * primeira ação (mensagem para o pós-venda e o follow-up).
 *
 * @param {import('../api/automacoes.api').GatilhoDeEtapa} gatilho
 * @param {string} quando
 * @param {{ chave: string, nome: string, categoria: string }[]} etapas
 * @returns {import('../api/automacoes.api').GatilhoDeEtapa}
 */
export function trocarQuandoDoGatilho(gatilho, quando, etapas) {
  const novo = gatilhoNovo(gatilho.pipelineId, gatilho.etapa, () => gatilho.id, quando);
  const serve = etapasDoTipo(etapas, quando).some((etapa) => etapa.chave === gatilho.etapa);

  return {
    ...gatilho,
    quando,
    espera: novo.espera,
    maximoDeFollowUps: gatilho.maximoDeFollowUps ?? novo.maximoDeFollowUps,
    etapa: serve ? gatilho.etapa : etapaInicialDo(etapas, quando),
  };
}

/**
 * O exemplo pronto do estado vazio: "Ao entrar na etapa, criar tarefa e enviar template".
 *
 * @param {string} pipelineId
 * @param {{ chave: string, nome: string }} etapa
 * @param {{ id: string }[]} templates
 * @param {() => string} [novoId]
 */
export function gatilhoDeExemplo(pipelineId, etapa, templates, novoId) {
  const gatilho = gatilhoNovo(pipelineId, etapa.chave, novoId);

  gatilho.acoes = [
    { ...acaoNova(TIPOS_DE_ACAO.CRIAR_TAREFA), titulo: `Acompanhar negócio em ${etapa.nome}` },
    ...(templates.length > 0
      ? [{ ...acaoNova(TIPOS_DE_ACAO.ENVIAR_TEMPLATE), templateId: templates[0].id }]
      : []),
  ];

  return gatilho;
}

/**
 * A etapa sugerida para o exemplo: a que se chama "Proposta", senão a segunda etapa aberta.
 *
 * @param {{ chave: string, nome: string, categoria: string }[]} etapas
 */
export function etapaSugerida(etapas) {
  const abertas = etapas.filter((etapa) => etapa.categoria === 'aberto');

  return abertas.find((etapa) => /proposta/iu.test(etapa.nome)) ?? abertas[1] ?? abertas[0] ?? null;
}

/**
 * A espera em horas (a unidade traduzida).
 *
 * @param {{ quantidade: number | string, unidade: string }} espera
 */
export function esperaEmHoras({ quantidade, unidade }) {
  return Number(quantidade) * (unidade === 'dias' ? 24 : 1);
}

/**
 * O erro da espera de um gatilho por tempo (pós-venda: 0 a 60 dias; follow-up: 1 hora a 30 dias).
 *
 * @param {import('../api/automacoes.api').GatilhoDeEtapa} gatilho
 * @returns {string | null}
 */
function erroDaEsperaDe(gatilho) {
  if (gatilho.quando !== QUANDO.GANHO && gatilho.quando !== QUANDO.SEM_RESPOSTA) {
    return null;
  }

  const quantidade = Number(gatilho.espera?.quantidade);

  if (!gatilho.espera || !Number.isInteger(quantidade) || quantidade < 0) {
    return 'Informe quanto tempo, em número inteiro.';
  }

  const horas = esperaEmHoras({ ...gatilho.espera, quantidade });

  if (gatilho.quando === QUANDO.GANHO) {
    return horas > LIMITES_DO_GATILHO.ESPERA_DO_GANHO_MAXIMA_HORAS
      ? `Use de 0 a ${LIMITES_DO_GATILHO.PRAZO_MAXIMO_DIAS} dias depois do ganho.`
      : null;
  }

  return horas < LIMITES_DO_GATILHO.SILENCIO_MINIMO_HORAS ||
    horas > LIMITES_DO_GATILHO.SILENCIO_MAXIMO_HORAS
    ? 'Use de 1 hora a 30 dias sem resposta do cliente.'
    : null;
}

/**
 * Erros na hora, com o que fazer. Chaves iguais às do back (`gatilhos.N.acoes.M.campo`).
 *
 * @param {import('../api/automacoes.api').GatilhoDeEtapa[]} gatilhos
 * @returns {Record<string, string>}
 */
export function validarGatilhos(gatilhos) {
  /** @type {Record<string, string>} */
  const erros = {};
  const porEtapa = new Map();

  gatilhos.forEach((gatilho, i) => {
    porEtapa.set(gatilho.etapa, (porEtapa.get(gatilho.etapa) ?? 0) + 1);

    if (!gatilho.etapa) {
      erros[`gatilhos.${i}.etapa`] = 'Escolha a etapa que dispara o gatilho.';
    } else if (porEtapa.get(gatilho.etapa) > LIMITES_DO_GATILHO.POR_ETAPA) {
      erros[`gatilhos.${i}.etapa`] =
        `Cada etapa aceita até ${LIMITES_DO_GATILHO.POR_ETAPA} gatilhos.`;
    }

    const erroDaEspera = erroDaEsperaDe(gatilho);

    if (erroDaEspera) {
      erros[`gatilhos.${i}.espera`] = erroDaEspera;
    }

    if (
      gatilho.quando === QUANDO.SEM_RESPOSTA &&
      (!Number.isInteger(Number(gatilho.maximoDeFollowUps)) ||
        Number(gatilho.maximoDeFollowUps) < 1 ||
        Number(gatilho.maximoDeFollowUps) > LIMITES_DO_GATILHO.FOLLOW_UPS_TETO)
    ) {
      erros[`gatilhos.${i}.maximoDeFollowUps`] =
        `Use de 1 a ${LIMITES_DO_GATILHO.FOLLOW_UPS_TETO} follow-ups.`;
    }

    if (gatilho.acoes.length === 0) {
      erros[`gatilhos.${i}.acoes`] = 'Adicione ao menos uma ação: criar tarefa ou enviar template.';
    }

    gatilho.acoes.forEach((acao, j) => {
      const base = `gatilhos.${i}.acoes.${j}`;

      if (acao.tipo === TIPOS_DE_ACAO.CRIAR_TAREFA) {
        const prazo = Number(acao.prazoEmDias);

        if (!acao.titulo?.trim()) {
          erros[`${base}.titulo`] = 'Dê um título para a tarefa, como "Ligar para o cliente".';
        }

        if (!Number.isInteger(prazo) || prazo < 0 || prazo > LIMITES_DO_GATILHO.PRAZO_MAXIMO_DIAS) {
          erros[`${base}.prazoEmDias`] =
            `Use um prazo de 0 a ${LIMITES_DO_GATILHO.PRAZO_MAXIMO_DIAS} dias.`;
        }
      } else if (!acao.templateId) {
        erros[`${base}.templateId`] = 'Escolha um template aprovado pela Meta.';
      }
    });
  });

  return erros;
}

/**
 * O corpo do PUT: só os campos do esquema (`pipelineId` vem da URL).
 *
 * @param {import('../api/automacoes.api').GatilhoDeEtapa[]} gatilhos
 */
export function corpoDosGatilhos(gatilhos) {
  return gatilhos.map(({ id, etapa, nome, ativo, acoes, quando, espera, maximoDeFollowUps }) => ({
    id,
    etapa,
    quando: quando ?? QUANDO.ENTROU_NA_ETAPA,
    espera:
      quando === QUANDO.GANHO || quando === QUANDO.SEM_RESPOSTA
        ? { quantidade: Number(espera?.quantidade), unidade: espera?.unidade ?? 'dias' }
        : null,
    ...(quando === QUANDO.SEM_RESPOSTA ? { maximoDeFollowUps: Number(maximoDeFollowUps) } : {}),
    nome: nome?.trim() || null,
    ativo,
    acoes: acoes.map((acao) =>
      acao.tipo === TIPOS_DE_ACAO.CRIAR_TAREFA
        ? {
            tipo: acao.tipo,
            autonomia: acao.autonomia,
            titulo: acao.titulo.trim(),
            notas: acao.notas?.trim() || null,
            prazoEmDias: Number(acao.prazoEmDias),
            responsavelId: acao.responsavelId || null,
          }
        : { tipo: acao.tipo, autonomia: acao.autonomia, templateId: acao.templateId },
    ),
  }));
}

/**
 * "Quando entrar em Proposta: criar tarefa, enviar template", "7 dias depois de ganhar...",
 * "Sem resposta há 24 horas...".
 *
 * @param {import('../api/automacoes.api').GatilhoDeEtapa} gatilho
 * @param {Map<string, string>} nomeDaEtapa
 */
export function resumoDoGatilho(gatilho, nomeDaEtapa) {
  const acoes = gatilho.acoes
    .filter((acao) => acao.autonomia !== AUTONOMIAS.DESLIGADO)
    .map((acao) => (acao.tipo === TIPOS_DE_ACAO.CRIAR_TAREFA ? 'criar tarefa' : 'enviar template'));
  const etapa = nomeDaEtapa.get(gatilho.etapa) ?? gatilho.etapa;
  const feito = acoes.length > 0 ? acoes.join(', ') : 'nenhuma ação ligada';

  return `${rotuloDoQuando(gatilho, etapa)}: ${feito}`;
}

/**
 * "Quando entrar em X", "7 dias depois de ganhar em X", "Sem resposta há 24 horas em X (até 2
 * follow-ups)".
 *
 * @param {import('../api/automacoes.api').GatilhoDeEtapa} gatilho
 * @param {string} etapa
 */
export function rotuloDoQuando(gatilho, etapa) {
  const espera = gatilho.espera ? textoDaEspera(gatilho.espera) : '';

  if (gatilho.quando === QUANDO.GANHO) {
    return `${espera} depois de ganhar em ${etapa}`;
  }

  if (gatilho.quando === QUANDO.SEM_RESPOSTA) {
    return `Sem resposta há ${espera} em ${etapa} (até ${gatilho.maximoDeFollowUps ?? LIMITES_DO_GATILHO.FOLLOW_UPS_PADRAO} follow-ups)`;
  }

  return `Quando entrar em ${etapa}`;
}

/**
 * "1 dia", "7 dias", "1 hora", "24 horas".
 *
 * @param {{ quantidade: number | string, unidade: string }} espera
 */
export function textoDaEspera({ quantidade, unidade }) {
  const numero = Number(quantidade);
  const singular = unidade === 'dias' ? 'dia' : 'hora';

  return `${numero} ${numero === 1 ? singular : `${singular}s`}`;
}

/**
 * O texto de uma execução no histórico: a ação e, se não foi feita, o porquê.
 *
 * @param {import('../api/automacoes.api').ExecucaoDeAutomacao} execucao
 * @param {{ nomeDaEtapa: Map<string, string>, nomeDoTemplate: Map<string, string> }} nomes
 */
export function textoDaExecucao(execucao, { nomeDaEtapa, nomeDoTemplate }) {
  const acao = /** @type {any} */ (execucao.acao ?? {});
  const oQue =
    execucao.acaoTipo === TIPOS_DE_ACAO.CRIAR_TAREFA
      ? `Criar tarefa "${acao.titulo ?? ''}"`
      : `Enviar template ${nomeDoTemplate.get(acao.templateId) ?? ''}`.trim();
  const etapa = nomeDaEtapa.get(execucao.etapa) ?? execucao.etapa;
  const porque = rotuloDoMotivo(execucao.motivo);

  const quando =
    {
      [QUANDO.GANHO]: 'depois de ganhar em',
      [QUANDO.SEM_RESPOSTA]: 'por falta de resposta em',
    }[execucao.quando] ?? 'ao entrar em';

  return {
    titulo: `${oQue} ${quando} ${etapa}`,
    detalhe: porque ? `Motivo: ${porque}.` : null,
  };
}
