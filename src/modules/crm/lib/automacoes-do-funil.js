/**
 * @file Regras puras da tela de automações do funil (S2-F01): rótulos na linguagem do dono, a
 * automação nova e a de exemplo, a sequência de pós-venda (régua), a validação na hora (erro que
 * ensina), o corpo do PUT, o resumo em uma frase e o texto de cada execução do histórico. No código
 * e na API o nome é "gatilho"; na tela, "automação".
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
  DATA_DO_CAMPO: 'data_do_campo',
  SEM_INTERACAO: 'sem_interacao',
});

/** Data e reativação: nascem desligados e a etapa é opcional ('' = o funil inteiro). */
export function temEtapaOpcional(quando) {
  return quando === QUANDO.DATA_DO_CAMPO || quando === QUANDO.SEM_INTERACAO;
}

/** A escolha do menu que cria as três mensagens de pós-venda de uma vez. */
export const NOVA_SEQUENCIA = 'sequencia';

const OPCOES_DE_NOVA_AUTOMACAO = Object.freeze([
  {
    valor: QUANDO.SEM_RESPOSTA,
    rotulo: 'Cobrar quem não respondeu',
    descricao: 'Envia uma mensagem quando o cliente para de responder.',
  },
  {
    valor: QUANDO.ENTROU_NA_ETAPA,
    rotulo: 'Quando o negócio muda de etapa',
    descricao: 'Cria uma tarefa ou envia uma mensagem.',
  },
  {
    valor: QUANDO.GANHO,
    rotulo: 'Mensagem depois da venda',
    descricao: 'Envia uma mensagem dias depois de o negócio ser ganho.',
  },
  {
    valor: NOVA_SEQUENCIA,
    rotulo: '3 mensagens depois da venda',
    descricao: 'No dia da venda, 3 dias e 7 dias depois.',
  },
  {
    valor: QUANDO.DATA_DO_CAMPO,
    rotulo: 'Lembrar de uma data do cliente',
    descricao: 'Antes ou depois de um retorno, vencimento ou renovação.',
  },
  {
    valor: QUANDO.SEM_INTERACAO,
    rotulo: 'Chamar de volta quem sumiu',
    descricao: 'Para clientes há muitos dias sem conversar.',
  },
]);

/**
 * O que o botão "Nova automação" oferece: sem etapa de ganho, nada de depois da venda.
 *
 * @param {{ categoria: string }[]} etapas
 */
export function opcoesDeNovaAutomacao(etapas) {
  const temGanho = etapas.some((etapa) => etapa.categoria === 'ganho');

  return OPCOES_DE_NOVA_AUTOMACAO.filter(
    ({ valor }) => temGanho || (valor !== QUANDO.GANHO && valor !== NOVA_SEQUENCIA),
  );
}

export const OPCOES_DE_DIRECAO = Object.freeze([
  { valor: 'antes', rotulo: 'antes da data' },
  { valor: 'depois', rotulo: 'depois da data' },
]);

/** Os dias da régua de pós-venda (D+0, D+3, D+7). */
const DIAS_DA_REGUA = Object.freeze([0, 3, 7]);

/** O nome gravado em cada mensagem da régua: é por ele que a tela a reconhece depois. */
const nomeNaRegua = (dias) => `Régua D+${dias}`;

export const UNIDADES_DE_ESPERA = Object.freeze([
  { valor: 'horas', rotulo: 'horas' },
  { valor: 'dias', rotulo: 'dias' },
]);

export const AUTONOMIAS = Object.freeze({
  AUTONOMO: 'autonomo',
  APROVACAO: 'aprovacao',
  DESLIGADO: 'desligado',
});

