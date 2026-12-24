/**
 * @file As conversas de hoje no inbox fictício. Cada fala é `[quem, segundos depois da anterior,
 * texto]`; `quem` é `cliente`, `bot`, uma pessoa da equipe ou `nota:pessoa`. `terminaHa` é há quantos
 * minutos chegou a última fala (`ontemAs`: a hora, ontem). O `resumo` é o que a IA fictícia devolve para a conversa.
 */

export const CONVERSAS = [
  {
    pessoa: 'helena',
    dono: 'camila',
    terminaHa: 4,
    intencao: 'orcamento',
    etiquetas: ['Orçamento', 'Prioridade'],
    transbordo: { gatilho: 'regra', motivo: 'pediu_orcamento' },
    resumo: [
      'Helena quer trocar as cadeiras da recepção da clínica: 8 unidades da Aurora Pro.',
      'Uso de 9 horas por dia. Gostou do apoio de cabeça opcional.',
      'Entrega na Vila Mariana em até duas semanas, antes de reabrir a recepção.',
      'Falta: condição para fechar as 8 e enviar o orçamento.',
    ],
    falas: [
      ['cliente', 0, 'Oi, tudo bem? Preciso trocar as cadeiras da recepção da clínica'],
      [
        'bot',
        7,
        'Oi, Helena! Sou Lia, assistente virtual da Aurora Distribuidora. São quantas cadeiras, e quantas horas por dia elas ficam em uso?',
      ],
      ['cliente', 48, 'São 8. O pessoal fica umas 9 horas sentado, precisa ser boa pra coluna'],
      [
        'bot',
        8,
        'Para esse uso eu indico a Cadeira ergonômica Aurora Pro, com apoio lombar regulável, braço 3D e garantia de 5 anos. Sai por R$ 1.189,00 a unidade, já com a montagem no local.',
      ],
      ['cliente', 62, 'Gostei! Tem com apoio de cabeça?'],
      [
        'bot',
        6,
        'Tem, sim. O apoio de cabeça é opcional: + R$ 149,00 por cadeira. A entrega leva 5 dias úteis. Para quando você precisa delas?',
      ],
      [
        'cliente',
        55,
        'Em até duas semanas, vamos reabrir a recepção reformada. Fica na Vila Mariana',
      ],
      ['cliente', 14, 'Fechando as 8 vocês fazem uma condição melhor? Queria um orçamento'],
      [
        'bot',
        9,
        'O prazo dá certo. A condição para as 8 quem define é a equipe: já passei seu pedido para a Camila com tudo o que você me contou, e ela continua por aqui.',
      ],
      [
        'nota:camila',
        140,
        'Recepção reabre em duas semanas. Combinar a entrega de manhã, antes das consultas.',
      ],
      [
        'camila',
        70,
        'Oi, Helena! Aqui é a Camila. Fechando as 8 cadeiras, consigo por R$ 8.900,00 no total, com entrega e montagem na Vila Mariana.',
      ],
      ['cliente', 95, 'Ótimo! Me manda o orçamento por aqui que eu aprovo ainda hoje 😊'],
      ['camila', 40, 'Combinado! Já estou montando e envio em alguns minutos.'],
      ['cliente', 35, 'Perfeito, fico no aguardo'],
    ],
  },
  {
    pessoa: 'marina',
    dono: 'bianca',
    terminaHa: 2,
    intencao: 'duvida',
    etiquetas: ['Orçamento'],
    resumo: [
      'Marina quer 40 cadeiras para o segundo andar do coworking.',
      'Já sabe o preço da Aurora Pro. Pergunta se dá para receber em duas etapas.',
      'Falta: combinar as datas das duas entregas.',
    ],
    falas: [
      ['cliente', 0, 'Oi! Sobre as 40 cadeiras do segundo andar, elas vêm montadas?'],
      [
        'bot',
        8,
        'Oi, Marina! Sou Lia, assistente virtual da Aurora Distribuidora. Vêm, sim: a montagem no local já está inclusa na Cadeira ergonômica Aurora Pro.',
      ],
      ['cliente', 90, 'Boa. E dá para receber em duas etapas? 20 agora e 20 no mês que vem'],
    ],
    rascunho:
      'Dá, sim. A gente divide a entrega e cada etapa leva 5 dias úteis a partir da confirmação. Qual a melhor data para receber as 20 primeiras?',
  },
  {
    pessoa: 'otavio',
    dono: null,
    terminaHa: 9,
    intencao: 'falar_com_pessoa',
    etiquetas: ['Orçamento'],
    transbordo: {
      gatilho: 'pedido_do_cliente',
      motivo: 'pedido_do_cliente',
      termo: 'falar com um vendedor',
    },
    aguardando: true,
    resumo: [
      'Otávio está montando a área de reparo da funilaria e quer 3 bancadas de 2 m e 2 armários.',
      'Já recebeu os preços do catálogo e o prazo de 15 dias úteis da bancada.',
      'Quer falar com um vendedor sobre medidas e condição para o conjunto.',
    ],
    falas: [
      ['cliente', 0, 'Olá, vocês têm bancada para funilaria?'],
      [
        'bot',
        8,
        'Oi, Otávio! Sou Lia, assistente virtual da Aurora Distribuidora. Temos a Bancada industrial 2 m, que suporta 800 kg, com tampo em aço e duas gavetas. Quantas você precisa?',
      ],
      ['cliente', 75, 'Umas 3, e 2 armários pra guardar ferramenta. Qual o valor?'],
      [
        'bot',
        9,
        'A Bancada industrial 2 m sai por R$ 2.460,00 a unidade, com prazo de 15 dias úteis. O Armário de aço com 4 prateleiras está por R$ 799,00. Quer que eu adiante o orçamento?',
      ],
      ['cliente', 110, 'Quero falar com um vendedor antes, tenho dúvida na medida'],
      ['bot', 6, 'Claro! Já avisei a equipe, e um vendedor continua com você por aqui.'],
    ],
  },
  {
    pessoa: 'edson',
    dono: 'bianca',
    terminaHa: 17,
    modo: 'autopilot',
    intencao: 'duvida',
    etiquetas: ['Contrato mensal'],
    resumo: [
      'Edson quer papel A4 todo mês para o escritório de contabilidade.',
      'Já sabe o preço da caixa e a entrega no dia seguinte na Grande São Paulo.',
      'Interessado no contrato mensal.',
    ],
    falas: [
      ['cliente', 0, 'Boa! Quanto tá a caixa de papel A4?'],
      [
        'bot',
        7,
        'Oi, Edson! Sou Lia, assistente virtual da Aurora Distribuidora. A caixa de papel A4 sai por R$ 279,00. Quantas caixas vocês usam por mês?',
      ],
      ['cliente', 44, 'Umas 12. Entrega rápido?'],
      [
        'bot',
        7,
        'Na Grande São Paulo a entrega é no dia seguinte. Para 12 caixas por mês vale o contrato mensal, com entrega programada. Quer saber como funciona?',
      ],
      ['cliente', 52, 'Quero sim. E dá pra pagar no boleto?'],
      [
        'bot',
        8,
        'Dá, sim: boleto para 28 dias, Pix ou cartão. No contrato mensal você escolhe o dia da entrega e pode mudar as quantidades até 3 dias antes. Que dia da semana fica melhor para vocês?',
      ],
      ['cliente', 38, 'Terça de manhã é ótimo'],
      [
        'bot',
        6,
        'Anotado: terça de manhã. Você também usa toner? Se quiser, incluo na mesma entrega.',
      ],
    ],
  },
  {
    pessoa: 'gustavo',
    dono: 'camila',
    terminaHa: 26,
    intencao: 'compra',
    etiquetas: ['Contrato mensal', 'Prioridade'],
    resumo: [
      'Gustavo aprovou a minuta do contrato anual de suprimentos com o financeiro.',
      'Pede a primeira entrega na segunda quinzena.',
      'Falta: enviar o contrato para assinatura.',
    ],
    falas: [
      ['camila', 0, 'Oi, Gustavo! Conseguiu ver a minuta do contrato com o financeiro?'],
      ['cliente', 1_900, 'Oi Camila, vimos sim. Aprovado do nosso lado'],
      [
        'cliente',
        25,
        'Pode mandar para assinatura? Queremos a primeira entrega na segunda quinzena',
      ],
    ],
    acao: {
      ferramenta: 'mover_etapa',
      entrada: { etapa: 'Fechamento' },
      resposta: 'Ótima notícia, Gustavo! Vou preparar o contrato para assinatura.',
    },
  },
  {
    pessoa: 'larissa',
    dono: 'bianca',
    terminaHa: 41,
    modo: 'autopilot',
    intencao: 'agendamento',
    etiquetas: ['Visita técnica'],
    resumo: [
      'Larissa está montando um estúdio de 70 m² com 6 pessoas.',
      'Quer a visita técnica para medir o espaço, de preferência quinta à tarde.',
    ],
    falas: [
      ['cliente', 0, 'Oi, vocês fazem o projeto do escritório também?'],
      [
        'bot',
        8,
        'Oi, Larissa! Sou Lia, assistente virtual da Aurora Distribuidora. Fazemos, sim: o Projeto de layout do escritório sai por R$ 980,00. Qual o tamanho do espaço e quantas pessoas vão trabalhar nele?',
      ],
      ['cliente', 66, 'Uns 70 m², somos em 6'],
      [
        'bot',
        7,
        'Ótimo tamanho para 6 estações com uma área de reunião. O primeiro passo é a visita técnica, para medir o espaço. Prefere de manhã ou à tarde?',
      ],
      ['cliente', 58, 'À tarde. Quinta dá?'],
      [
        'bot',
        7,
        'Quinta à tarde fica ótimo. Me confirma o endereço do estúdio para eu deixar reservado?',
      ],
      ['cliente', 49, 'Rua das Acácias, 120, sala 4, Pinheiros'],
      ['bot', 6, 'Recebido, Larissa. A Bianca confirma o horário com você por aqui ainda hoje.'],
    ],
  },
  {
    pessoa: 'wagner',
    dono: 'rafael',
    terminaHa: 58,
    intencao: 'orcamento',
    etiquetas: ['Orçamento'],
    transbordo: { gatilho: 'regra', motivo: 'pediu_orcamento' },
    resumo: [
      'Wagner precisa de 17 kits de EPI, todos com o logotipo da oficina.',
      'Vai enviar a arte e os tamanhos das botas.',
      'Falta: fechar o orçamento com o Rafael.',
    ],
    falas: [
      ['cliente', 0, 'Preciso de EPI para 17 funcionários, dá pra pôr o logo da oficina?'],
      [
        'bot',
        8,
        'Oi, Wagner! Sou Lia, assistente virtual da Aurora Distribuidora. Dá, sim! O Kit EPI completo sai por R$ 249,00, e o logotipo é opcional: + R$ 19,00 por kit. Para quando você precisa?',
      ],
      ['cliente', 81, 'Até o dia 10. Me faz um orçamento dos 17'],
      ['bot', 8, 'Pode deixar. Passei para o Rafael montar o orçamento dos 17 kits com logotipo.'],
      [
        'rafael',
        420,
        'Fala, Wagner! Rafael aqui. Me manda a arte do logo e a lista de tamanhos das botas que eu fecho o orçamento hoje.',
      ],
      ['cliente', 260, 'Show, mando a lista depois do almoço'],
      ['rafael', 45, 'Fechado! Já deixei os kits separados para você.'],
    ],
  },
  {
    pessoa: 'ricardo',
    dono: 'camila',
    terminaHa: 74,
    intencao: 'reclamacao',
    etiquetas: ['Pós-venda', 'Prioridade'],
    transbordo: { gatilho: 'regra', motivo: 'assunto_do_dono', termo: 'reclamação' },
    resumo: [
      'Duas caixas de luvas chegaram com tamanho trocado (M no lugar de G).',
      'Ricardo pede a troca antes do turno de segunda.',
      'Falta: confirmar a data da coleta e da nova entrega.',
    ],
    falas: [
      ['cliente', 0, 'Bom, tenho uma reclamação: duas caixas de luvas vieram M e eu pedi G'],
      [
        'bot',
        7,
        'Sinto muito pelo transtorno, Ricardo. Já chamei a Camila para resolver a troca com você.',
      ],
      [
        'camila',
        310,
        'Oi, Ricardo! Desculpe pela troca. Já separei as duas caixas no tamanho G, e a entrega sai amanhã de manhã. O motorista recolhe as outras.',
      ],
      [
        'nota:camila',
        60,
        'Conferir o tamanho na separação: foi a segunda troca de luvas este mês.',
      ],
      ['cliente', 130, 'Resolveu rápido, obrigado. Pode entregar na doca 3'],
      ['camila', 38, 'Doca 3 anotada. Aviso você quando sair para entrega.'],
    ],
  },
  {
    pessoa: 'fernanda',
    dono: 'camila',
    terminaHa: 96,
    intencao: 'suporte',
    etiquetas: ['Entrega'],
    resumo: [
      'Fernanda confirma a entrega das 60 estações em dois andares.',
      'O prédio só libera o elevador de carga das 8h às 11h.',
    ],
    falas: [
      ['cliente', 0, 'Camila, o prédio só libera o elevador de carga das 8h às 11h'],
      [
        'camila',
        240,
        'Perfeito, Fernanda. Coloco a primeira carga às 8h, e a equipe de montagem sobe junto.',
      ],
      ['cliente', 75, 'Ótimo. São 30 estações por andar, tá?'],
      [
        'camila',
        52,
        'Isso, 30 em cada. Envio o cronograma com os nomes da equipe para a portaria.',
      ],
    ],
  },
  {
    pessoa: 'simone',
    dono: 'camila',
    terminaHa: 190,
    adiadaAte: { dias: 1, hora: '09:00' },
    intencao: 'orcamento',
    etiquetas: ['Orçamento'],
    resumo: [
      'Simone precisa repor o material de limpeza do hotel para a alta temporada.',
      'Vai passar as quantidades amanhã, depois do inventário.',
    ],
    falas: [
      ['cliente', 0, 'Oi! A alta temporada tá chegando, preciso repor o material de limpeza'],
      [
        'bot',
        8,
        'Oi, Simone! Sou Lia, assistente virtual da Aurora Distribuidora. O Kit limpeza profissional sai por R$ 349,00. Você já sabe quantos quartos vão estar abertos?',
      ],
      ['cliente', 120, '64. Mas só fecho as quantidades amanhã, depois do inventário'],
      [
        'camila',
        380,
        'Oi, Simone! Camila aqui. Sem problema, te chamo amanhã às 9h para fecharmos a lista.',
      ],
      ['cliente', 90, 'Combinado!'],
    ],
  },
  {
    pessoa: 'tatiane',
    dono: 'bianca',
    terminaHa: 235,
    situacao: 'pendente',
    intencao: 'compra',
    etiquetas: ['Orçamento'],
    resumo: [
      'Tatiane aprovou o mobiliário das 3 filiais.',
      'Falta: receber os endereços e o CNPJ de cada filial para faturar.',
    ],
    falas: [
      [
        'bianca',
        0,
        'Oi, Tatiane! Para faturar por filial, preciso do CNPJ e do endereço de cada uma.',
      ],
      ['cliente', 640, 'Vou pedir para o administrativo e te mando'],
      ['bianca', 35, 'Obrigada! Assim que chegar, já programo as três entregas.'],
    ],
  },
  {
    pessoa: 'vanessa',
    dono: 'camila',
    terminaHa: 320,
    modo: 'autopilot',
    resolvida: true,
    nota: 5,
    intencao: 'duvida',
    etiquetas: ['Entrega'],
    resumo: [
      'Vanessa perguntou o horário de entrega na padaria e a forma de pagamento.',
      'Tudo respondido pelo assistente.',
    ],
    falas: [
      ['cliente', 0, 'oi, vcs entregam antes das 10h? de manhã a padaria enche'],
      [
        'bot',
        8,
        'Oi, Vanessa! Sou Lia, assistente virtual da Aurora Distribuidora. Entregamos, sim: a primeira rota sai às 8h. Quer deixar esse horário fixo para a padaria?',
      ],
      ['cliente', 40, 'quero! e pago no pix?'],
      [
        'bot',
        7,
        'Pode ser no Pix, no boleto para 28 dias ou no cartão. Deixei a primeira rota da manhã como preferência.',
      ],
      ['cliente', 30, 'show, obrigada'],
      ['bot', 6, 'Eu que agradeço, Vanessa! Boa semana na padaria.'],
    ],
  },
  {
    pessoa: 'roberto',
    dono: 'rafael',
    terminaHa: 410,
    intencao: 'suporte',
    etiquetas: ['Pós-venda', 'Entrega'],
    resumo: [
      'Roberto quer confirmar a montagem da cabine e das bancadas de pintura.',
      'Montagem combinada para a próxima terça, às 8h.',
    ],
    falas: [
      ['cliente', 0, 'Rafael, a montagem das bancadas ficou para que dia?'],
      [
        'rafael',
        300,
        'Fala, Roberto! Terça, às 8h. A equipe leva o dia todo, então já deixa o espaço livre.',
      ],
      ['cliente', 85, 'Beleza, vou liberar o box na segunda à noite'],
      ['rafael', 40, 'Perfeito. Terça cedo eu passo aí também.'],
    ],
  },
  {
    pessoa: 'thiago',
    dono: 'camila',
    ontemAs: '16:20',
    resolvida: true,
    nota: 5,
    intencao: 'orcamento',
    etiquetas: ['Orçamento'],
    transbordo: { gatilho: 'regra', motivo: 'precisa_de_especialista' },
    resumo: [
      'Thiago pediu EPIs para 120 pessoas na obra da Vila Nova.',
      'Camila enviou a lista por função e combinou a visita à obra.',
    ],
    falas: [
      [
        'cliente',
        0,
        'Preciso equipar 120 pessoas numa obra. Vocês conferem os certificados dos EPIs?',
      ],
      [
        'bot',
        9,
        'Oi, Thiago! Sou Lia, assistente virtual da Aurora Distribuidora. Todo EPI sai com o certificado de aprovação. Para 120 pessoas, chamei a Camila, que monta a lista por função com você.',
      ],
      [
        'camila',
        280,
        'Oi, Thiago! Me diz as funções da obra que eu já devolvo a lista com os EPIs de cada uma.',
      ],
      ['cliente', 420, 'Pedreiro, eletricista, armador e pintura'],
      [
        'camila',
        610,
        'Lista enviada para o seu e-mail. Na quarta eu passo na obra para conferir os tamanhos.',
      ],
      ['cliente', 70, 'Excelente atendimento, obrigado!'],
    ],
  },
  {
    pessoa: 'monica',
    dono: 'camila',
    ontemAs: '11:35',
    modo: 'autopilot',
    resolvida: true,
    intencao: 'duvida',
    etiquetas: ['Entrega'],
    resumo: ['Mônica perguntou sobre entrega em evento no sábado.', 'Respondido pelo assistente.'],
    falas: [
      ['cliente', 0, 'Vocês entregam no sábado? Tenho um evento'],
      [
        'bot',
        8,
        'Oi, Mônica! Sou Lia, assistente virtual da Aurora Distribuidora. Aos sábados entregamos das 8h às 12h na Grande São Paulo. Em qual bairro é o evento?',
      ],
      ['cliente', 95, 'Barra Funda. Perfeito então, vou fechar com a Camila'],
      ['bot', 7, 'Ótimo! Barra Funda está na rota de sábado. Bom evento!'],
    ],
  },
];

/** Todas as falas do cliente até a IA reconhecer a conversa pela primeira. */
export const resumoDaConversa = (texto) =>
  CONVERSAS.find(({ falas }) =>
    falas.some(([quem, , fala]) => quem === 'cliente' && texto.includes(fala)),
  )?.resumo ?? null;
