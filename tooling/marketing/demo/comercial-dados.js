/**
 * @file Clientes antigos, negócios e atividades fictícios da parte comercial. Telefones seguem na
 * faixa (11) 90000-01xx, depois dos de `crm-dados.js`, e os e-mails em `exemplo.com.br`.
 */

const comCampos = (campos, valores) =>
  Object.fromEntries(campos.map((campo, indice) => [campo, valores[indice]]));

/** O que a lista de motivos diz quando um negócio se perde: nomes que explicam sozinhos. */
export const MOTIVOS = Object.freeze({
  orcamento: 'Preço acima do orçamento',
  escolheu_concorrente: 'Fechou com o concorrente',
  baixo_interesse: 'Parou de responder',
  produto_incompativel: 'Não temos o produto',
  ciclo_longo: 'Adiou a compra',
});

export const MOTIVOS_NOVOS = ['Prazo de entrega longo', 'Frete caro para a região'];

const CLIENTE = [
  ...['chave', 'nome', 'empresa', 'cargo', 'cidade', 'origem', 'etiquetas'],
  ...['responsavel', 'segmento', 'funcionarios', 'conversouHa'],
];
const COMPRA = ['titulo', 'valor', 'meses', 'diaDoMes', 'motivo'];

/**
 * Um cliente por linha: os campos de `CLIENTE` e depois os negócios, com os de `COMPRA`. `meses` é
 * quantos meses atrás fechou; com `motivo`, foi perdido (o nome do motivo, como na lista).
 */
