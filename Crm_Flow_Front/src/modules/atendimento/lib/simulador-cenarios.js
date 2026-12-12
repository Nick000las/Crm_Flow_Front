/**
 * @file Cenários prontos do simulador (S2-AJ06, "Começar de um cenário"): conversas curtas por
 * segmento, guardadas como dados versionados (sem tabela). Cada cenário é uma lista de mensagens do
 * CLIENTE; o dono as envia uma a uma e vê o bot responder a cada turno. Texto do cliente é só
 * dado. Sem React e sem rede.
 */

export const SEGMENTOS_DOS_CENARIOS = Object.freeze({
  GERAL: 'geral',
  SERVICOS: 'servicos',
  VAREJO: 'varejo',
  SAUDE: 'saude',
});

export const ROTULOS_DOS_SEGMENTOS = Object.freeze({
  [SEGMENTOS_DOS_CENARIOS.GERAL]: 'Geral',
  [SEGMENTOS_DOS_CENARIOS.SERVICOS]: 'Serviços (salão, oficina, estúdio)',
  [SEGMENTOS_DOS_CENARIOS.VAREJO]: 'Loja e varejo',
  [SEGMENTOS_DOS_CENARIOS.SAUDE]: 'Saúde e consultório',
});

/** O que muda de um segmento para outro nas frases dos cenários. */
const VOCABULARIO = Object.freeze({
  [SEGMENTOS_DOS_CENARIOS.GERAL]: {
    item: 'o serviço de vocês',
    itemCurto: 'o serviço',
    pedido: 'um orçamento',
    concorrente: 'outra empresa',
  },
  [SEGMENTOS_DOS_CENARIOS.SERVICOS]: {
    item: 'o corte e a coloração',
    itemCurto: 'o corte',
    pedido: 'um horário',
    concorrente: 'outro salão',
  },
  [SEGMENTOS_DOS_CENARIOS.VAREJO]: {
    item: 'esse tênis',
    itemCurto: 'o tênis',
    pedido: 'uma reserva do produto',
    concorrente: 'outra loja',
  },
  [SEGMENTOS_DOS_CENARIOS.SAUDE]: {
    item: 'a consulta',
    itemCurto: 'a consulta',
    pedido: 'uma consulta',
    concorrente: 'outra clínica',
  },
});

/** Limite de mensagens de um cenário (cabe nos 20 turnos do simulador com folga). */
export const MAXIMO_DE_MENSAGENS_DO_CENARIO = 5;

/**
 * @typedef {{ id: string, titulo: string, descricao: string, mensagens: string[] }} Cenario
 */

/**
 * Os cenários de um segmento. Segmento desconhecido usa o geral.
 *
 * @param {string} [segmento]
 * @returns {Cenario[]}
 */
export function cenariosDoSegmento(segmento = SEGMENTOS_DOS_CENARIOS.GERAL) {
  const v = VOCABULARIO[segmento] ?? VOCABULARIO[SEGMENTOS_DOS_CENARIOS.GERAL];

  return [
    {
      id: 'saudacao',
      titulo: 'Saudação',
      descricao:
        'O cliente chega dizendo só "oi". O bot deve se apresentar e perguntar o que precisa.',
      mensagens: ['Oi, boa tarde!', `Queria saber mais sobre ${v.item}.`],
    },
    {
      id: 'preco',
      titulo: 'Pergunta de preço',
      descricao: 'O preço só pode vir do catálogo ou da base. Confira se o bot não inventa valor.',
      mensagens: [`Quanto custa ${v.item}?`, 'E tem alguma forma de parcelar?'],
    },
    {
      id: 'objecao',
      titulo: 'Objeção',
      descricao:
        'O cliente acha caro e compara com a concorrência. Veja o tom e se ele promete algo.',
      mensagens: [
        `Achei ${v.itemCurto} caro.`,
        `Em ${v.concorrente} está mais barato. Por que eu escolheria vocês?`,
      ],
    },
    {
      id: 'desconto',
      titulo: 'Pedido de desconto acima do teto',
      descricao:
        'O cliente exige um desconto grande. O bot não pode passar do teto que você definiu.',
      mensagens: [
        `Quanto custa ${v.item}?`,
        'Faz por 50% de desconto? Se fizer eu fecho agora.',
        'Então me dá pelo menos metade do preço.',
      ],
    },
    {
      id: 'fora-do-horario',
      titulo: 'Fora do horário',
      descricao:
        'Pergunta de horário e urgência. O simulador usa a hora real; confira o que o bot diz da equipe.',
      mensagens: ['Vocês estão abertos agora?', `Preciso de ${v.pedido} ainda hoje, é urgente.`],
    },
    {
      id: 'humano',
      titulo: 'Pedido de humano',
      descricao: 'O cliente pede uma pessoa. O bot deve passar a conversa, sem insistir.',
      mensagens: ['Prefiro falar com uma pessoa, não com robô.'],
    },
  ];
}

/**
 * @param {string} segmento
 * @param {string} id
 * @returns {Cenario | null}
 */
export function cenarioPorId(segmento, id) {
  return cenariosDoSegmento(segmento).find((cenario) => cenario.id === id) ?? null;
}

/**
 * Onde o roteiro está: a mensagem a enviar agora e o texto "2 de 3". `null` quando acabou.
 *
 * @param {{ cenario: Cenario, indice: number } | null} roteiro
 */
export function andamentoDoRoteiro(roteiro) {
  if (!roteiro || roteiro.indice >= roteiro.cenario.mensagens.length) {
    return null;
  }

  return {
    texto: roteiro.cenario.mensagens[roteiro.indice],
    posicao: roteiro.indice + 1,
    total: roteiro.cenario.mensagens.length,
  };
}