/** Respostas de "Quem envia?" e "Quem cria a tarefa?". */
export const OPCOES_DE_AUTONOMIA = Object.freeze([
  { valor: AUTONOMIAS.AUTONOMO, rotulo: 'O CRM, sozinho' },
  { valor: AUTONOMIAS.APROVACAO, rotulo: 'O CRM, depois que eu aprovar' },
  { valor: AUTONOMIAS.DESLIGADO, rotulo: 'Ninguém (pausado)' },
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
  DIAS_DA_DATA_MAXIMO: 365,
  SEM_INTERACAO_MINIMO_DIAS: 7,
  SEM_INTERACAO_MAXIMO_DIAS: 730,
  INTERVALO_PADRAO_DIAS: 30,
  INTERVALO_MINIMO_DIAS: 7,
  INTERVALO_MAXIMO_DIAS: 365,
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
  laco: 'a mesma automação já rodou neste negócio há pouco',
  cascata: 'ações demais neste negócio na última hora',
  limite_diario: 'a pessoa já recebeu o limite de mensagens automáticas do dia',
  opt_out: 'a pessoa pediu para não receber mensagens',
  anonimizada: 'a pessoa foi anonimizada',
  contato_bloqueado: 'o contato foi bloqueado pela equipe: as automações ficam em silêncio',
  arquivada: 'a pessoa está arquivada',
  sem_pessoa: 'o negócio não tem pessoa',
  sem_responsavel: 'quem configurou não é mais proprietário ativo; salve as automações de novo',
  modulo_desligado: 'o módulo necessário não está ligado',
  sem_permissao: 'sem permissão para esta ação',
  sem_conversa: 'a pessoa não tem conversa no WhatsApp desta mensagem',
  template_nao_aprovado: 'a mensagem não está mais aprovada pelo WhatsApp',
  variavel_sem_valor: 'falta um dado da pessoa para preencher a mensagem',
  envio_falhou: 'o WhatsApp não aceitou o envio',
  aprovacao_vencida: 'o prazo para aprovar acabou',
  descartada_pelo_dono: 'você descartou',
  reaberta: 'o negócio foi reaberto antes da hora',
  gatilho_desligado: 'a automação foi desligada ou removida',
  cliente_respondeu: 'o cliente respondeu',
  conversa_andou: 'alguém da equipe já falou com o cliente',
  saiu_da_etapa: 'o negócio saiu da etapa',
  fora_do_horario: 'fora do horário de atendimento; sai quando abrir',
  data_mudou: 'a data do cliente mudou',
  intervalo_de_reativacao: 'a pessoa foi reativada há pouco tempo',
  numero_pausado:
    'o número do WhatsApp está com qualidade baixa: automações pausadas (veja Canais)',
  erro: 'erro inesperado; tente de novo mais tarde',
});

/** Impedimentos passageiros: o back agenda outra tentativa (até 3 no total). */
const TENTATIVAS_MAXIMAS = 3;

/**
 * "Tentativa 2 de 3" de uma ação que esbarrou num impedimento passageiro, ou `null`.
 *
 * @param {{ estado: string, resultado?: { tentativas?: number } | null }} execucao
 */
function textoDasTentativas({ estado, resultado }) {
  const feitas = Number(resultado?.tentativas ?? 0);

  if (!feitas) {
    return null;
  }

  if (estado === ESTADOS_DA_EXECUCAO.AGENDADA) {
    return `Vai tentar de novo (tentativa ${Math.min(feitas + 1, TENTATIVAS_MAXIMAS)} de ${TENTATIVAS_MAXIMAS}).`;
  }

  return estado === ESTADOS_DA_EXECUCAO.PULADA
    ? `Desisti depois de ${feitas} ${feitas === 1 ? 'tentativa' : 'tentativas'}.`
    : null;
}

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
  const ehData = quando === QUANDO.DATA_DO_CAMPO;
  const ehReativacao = quando === QUANDO.SEM_INTERACAO;
  const esperas = {
    [QUANDO.GANHO]: { quantidade: 7, unidade: 'dias' },
    [QUANDO.SEM_RESPOSTA]: { quantidade: 24, unidade: 'horas' },
    [QUANDO.DATA_DO_CAMPO]: { quantidade: 3, unidade: 'dias' },
    [QUANDO.SEM_INTERACAO]: { quantidade: 60, unidade: 'dias' },
  };

  return {
    id: novoId(),
    pipelineId,
    etapa: temEtapaOpcional(quando) ? '' : etapa,
    quando,
    espera: esperas[quando] ?? null,
    ...(ehData ? { campo: '', direcao: 'antes' } : {}),
    ...(ehReativacao ? { intervaloMinimoDias: LIMITES_DO_GATILHO.INTERVALO_PADRAO_DIAS } : {}),
    maximoDeFollowUps: LIMITES_DO_GATILHO.FOLLOW_UPS_PADRAO,
    nome: null,
    ativo: !temEtapaOpcional(quando),
    acoes: [
      ehGanho || ehSilencio || ehData || ehReativacao
        ? { ...acaoNova(TIPOS_DE_ACAO.ENVIAR_TEMPLATE), templateId: '' }
        : acaoNova(TIPOS_DE_ACAO.CRIAR_TAREFA),
    ],
  };
}