export const CLIENTES_ANTIGOS = [
  [
    ...['adriano', 'Adriano Vieira', 'Vieira Autopeças', 'Proprietário', 'Guarulhos'],
    ...['indicacao', ['Oficina', 'Recorrente'], 'rafael', 'Oficina mecânica', 32, 8],
    ['Bancadas e carrinhos da oficina', 38400, 5, 2],
    ['Prateleiras do estoque novo', 14380, 3, 22],
  ],
  [
    ...['claudia', 'Cláudia Rezende', 'Rezende Contábil', 'Sócia', 'São Paulo'],
    ...['organico', ['Escritório'], 'bianca', 'Escritório', 18, 21],
    ['Cadeiras para 18 pessoas', 24900, 5, 9],
  ],
  [
    ...['evandro', 'Evandro Lacerda', 'Lacerda Diesel', 'Gerente', 'Jundiaí'],
    ...['whatsapp', ['Oficina'], 'rafael', 'Oficina mecânica', 14, 35],
    ['Jogos de ferramentas para 5 boxes', 17250, 5, 15],
  ],
  [
    ...['silvia', 'Sílvia Amorim', 'Amorim Pediatria', 'Administradora', 'Santos'],
    ...['instagram', ['Escritório', 'Limpeza'], 'bianca', 'Saúde', 11, 18],
    ['Recepção infantil', 12680, 5, 21],
    ['Material de limpeza do semestre', 8940, 4, 19],
  ],
  [
    ...['joana', 'Joana Peixoto', 'Peixoto Eventos', 'Produtora', 'São Paulo'],
    ...['whatsapp', ['Limpeza'], 'camila', 'Serviços', 9, 40],
    ['Descartáveis para três eventos', 9850, 5, 27],
  ],
  [
    ...['otto', 'Otto Meirelles', 'Meirelles Engenharia', 'Diretor', 'Campinas'],
    ...['evento', ['Obra', 'Recorrente'], 'camila', 'Construção', 72, 10],
    ['EPIs para a obra do anel viário', 41300, 4, 3],
    ['Reposição de EPIs', 21500, 2, 8],
  ],
  [
    ...['lucia', 'Lúcia Galvão', 'Colégio Novo Saber', 'Compras', 'Osasco'],
    ...['organico', ['Licitação'], 'camila', 'Educação', 64, 26],
    ['Papelaria do segundo semestre', 15900, 4, 7],
  ],
  [
    ...['renan', 'Renan Couto', 'Couto Usinagem', 'Compras', 'Diadema'],
    ...['trafego_pago', ['Indústria'], 'rafael', 'Indústria', 58, 14],
    ['Ferramentas e bancada de medição', 22480, 4, 12],
    ['Armários para o vestiário', 18640, 2, 16],
  ],
  [
    ...['isabel', 'Isabel Nogueira', 'Nogueira & Prado Arquitetura', 'Sócia', 'São Paulo'],
    ...['instagram', ['Escritório', 'VIP'], 'bianca', 'Escritório', 24, 6],
    ['Estações de trabalho do estúdio', 33700, 4, 25],
    ['Mobiliário para cliente em Moema', 34200, 1, 11],
  ],
  [
    ...['caio', 'Caio Bernardes', 'Bernardes Transportes', 'Operações', 'Cajamar'],
    ...['indicacao', ['Indústria'], 'rafael', 'Logística', 120, 12],
    ['Uniformes e EPIs da frota', 36750, 3, 5],
    ['Troca dos armários de aço', 29600, 0, -9],
  ],
  [
    ...['marta', 'Marta Siqueira', 'Clínica Bem Cuidar', 'Administradora', 'Santo André'],
    ...['whatsapp', ['Escritório'], 'bianca', 'Saúde', 37, 15],
    ['Cadeiras e mesas do consultório', 27600, 3, 11],
  ],
  [
    ...['flavio', 'Flávio Dantas', 'Dantas Imóveis', 'Diretor', 'São Caetano do Sul'],
    ...['organico', ['Escritório'], 'bianca', 'Escritório', 21, 29],
    ['Escritório da nova filial', 19200, 3, 18],
  ],
  [
    ...['gilberto', 'Gilberto Ramos', 'Ramos Implementos', 'Gerente industrial', 'Limeira'],
    ...['evento', ['Indústria', 'VIP'], 'rafael', 'Indústria', 165, 9],
    ['Ferramental da linha 1', 43900, 2, 2],
  ],
  [
    ...['debora', 'Débora Pimentel', 'Pimentel Advocacia', 'Sócia', 'São Paulo'],
    ...['indicacao', ['Escritório'], 'bianca', 'Escritório', 16, 17],
    ['Sala de reunião e biblioteca', 16350, 2, 21],
  ],
  [
    ...['wilson', 'Wilson Barros', 'Barros Borracharia', 'Proprietário', 'Mauá'],
    ...['trafego_pago', ['Oficina'], 'rafael', 'Oficina mecânica', 7, 33],
    ['Macacos e bancada compacta', 9780, 2, 27],
  ],
  [
    ...['heloisa', 'Heloísa Duarte', 'Hotel Vale Verde', 'Governança', 'Atibaia'],
    ...['organico', ['Limpeza', 'Recorrente'], 'camila', 'Hotelaria', 95, 5],
    ['Limpeza e enxoval, contrato anual', 57400, 1, 5],
  ],
  [
    ...['bruno', 'Bruno Sá', 'Sá Construtora', 'Engenheiro', 'Sorocaba'],
    ...['indicacao', ['Obra'], 'camila', 'Construção', 48, 11],
    ['EPIs para 48 pessoas', 23850, 1, 18],
  ],
  [
    ...['talita', 'Talita Gomes', 'Gomes Estética', 'Proprietária', 'Barueri'],
    ...['instagram', ['Escritório'], 'bianca', 'Saúde', 12, 4],
    ['Recepção e duas salas', 11760, 1, 24],
    ['Mobiliário da segunda unidade', 26450, 0, -7],
  ],
  // Perdidos
  [
    ...['arnaldo', 'Arnaldo Freitas', 'Freitas Refrigeração', 'Sócio', 'Bauru'],
    ...['trafego_pago', ['Oficina'], 'rafael', 'Serviços', 19, 150],
    ['Ferramentas para as equipes de campo', 21900, 5, 12, 'Frete caro para a região'],
  ],
  [
    ...['yara', 'Yara Mendes', 'Mendes Coworking', 'Gestora', 'São Paulo'],
    ...['instagram', ['Escritório'], 'camila', 'Escritório', 30, 140],
    ['30 estações de trabalho', 52600, 5, 23, 'Prazo de entrega longo'],
  ],
  [
    ...['celso', 'Celso Aguiar', 'Aguiar Plásticos', 'Compras', 'Diadema'],
    ...['evento', ['Indústria'], 'rafael', 'Indústria', 84, 120],
    ['Uniformes da produção', 27300, 4, 10, 'Fechou com o concorrente'],
  ],
  [
    ...['noemi', 'Noemi Sales', 'Sales Turismo', 'Administradora', 'Santos'],
    ...['whatsapp', ['Escritório'], 'bianca', 'Serviços', 13, 112],
    ['Cadeiras para a agência', 10400, 4, 26, 'Preço acima do orçamento'],
  ],
  [
    ...['raul', 'Raul Fagundes', 'Fagundes Caldeiraria', 'Gerente', 'Cubatão'],
    ...['organico', ['Indústria'], 'camila', 'Indústria', 66, 90],
    ['EPIs para altas temperaturas', 31800, 3, 16, 'Não temos o produto'],
  ],
  [
    ...['ines', 'Inês Portela', 'Escola Raio de Sol', 'Diretora', 'Cotia'],
    ...['indicacao', ['Licitação'], 'bianca', 'Educação', 28, 70],
    ['Mobiliário infantil', 18700, 2, 14, 'Adiou a compra'],
  ],
].map((linha) => ({
  ...comCampos(CLIENTE, linha),
  compras: linha.slice(CLIENTE.length).map((compra) => comCampos(COMPRA, compra)),
}));

