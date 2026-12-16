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
});

export const ESTADOS_DA_EXECUCAO = Object.freeze({
  PROCESSANDO: 'processando',
  EXECUTADA: 'executada',
  PULADA: 'pulada',
  FALHOU: 'falhou',
  AGUARDANDO_APROVACAO: 'aguardando_aprovacao',
  DESCARTADA: 'descartada',
});

const ROTULOS_DO_ESTADO = Object.freeze({
  processando: 'Em andamento',
  executada: 'Feita',
  pulada: 'Não feita',
  falhou: 'Falhou',
  aguardando_aprovacao: 'Aguardando sua aprovação',
  descartada: 'Descartada',
});

/** Variante do `Badge` por estado. */
export const VARIANTE_DO_ESTADO = Object.freeze({
  processando: 'secondary',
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
 *
 * @param {string} pipelineId
 * @param {string} etapa
 * @param {() => string} [novoId]
 * @returns {import('../api/automacoes.api').GatilhoDeEtapa}
 */
export function gatilhoNovo(pipelineId, etapa, novoId = () => crypto.randomUUID()) {
  return {
    id: novoId(),
    pipelineId,
    etapa,
    quando: 'entrou_na_etapa',
    nome: null,
    ativo: true,
    acoes: [acaoNova(TIPOS_DE_ACAO.CRIAR_TAREFA)],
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
  return gatilhos.map(({ id, etapa, nome, ativo, acoes }) => ({
    id,
    etapa,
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
 * "Quando entrar em Proposta: criar tarefa, enviar template".
 *
 * @param {import('../api/automacoes.api').GatilhoDeEtapa} gatilho
 * @param {Map<string, string>} nomeDaEtapa
 */
export function resumoDoGatilho(gatilho, nomeDaEtapa) {
  const acoes = gatilho.acoes
    .filter((acao) => acao.autonomia !== AUTONOMIAS.DESLIGADO)
    .map((acao) => (acao.tipo === TIPOS_DE_ACAO.CRIAR_TAREFA ? 'criar tarefa' : 'enviar template'));
  const etapa = nomeDaEtapa.get(gatilho.etapa) ?? gatilho.etapa;

  return acoes.length > 0
    ? `Quando entrar em ${etapa}: ${acoes.join(', ')}`
    : `Quando entrar em ${etapa}: nenhuma ação ligada`;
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

  return {
    titulo: `${oQue} ao entrar em ${etapa}`,
    detalhe: porque ? `Motivo: ${porque}.` : null,
  };
}