/**
 * O atalho da régua: três pós-vendas (D+0, D+3 e D+7), desligados até o dono escolher os
 * templates e ligar. A resposta do cliente cancela os passos que faltam.
 *
 * @param {string} pipelineId
 * @param {{ chave: string, nome: string, categoria: string }[]} etapas
 * @param {() => string} [novoId]
 */
export function reguaDePosVenda(pipelineId, etapas, novoId) {
  return DIAS_DA_REGUA.map((quantidade) => ({
    ...gatilhoNovo(pipelineId, etapaInicialDo(etapas, QUANDO.GANHO), novoId, QUANDO.GANHO),
    espera: { quantidade, unidade: 'dias' },
    nome: nomeNaRegua(quantidade),
    ativo: false,
  }));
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

  if (temEtapaOpcional(quando)) {
    return '';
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
 * As réguas de uma lista de gatilhos: três seguidos com os nomes da régua e tudo mais em comum
 * (etapa, ligado, dias, uma mensagem só e quem envia). O que foi mudado à parte fica avulso, para o
 * cartão único não esconder diferença nenhuma.
 *
 * @param {import('../api/automacoes.api').GatilhoDeEtapa[]} gatilhos
 * @returns {string[]} o id do primeiro gatilho de cada régua
 */
export function idsDasReguas(gatilhos) {
  const emComum = ({ quando, etapa, ativo, espera, acoes }) =>
    JSON.stringify([quando, etapa, ativo, espera?.unidade, acoes[0].tipo, acoes[0].autonomia]);

  return gatilhos
    .filter((primeiro, i) => {
      const trio = gatilhos.slice(i, i + DIAS_DA_REGUA.length);

      return (
        trio.length === DIAS_DA_REGUA.length &&
        trio.every(
          (gatilho, passo) =>
            gatilho.nome === nomeNaRegua(DIAS_DA_REGUA[passo]) &&
            gatilho.acoes.length === 1 &&
            emComum(gatilho) === emComum(primeiro),
        ) &&
        primeiro.quando === QUANDO.GANHO &&
        primeiro.espera?.unidade === 'dias' &&
        primeiro.acoes[0].tipo === TIPOS_DE_ACAO.ENVIAR_TEMPLATE
      );
    })
    .map((gatilho) => gatilho.id);
}

/**
 * Os cartões da tela, com a posição de cada gatilho na lista (as chaves de erro usam a posição).
 *
 * @param {import('../api/automacoes.api').GatilhoDeEtapa[]} gatilhos
 * @param {string[]} reguas de `idsDasReguas`
 * @returns {{ id: string, posicoes: number[] }[]}
 */
export function cartoesDosGatilhos(gatilhos, reguas) {
  const cartoes = [];

  for (let i = 0; i < gatilhos.length;) {
    const tamanho = reguas.includes(gatilhos[i].id) ? DIAS_DA_REGUA.length : 1;

    cartoes.push({
      id: gatilhos[i].id,
      posicoes: Array.from({ length: tamanho }, (_, passo) => i + passo),
    });

    i += tamanho;
  }

  return cartoes;
}

/**
 * O exemplo pronto do estado vazio: "Ao entrar na etapa, criar tarefa e enviar mensagem".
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
  if (!gatilho.quando || gatilho.quando === QUANDO.ENTROU_NA_ETAPA) {
    return null;
  }

  const quantidade = Number(gatilho.espera?.quantidade);

  if (!gatilho.espera || !Number.isInteger(quantidade) || quantidade < 0) {
    return 'Informe quanto tempo, em número inteiro.';
  }

  const horas = esperaEmHoras({ ...gatilho.espera, quantidade });

  if (gatilho.quando === QUANDO.GANHO) {
    return horas > LIMITES_DO_GATILHO.ESPERA_DO_GANHO_MAXIMA_HORAS
      ? `Use de 0 a ${LIMITES_DO_GATILHO.PRAZO_MAXIMO_DIAS} dias depois da venda.`
      : null;
  }

  if (gatilho.quando === QUANDO.DATA_DO_CAMPO) {
    return quantidade > LIMITES_DO_GATILHO.DIAS_DA_DATA_MAXIMO
      ? `Use de 0 a ${LIMITES_DO_GATILHO.DIAS_DA_DATA_MAXIMO} dias.`
      : null;
  }

  if (gatilho.quando === QUANDO.SEM_INTERACAO) {
    return quantidade < LIMITES_DO_GATILHO.SEM_INTERACAO_MINIMO_DIAS ||
      quantidade > LIMITES_DO_GATILHO.SEM_INTERACAO_MAXIMO_DIAS
      ? `Use de ${LIMITES_DO_GATILHO.SEM_INTERACAO_MINIMO_DIAS} a ${LIMITES_DO_GATILHO.SEM_INTERACAO_MAXIMO_DIAS} dias sem conversa.`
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

    if (!gatilho.etapa && !temEtapaOpcional(gatilho.quando)) {
      erros[`gatilhos.${i}.etapa`] = 'Escolha a etapa.';
    } else if (porEtapa.get(gatilho.etapa) > LIMITES_DO_GATILHO.POR_ETAPA) {
      erros[`gatilhos.${i}.etapa`] =
        `Cada etapa aceita até ${LIMITES_DO_GATILHO.POR_ETAPA} automações.`;
    }

    const erroDaEspera = erroDaEsperaDe(gatilho);

    if (erroDaEspera) {
      erros[`gatilhos.${i}.espera`] = erroDaEspera;
    }

    if (gatilho.quando === QUANDO.DATA_DO_CAMPO && !gatilho.campo) {
      erros[`gatilhos.${i}.campo`] = 'Escolha o campo de data do cliente.';
    }

    const intervalo = Number(gatilho.intervaloMinimoDias);

    if (
      gatilho.quando === QUANDO.SEM_INTERACAO &&
      (!Number.isInteger(intervalo) ||
        intervalo < LIMITES_DO_GATILHO.INTERVALO_MINIMO_DIAS ||
        intervalo > LIMITES_DO_GATILHO.INTERVALO_MAXIMO_DIAS)
    ) {
      erros[`gatilhos.${i}.intervaloMinimoDias`] =
        `Use de ${LIMITES_DO_GATILHO.INTERVALO_MINIMO_DIAS} a ${LIMITES_DO_GATILHO.INTERVALO_MAXIMO_DIAS} dias.`;
    }

    if (
      gatilho.quando === QUANDO.SEM_RESPOSTA &&
      (!Number.isInteger(Number(gatilho.maximoDeFollowUps)) ||
        Number(gatilho.maximoDeFollowUps) < 1 ||
        Number(gatilho.maximoDeFollowUps) > LIMITES_DO_GATILHO.FOLLOW_UPS_TETO)
    ) {
      erros[`gatilhos.${i}.maximoDeFollowUps`] =
        `Use de 1 a ${LIMITES_DO_GATILHO.FOLLOW_UPS_TETO} vezes.`;
    }

    if (gatilho.acoes.length === 0) {
      erros[`gatilhos.${i}.acoes`] = 'Adicione ao menos uma tarefa ou mensagem.';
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
        erros[`${base}.templateId`] = 'Escolha a mensagem.';
      }
    });
  });

  return erros;
}

/** A chave de erro do limite diário, igual à do back. */
export const CAMPO_DO_LIMITE = 'configuracao.mensagensPorPessoaPorDia';

/**
 * O limite de mensagens por pessoa por dia. Vazio é erro: iria como zero e pararia os envios.
 *
 * @param {string} limite
 * @param {number} teto
 * @returns {Record<string, string>}
 */
export function validarLimite(limite, teto) {
  const numero = Number(limite);

  return limite.trim() && Number.isInteger(numero) && numero >= 0 && numero <= teto
    ? {}
    : { [CAMPO_DO_LIMITE]: `Use de 0 a ${teto} mensagens.` };
}

/**
 * O corpo do PUT: só os campos do esquema (`pipelineId` vem da URL).
 *
 * @param {import('../api/automacoes.api').GatilhoDeEtapa[]} gatilhos
 */
export function corpoDosGatilhos(gatilhos) {
  return gatilhos.map((gatilho) => ({
    id: gatilho.id,
    etapa: gatilho.etapa,
    quando: gatilho.quando ?? QUANDO.ENTROU_NA_ETAPA,
    espera:
      gatilho.quando && gatilho.quando !== QUANDO.ENTROU_NA_ETAPA
        ? {
            quantidade: Number(gatilho.espera?.quantidade),
            unidade: gatilho.espera?.unidade ?? 'dias',
          }
        : null,
    ...(gatilho.quando === QUANDO.SEM_RESPOSTA
      ? { maximoDeFollowUps: Number(gatilho.maximoDeFollowUps) }
      : {}),
    ...(gatilho.quando === QUANDO.DATA_DO_CAMPO
      ? { campo: gatilho.campo, direcao: gatilho.direcao }
      : {}),
    ...(gatilho.quando === QUANDO.SEM_INTERACAO
      ? { intervaloMinimoDias: Number(gatilho.intervaloMinimoDias) }
      : {}),
    nome: gatilho.nome?.trim() || null,
    ativo: gatilho.ativo,
    acoes: gatilho.acoes.map((acao) =>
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
 * "Quando entrar em Proposta: criar tarefa, enviar mensagem", "7 dias depois da venda: …",
 * "Cliente não responde há 24 horas em …".
 *
 * @param {import('../api/automacoes.api').GatilhoDeEtapa} gatilho
 * @param {{ nomeDaEtapa: Map<string, string>, nomeDoCampo?: Map<string, string> }} nomes
 */
export function resumoDoGatilho(gatilho, { nomeDaEtapa, nomeDoCampo = new Map() }) {
  const acoes = gatilho.acoes
    .filter((acao) => acao.autonomia !== AUTONOMIAS.DESLIGADO)
    .map((acao) => (acao.tipo === TIPOS_DE_ACAO.CRIAR_TAREFA ? 'criar tarefa' : 'enviar mensagem'));
  const etapa = nomeDaEtapa.get(gatilho.etapa) ?? gatilho.etapa;
  const feito = acoes.length > 0 ? acoes.join(', ') : 'nada ligado';

  return `${rotuloDoQuando(gatilho, etapa, nomeDoCampo.get(gatilho.campo))}: ${feito}`;
}

/**
 * "3 mensagens depois da venda: no dia, 3 dias e 7 dias depois".
 *
 * @param {import('../api/automacoes.api').GatilhoDeEtapa[]} passos
 */
export function resumoDaRegua(passos) {
  const dias = passos.map(({ espera }) =>
    Number(espera.quantidade) === 0 ? 'no dia' : textoDaEspera(espera),
  );
  const pausada = passos[0].acoes[0].autonomia === AUTONOMIAS.DESLIGADO ? ' (pausadas)' : '';

  return `${passos.length} mensagens depois da venda${pausada}: ${dias.slice(0, -1).join(', ')} e ${dias.at(-1)} depois`;
}

/**
 * @param {import('../api/automacoes.api').GatilhoDeEtapa} gatilho
 * @param {string} etapa
 * @param {string} [campo] o nome do campo de data
 */
function rotuloDoQuando(gatilho, etapa, campo = 'uma data do cliente') {
  const espera = gatilho.espera ? textoDaEspera(gatilho.espera) : '';
  const imediato = Number(gatilho.espera?.quantidade) === 0;

  if (gatilho.quando === QUANDO.GANHO) {
    return imediato ? 'No dia da venda' : `${espera} depois da venda`;
  }

  if (gatilho.quando === QUANDO.SEM_RESPOSTA) {
    const vezes = Number(gatilho.maximoDeFollowUps ?? LIMITES_DO_GATILHO.FOLLOW_UPS_PADRAO);

    return `Cliente não responde há ${espera} em ${etapa} (até ${vezes} ${vezes === 1 ? 'vez' : 'vezes'})`;
  }

  const onde = gatilho.etapa ? ` em ${etapa}` : '';

  if (gatilho.quando === QUANDO.DATA_DO_CAMPO) {
    return imediato
      ? `No dia de ${campo}${onde}`
      : `${espera} ${gatilho.direcao === 'depois' ? 'depois' : 'antes'} de ${campo}${onde}`;
  }

  if (gatilho.quando === QUANDO.SEM_INTERACAO) {
    return `Cliente sem conversar há ${espera}${onde}`;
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
      : `Enviar mensagem ${nomeDoTemplate.get(acao.templateId) ?? ''}`.trim();
  const etapa = nomeDaEtapa.get(execucao.etapa) ?? execucao.etapa;
  const porque = rotuloDoMotivo(execucao.motivo);

  const quando =
    {
      [QUANDO.GANHO]: 'depois de ganhar em',
      [QUANDO.SEM_RESPOSTA]: 'por falta de resposta em',
      [QUANDO.DATA_DO_CAMPO]: 'pela data do cliente',
      [QUANDO.SEM_INTERACAO]: 'para chamar de volta quem sumiu',
    }[execucao.quando] ?? 'ao entrar em';
  const onde = temEtapaOpcional(execucao.quando) && !execucao.etapa ? '' : ` ${etapa}`;

  const detalhe = [porque && `Motivo: ${porque}.`, textoDasTentativas(execucao)]
    .filter(Boolean)
    .join(' ');

  return { titulo: `${oQue} ${quando}${onde}`, detalhe: detalhe || null };
}