/**
 * Negócios abertos de quem já é cliente: `meses` e `diaDoMes` da previsão à frente, só `dias` para
 * os atrasados e nada para os sem previsão.
 */
export const NEGOCIOS_ABERTOS = [
  ['daniela', 'Contrato mensal de papelaria', 'proposta', 14400, { dias: -9 }],
  ['priscila', 'Caixas personalizadas', 'novo', 17300, null],
  ['cristina', 'Ampliação do segundo andar', 'qualificado', 64500, null],
  [
    'henrique',
    'Mobiliário da filial de Campinas',
    'qualificado',
    38600,
    { meses: 2, diaDoMes: 17 },
  ],
  ['marcelo', 'Elevador para o quarto box', 'qualificado', 58700, { meses: 3, diaDoMes: 12 }],
  ['sandra', 'EPIs e uniformes de inverno', 'proposta', 72300, { meses: 3, diaDoMes: 24 }],
  ['sergio', 'EPIs para a obra de Santos', 'qualificado', 49800, { meses: 4, diaDoMes: 8 }],
  ['roberto', 'Exaustão da cabine de pintura', 'novo', 31900, { meses: 4, diaDoMes: 22 }],
].map(([pessoa, titulo, etapa, valor, previsao]) => ({ pessoa, titulo, etapa, valor, previsao }));

/** Leads parados: dias desde a última conversa. Todos já existiam antes disso. */
export const ESFRIANDO = Object.freeze({ fabio: 13, cesar: 14, leandro: 17, carolina: 12 });

/** `dias` contados de hoje; a hora é a de São Paulo. Quem registra é o responsável pela pessoa. */
export const TAREFAS = [
  ['ricardo', 'ligacao', 'Confirmar a grade de tamanhos dos uniformes', 0, '10:00'],
  ['monica', 'whatsapp', 'Enviar a tabela de descartáveis', 0, '14:30'],
  ['fernanda', 'reuniao', 'Assinatura do contrato', 0, '16:00'],
  ['gustavo', 'ligacao', 'Fechar a condição de pagamento', 0, '17:30'],
  ['patricia', 'email', 'Mandar a lista de papelaria revisada', -2, '09:30'],
  ['thiago', 'visita', 'Medir os pontos de entrega da obra', 1, '09:00'],
  ['aline', 'ligacao', 'Retomar o pedido das 8 lojas', 4, '11:00'],
  ['vanessa', 'whatsapp', 'Combinar a entrega semanal', 6, '15:00'],

  ['wagner', 'ligacao', 'Confirmar os tamanhos das botinas', 0, '09:30'],
  ['paulo', 'visita', 'Medir a oficina para as bancadas', 0, '15:00'],
  ['rodrigo', 'ligacao', 'Confirmar o pedido do trimestre', 0, '17:00'],
  ['mauricio', 'ligacao', 'Tentar de novo a parada de manutenção', -3, '10:00'],
  ['andre', 'whatsapp', 'Cobrar o retorno do contrato', -1, '16:30'],
  ['otavio', 'visita', 'Mostrar o carrinho de 7 gavetas', 4, '10:30'],
  ['douglas', 'reuniao', 'Apresentar os kits por equipe', 5, '14:00'],
  ['igor', 'email', 'Enviar a ficha técnica do elevador', 7, '11:30'],

  ['beatriz', 'reuniao', 'Aprovar o layout da recepção', 0, '11:00'],
  ['marina', 'ligacao', 'Revisar o orçamento das 40 cadeiras', 0, '15:30'],
  ['tatiane', 'whatsapp', 'Combinar a ordem das filiais', 0, '16:45'],
  ['regina', 'ligacao', 'Perguntar se a reposição voltou à pauta', -2, '14:00'],
  ['juliana', 'visita', 'Levar amostras de tecido', 1, '10:00'],
  ['renata', 'reuniao', 'Escolher o modelo das estações', 5, '16:00'],
  ['larissa', 'whatsapp', 'Enviar fotos do showroom', 6, '09:30'],
].map((valores) => comCampos(['pessoa', 'tipo', 'titulo', 'dias', 'hora'], valores));

/** O caminho completo de três negócios grandes: `ha` é há quantos dias aconteceu. */
export const HISTORIAS = {
  ricardo: [
    [
      25,
      '10:15',
      'ligacao',
      'Primeira conversa',
      'Troca de fornecedor em janeiro. 210 pessoas em três turnos.',
    ],
    [
      21,
      '14:00',
      'visita',
      'Visita ao centro de distribuição',
      'Conferimos os setores e os tamanhos com o encarregado.',
    ],
    [
      16,
      '11:30',
      'email',
      'Envio das fichas técnicas',
      'Capacete, luva e botina com os certificados.',
    ],
    [
      12,
      '09:45',
      'reuniao',
      'Apresentação da proposta',
      'Gostou do kit por pessoa. Pediu desconto pelo volume.',
    ],
    [
      6,
      '16:20',
      'whatsapp',
      'Nova versão do orçamento',
      'Desconto de 10% nos kits, com entrega em dois turnos.',
    ],
    [
      1,
      '15:10',
      'ligacao',
      'Retorno do Ricardo',
      'Diretoria aprovou o valor. Falta a grade de tamanhos.',
    ],
  ],
  gustavo: [
    [
      37,
      '09:30',
      'reuniao',
      'Conversa na feira',
      'Quer juntar papelaria, limpeza e EPIs num contrato só.',
    ],
    [
      31,
      '10:00',
      'visita',
      'Levantamento nas duas garagens',
      'Consumo mensal medido com o almoxarifado.',
    ],
    [
      24,
      '15:15',
      'email',
      'Resumo do consumo',
      'Média de R$ 10.500 por mês nos últimos seis meses.',
    ],
    [
      17,
      '11:00',
      'reuniao',
      'Proposta do contrato anual',
      'Preço fixo por 12 meses e entrega quinzenal.',
    ],
    [9, '14:40', 'ligacao', 'Ajuste de prazo', 'Pediu 30 e 60 dias. Vamos avaliar com o Marcos.'],
    [3, '16:00', 'whatsapp', 'Minuta do contrato', 'Enviada para o jurídico da Leal.'],
  ],
  fernanda: [
    [
      43,
      '11:20',
      'ligacao',
      'Primeira conversa',
      'Rios Coworking abre o terceiro andar em janeiro.',
    ],
    [
      38,
      '09:00',
      'visita',
      'Medição do andar',
      '420 m², com 60 posições e quatro salas de reunião.',
    ],
    [32, '16:30', 'email', 'Planta com o layout', 'Duas opções de disposição das mesas.'],
    [26, '10:00', 'reuniao', 'Visita ao showroom', 'Escolheu a estação de 1,40 m com gaveteiro.'],
    [
      15,
      '14:15',
      'reuniao',
      'Apresentação do orçamento',
      'Sem mudanças nos itens. Pediu entrega em duas viagens.',
    ],
    [
      4,
      '17:05',
      'whatsapp',
      'Orçamento aceito',
      'Fernanda confirmou. Falta só assinar o contrato.',
    ],
  ],
};

/** Orçamentos com o total igual ao valor do negócio. Preços em centavos. */
export const ORCAMENTOS = {
  rascunho: {
    pessoa: 'marina',
    criadoHa: 1,
    itens: [
      { codigo: 'CAD-101', quantidade: 40, descontoPercentual: 5 },
      { codigo: 'SRV-001', quantidade: 2, precoUnitarioCentavos: 120900 },
    ],
    observacoes: 'Entrega em duas etapas, com montagem no segundo andar.',
  },
  enviado: {
    pessoa: 'ricardo',
    criadoHa: 12,
    versaoHa: 6,
    itens: [
      { codigo: 'EPI-010', quantidade: 210 },
      { nome: 'Uniforme completo, calça e camisa', quantidade: 210, precoUnitarioCentavos: 18900 },
      { nome: 'Entrega em dois turnos', quantidade: 1, precoUnitarioCentavos: 164900 },
    ],
    novosDescontos: { 'EPI-010': 10 },
    observacoes: 'Pagamento em 30 e 60 dias. Troca de tamanho sem custo por 15 dias.',
  },
  aceito: {
    pessoa: 'fernanda',
    criadoHa: 15,
    aceitoHa: 4,
    itens: [
      { codigo: 'MES-140', quantidade: 60 },
      { nome: 'Gaveteiro volante com 3 gavetas', quantidade: 60, precoUnitarioCentavos: 48900 },
      { nome: 'Painel divisor de mesa', quantidade: 20, precoUnitarioCentavos: 33700 },
      { codigo: 'SRV-002', quantidade: 1 },
      { codigo: 'SRV-001', quantidade: 10, precoUnitarioCentavos: 35000 },
    ],
    observacoes: 'Montagem inclusa. Garantia de 5 anos nas estações.',
  },
};
