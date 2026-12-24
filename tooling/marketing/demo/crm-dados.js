/**
 * @file Pessoas, negócios e catálogo fictícios da demonstração. Telefones na faixa (11) 90000-01xx e
 * e-mails em `exemplo.com.br`: nada aqui é de alguém de verdade.
 */

const PESSOA = [
  ...['chave', 'nome', 'empresa', 'cargo', 'cidade', 'uf', 'origem', 'etiquetas'],
  ...['responsavel', 'segmento', 'funcionarios', 'criadaHa', 'conversouHa'],
];
const NEGOCIO = ['titulo', 'etapa', 'valor', 'previsao', 'fechouHa', 'motivo'];

const comCampos = (campos, valores) =>
  Object.fromEntries(campos.map((campo, indice) => [campo, valores[indice]]));

/**
 * Uma linha por pessoa: os campos de `PESSOA` e depois o negócio dela, com os de `NEGOCIO`.
 * `criadaHa`, `conversouHa`, `previsao` e `fechouHa` são dias contados de hoje.
 */
export const PESSOAS = [
  // Novo contato
  [
    ...['helena', 'Helena Martins', 'Clínica Vida Plena', 'Administradora', 'São Paulo', 'SP'],
    ...['whatsapp', ['Escritório'], 'camila', 'Saúde', 38, 0, 0],
    ['Cadeiras ergonômicas para a recepção', 'novo', 8900, 34],
  ],
  [
    ...['otavio', 'Otávio Ferraz', 'Ferraz Funilaria', 'Proprietário', 'Guarulhos', 'SP'],
    ...['trafego_pago', ['Oficina'], 'rafael', 'Oficina mecânica', 12, 1, 0],
    ['Bancadas e armários de ferramentas', 'novo', 14600, 41],
  ],
  [
    ...['larissa', 'Larissa Campos', 'Estúdio Trama', 'Sócia', 'Campinas', 'SP'],
    ...['instagram', ['Escritório'], 'bianca', 'Escritório', 9, 1, 1],
    ['Mobiliário para o novo estúdio', 'novo', 11200, 48],
  ],
  [
    ...['wagner', 'Wagner Siqueira', 'Auto Center Siqueira', 'Gerente', 'Osasco', 'SP'],
    ...['whatsapp', ['Oficina'], 'rafael', 'Oficina mecânica', 17, 2, 0],
    ['Kit de EPIs para 17 pessoas', 'novo', 4350, 20],
  ],
  [
    ...['patricia', 'Patrícia Lemos', 'Colégio Horizonte', 'Compras', 'Sorocaba', 'SP'],
    ...['organico', ['Licitação'], 'camila', 'Educação', 120, 6, 5],
    ['Papelaria do primeiro semestre', 'novo', 23800, 37],
  ],
  [
    ...['edson', 'Edson Barreto', 'Barreto Contabilidade', 'Diretor', 'Jundiaí', 'SP'],
    ...['indicacao', ['Escritório'], 'bianca', 'Escritório', 22, 0, 0],
    ['Toner e papel, contrato mensal', 'novo', 6400, 28],
  ],
  [
    ...['simone', 'Simone Azevedo', 'Hotel Serra Azul', 'Governança', 'Campos do Jordão', 'SP'],
    ...['trafego_pago', ['Limpeza'], 'camila', 'Hotelaria', 64, 1, 1],
    ['Material de limpeza da alta temporada', 'novo', 9700, 16],
  ],
  // Qualificação
  [
    ...['thiago', 'Thiago Moura', 'Moura Engenharia', 'Engenheiro', 'São Paulo', 'SP'],
    ...['indicacao', ['Obra'], 'camila', 'Construção', 85, 9, 1],
    ['EPIs para a obra da Vila Nova', 'qualificado', 31500, 30],
  ],
  [
    ...['renata', 'Renata Queiroz', 'Queiroz Advocacia', 'Sócia', 'Santos', 'SP'],
    ...['organico', ['Escritório', 'Recorrente'], 'bianca', 'Escritório', 31, 12, 2],
    ['Troca das estações de trabalho', 'qualificado', 42800, 45],
  ],
  [
    ...['fabio', 'Fábio Nogueira', 'Nogueira Usinagem', 'Compras', 'Diadema', 'SP'],
    ...['evento', ['Indústria'], 'rafael', 'Indústria', 96, 15, 9],
    ['Ferramentas de corte para o ano', 'qualificado', 56200, 62],
  ],
  [
    ...['vanessa', 'Vanessa Teles', 'Padaria Bom Trigo', 'Proprietária', 'Barueri', 'SP'],
    ...['whatsapp', ['Limpeza'], 'camila', 'Varejo', 24, 8, 1],
    ['Descartáveis e limpeza', 'qualificado', 5600, 14],
  ],
  [
    ...['igor', 'Igor Sampaio', 'Sampaio Pneus', 'Gerente', 'Ribeirão Preto', 'SP'],
    ...['trafego_pago', ['Oficina'], 'rafael', 'Oficina mecânica', 28, 11, 3],
    ['Elevador e macacos hidráulicos', 'qualificado', 38900, 52],
  ],
  [
    ...['marina', 'Marina Couto', 'Coworking Ponto 8', 'Gestora', 'São Paulo', 'SP'],
    ...['instagram', ['Escritório', 'VIP'], 'bianca', 'Escritório', 45, 10, 0],
    ['40 cadeiras para o segundo andar', 'qualificado', 47600, 26],
  ],
  // Proposta enviada
  [
    ...['ricardo', 'Ricardo Amaral', 'Amaral Logística', 'Diretor de operações', 'Cajamar', 'SP'],
    ...['indicacao', ['Indústria', 'VIP'], 'camila', 'Logística', 210, 26, 1],
    ['Uniformes e EPIs do centro de distribuição', 'proposta', 88400, 18],
  ],
  [
    ...['juliana', 'Juliana Prates', 'Prates Arquitetura', 'Arquiteta', 'São Paulo', 'SP'],
    ...['instagram', ['Escritório'], 'bianca', 'Escritório', 14, 18, 2],
    ['Mobiliário do escritório novo', 'proposta', 36700, 22],
  ],
  [
    ...['cesar', 'César Pinheiro', 'Retífica Pinheiro', 'Proprietário', 'Mauá', 'SP'],
    ...['whatsapp', ['Oficina'], 'rafael', 'Oficina mecânica', 19, 20, 12],
    ['Bancada industrial sob medida', 'proposta', 18900, 9],
  ],
  [
    ...['aline', 'Aline Bastos', 'Rede Farma Bastos', 'Compras', 'Piracicaba', 'SP'],
    ...['organico', ['Recorrente'], 'camila', 'Saúde', 160, 24, 3],
    ['Papelaria das 8 lojas', 'proposta', 29400, 12],
  ],
  [
    ...['douglas', 'Douglas Freire', 'Freire Climatização', 'Sócio', 'São Bernardo do Campo', 'SP'],
    ...['trafego_pago', ['Oficina'], 'rafael', 'Serviços', 33, 16, 4],
    ['Kits de ferramentas para as equipes', 'proposta', 21300, 25],
  ],
  [
    ...['carolina', 'Carolina Duarte', 'Escola Pequeno Mundo', 'Diretora', 'Cotia', 'SP'],
    ...['indicacao', ['Licitação'], 'bianca', 'Educação', 52, 22, 6],
    ['Volta às aulas: material completo', 'proposta', 33100, 19],
  ],
  // Negociação
  [
    ...['gustavo', 'Gustavo Leal', 'Leal Transportes', 'Diretor', 'Itapevi', 'SP'],
    ...['evento', ['Indústria', 'VIP'], 'camila', 'Logística', 340, 38, 0],
    ['Contrato anual de suprimentos', 'negociacao', 126000, 13],
  ],
  [
    ...['beatriz', 'Beatriz Fontes', 'Fontes Odontologia', 'Administradora', 'São Paulo', 'SP'],
    ...['whatsapp', ['Escritório'], 'bianca', 'Saúde', 27, 29, 2],
    ['Recepção e sala de espera', 'negociacao', 24500, 8],
  ],
  [
    ...['leandro', 'Leandro Vidal', 'Vidal Implementos', 'Compras', 'Limeira', 'SP'],
    ...['organico', ['Indústria'], 'rafael', 'Indústria', 140, 33, 10],
    ['Ferramental da linha 3', 'negociacao', 67800, -4],
  ],
  [
    ...['monica', 'Mônica Serrano', 'Serrano Eventos', 'Sócia', 'São Paulo', 'SP'],
    ...['instagram', ['Limpeza'], 'camila', 'Serviços', 18, 21, 1],
    ['Descartáveis para a temporada', 'negociacao', 12700, 6],
  ],
  [
    ...['paulo', 'Paulo Henrique Dias', 'Dias & Filhos Mecânica', 'Proprietário', 'Suzano', 'SP'],
    ...['indicacao', ['Oficina', 'Recorrente'], 'rafael', 'Oficina mecânica', 21, 30, 3],
    ['Reforma da oficina: bancadas e armários', 'negociacao', 41900, 15],
  ],
  // Fechamento
  [
    ...['fernanda', 'Fernanda Rios', 'Rios Coworking', 'CEO', 'São Paulo', 'SP'],
    ...['indicacao', ['Escritório', 'VIP'], 'camila', 'Escritório', 60, 44, 0],
    ['60 estações de trabalho completas', 'fechamento', 97500, 5],
  ],
  [
    ...['rodrigo', 'Rodrigo Pacheco', 'Pacheco Metalúrgica', 'Gerente industrial', 'Betim', 'MG'],
    ...['evento', ['Indústria'], 'rafael', 'Indústria', 230, 47, 1],
    ['EPIs do primeiro trimestre', 'fechamento', 58300, 7],
  ],
  [
    ...['tatiane', 'Tatiane Moreira', 'Moreira Imóveis', 'Gerente', 'Santo André', 'SP'],
    ...['whatsapp', ['Escritório'], 'bianca', 'Escritório', 26, 35, 1],
    ['Mobiliário das 3 filiais', 'fechamento', 45200, 4],
  ],
  [
    ...['andre', 'André Vasques', 'Vasques Auto Peças', 'Proprietário', 'Taubaté', 'SP'],
    ...['trafego_pago', ['Oficina'], 'rafael', 'Oficina mecânica', 15, 31, 2],
    ['Prateleiras e estoque organizado', 'fechamento', 19800, -2],
  ],
  // Ganho
  [
    ...['cristina', 'Cristina Paiva', 'Paiva Contadores', 'Sócia', 'São Paulo', 'SP'],
    ...['indicacao', ['Escritório', 'Recorrente'], 'camila', 'Escritório', 42, 168, 4],
    ['Mobiliário da sede', 'ganho', 52300, -146, 146],
  ],
  [
    ...['marcelo', 'Marcelo Antunes', 'Antunes Retífica', 'Proprietário', 'Guarulhos', 'SP'],
    ...['whatsapp', ['Oficina', 'Recorrente'], 'rafael', 'Oficina mecânica', 23, 140, 6],
    ['Bancadas e ferramentas', 'ganho', 27900, -118, 117],
  ],
  [
    ...['sandra', 'Sandra Vilela', 'Vilela Têxtil', 'Compras', 'Americana', 'SP'],
    ...['evento', ['Indústria', 'VIP'], 'camila', 'Indústria', 310, 132, 8],
    ['EPIs e uniformes', 'ganho', 74600, -92, 95],
  ],
  [
    ...['henrique', 'Henrique Salles', 'Salles Consultoria', 'Diretor', 'São Paulo', 'SP'],
    ...['organico', ['Escritório'], 'bianca', 'Escritório', 35, 110, 11],
    ['Cadeiras e mesas', 'ganho', 31800, -70, 72],
  ],
  [
    ...['luciana', 'Luciana Brandão', 'Brandão Laboratórios', 'Administradora', 'Campinas', 'SP'],
    ...['indicacao', ['Limpeza', 'Recorrente'], 'camila', 'Saúde', 88, 96, 5],
    ['Limpeza e descartáveis, contrato anual', 'ganho', 46200, -58, 55],
  ],
  [
    ...['jorge', 'Jorge Meireles', 'Meireles Caminhões', 'Gerente', 'São José dos Campos', 'SP'],
    ...['trafego_pago', ['Oficina'], 'rafael', 'Oficina mecânica', 47, 80, 9],
    ['Ferramentas para 3 boxes', 'ganho', 39400, -38, 40],
  ],
  [
    ...['daniela', 'Daniela Furtado', 'Furtado Seguros', 'Sócia', 'Santos', 'SP'],
    ...['instagram', ['Escritório'], 'bianca', 'Escritório', 19, 62, 7],
    ['Escritório novo no centro', 'ganho', 22700, -26, 25],
  ],
  [
    ...['sergio', 'Sérgio Tavares', 'Tavares Construções', 'Engenheiro', 'São Paulo', 'SP'],
    ...['indicacao', ['Obra', 'VIP'], 'camila', 'Construção', 175, 58, 2],
    ['EPIs para duas obras', 'ganho', 68900, -14, 13],
  ],
  [
    ...['priscila', 'Priscila Neves', 'Neves Cosméticos', 'Operações', 'Barueri', 'SP'],
    ...['organico', ['Recorrente'], 'bianca', 'Varejo', 54, 49, 1],
    ['Papelaria e embalagens', 'ganho', 18600, -6, 6],
  ],
  [
    ...['roberto', 'Roberto Cunha', 'Cunha Funilaria', 'Proprietário', 'Osasco', 'SP'],
    ...['whatsapp', ['Oficina'], 'rafael', 'Oficina mecânica', 11, 40, 1],
    ['Cabine e bancadas de pintura', 'ganho', 34800, -3, 2],
  ],
  // Perdido
  [
    ...['alexandre', 'Alexandre Porto', 'Porto Investimentos', 'Diretor', 'São Paulo', 'SP'],
    ...['trafego_pago', ['Escritório'], 'bianca', 'Escritório', 40, 130, 98],
    ['Mobiliário executivo', 'perdido', 61000, -100, 102, 'orcamento'],
  ],
  [
    ...['eliane', 'Eliane Castro', 'Castro Papelaria', 'Proprietária', 'Sorocaba', 'SP'],
    ...['organico', ['Recorrente'], 'camila', 'Varejo', 8, 101, 71],
    ['Revenda de papelaria', 'perdido', 9800, -70, 74, 'produto_incompativel'],
  ],
  [
    ...['mauricio', 'Maurício Reis', 'Reis Caldeiraria', 'Compras', 'Cubatão', 'SP'],
    ...['evento', ['Indústria'], 'rafael', 'Indústria', 190, 88, 43],
    ['EPIs para parada de manutenção', 'perdido', 44700, -40, 46, 'escolheu_concorrente'],
  ],
  [
    ...['viviane', 'Viviane Macedo', 'Macedo Estética', 'Sócia', 'Campinas', 'SP'],
    ...['instagram', ['Limpeza'], 'camila', 'Saúde', 13, 60, 30],
    ['Descartáveis mensais', 'perdido', 7200, -28, 33, 'baixo_interesse'],
  ],
  [
    ...['nelson', 'Nelson Batista', 'Batista Molas', 'Gerente', 'Diadema', 'SP'],
    ...['trafego_pago', ['Oficina'], 'rafael', 'Oficina mecânica', 25, 52, 15],
    ['Prensa hidráulica', 'perdido', 26400, -12, 17, 'escolheu_concorrente'],
  ],
  [
    ...['regina', 'Regina Falcão', 'Falcão Turismo', 'Administradora', 'São Paulo', 'SP'],
    ...['whatsapp', ['Escritório'], 'bianca', 'Serviços', 16, 37, 9],
    ['Reposição de cadeiras', 'perdido', 8300, -8, 8, 'ciclo_longo'],
  ],
].map((linha) => {
  const pessoa = comCampos(PESSOA, linha);

  return { ...pessoa, negocio: comCampos(NEGOCIO, linha[PESSOA.length]) };
});

/** Compras seguintes de quem já é cliente: dão corpo aos meses passados e à recompra. */
export const NEGOCIOS_EXTRAS = [
  ['cristina', 'Reposição de toner e papel', 'ganho', 7800, -88, 86],
  ['cristina', 'Cadeiras para a sala de reunião', 'proposta', 13400, 21],
  ['marcelo', 'Reposição de ferramentas', 'ganho', 11600, -48, 47],
  ['sandra', 'Uniformes de inverno', 'ganho', 38200, -20, 19],
  ['luciana', 'Mobiliário da nova unidade', 'negociacao', 54800, 33],
  ['henrique', 'Papelaria personalizada', 'ganho', 6900, -10, 10],
  ['jorge', 'Quarto box da oficina', 'qualificado', 16800, 58],
].map(([pessoa, ...negocio]) => ({ pessoa, ...comCampos(NEGOCIO, negocio) }));

/** Preços em centavos. `composicao` e `prazo` mostram a ficha completa do item. */
export const CATALOGO = [
  {
    nome: 'Cadeira ergonômica Aurora Pro',
    codigo: 'CAD-101',
    categoria: 'Mobiliário',
    unidade: 'unidade',
    preco: 118900,
    descricaoCurta: 'Apoio lombar regulável, braço 3D e garantia de 5 anos.',
    composicao: [
      { nome: 'Montagem no local', inclusao: 'incluso' },
      { nome: 'Apoio de cabeça', inclusao: 'opcional', precoAdicionalCentavos: 14900 },
    ],
    prazo: { texto: '5 dias úteis', valor: 5, unidade: 'dias' },
  },
  {
    nome: 'Estação de trabalho 1,40 m',
    codigo: 'MES-140',
    categoria: 'Mobiliário',
    unidade: 'unidade',
    preco: 94900,
    descricaoCurta: 'Tampo em MDP de 25 mm com passagem para cabos.',
    prazo: { texto: '10 dias úteis', valor: 10, unidade: 'dias' },
  },
  {
    nome: 'Armário de aço com 4 prateleiras',
    codigo: 'ARM-004',
    categoria: 'Mobiliário',
    unidade: 'unidade',
    preco: 87900,
    precoEspecial: 79900,
    descricaoCurta: 'Chapa 24, com chave, até 40 kg por prateleira.',
  },
  {
    nome: 'Bancada industrial 2 m',
    codigo: 'BAN-200',
    categoria: 'Oficina',
    unidade: 'unidade',
    preco: 246000,
    descricaoCurta: 'Suporta 800 kg, tampo em aço e duas gavetas.',
    prazo: { texto: '15 dias úteis', valor: 15, unidade: 'dias' },
  },
  {
    nome: 'Jogo de ferramentas 129 peças',
    codigo: 'FER-129',
    categoria: 'Oficina',
    unidade: 'jogo',
    preco: 68900,
    descricaoCurta: 'Cromo-vanádio, com maleta organizadora.',
  },
  {
    nome: 'Carrinho de ferramentas 7 gavetas',
    codigo: 'FER-700',
    categoria: 'Oficina',
    unidade: 'unidade',
    preco: 189900,
    descricaoCurta: 'Rodízios com trava e gavetas com trilho telescópico.',
  },
  {
    nome: 'Kit EPI completo',
    codigo: 'EPI-010',
    categoria: 'Segurança',
    unidade: 'kit',
    preco: 24900,
    descricaoCurta: 'Capacete, óculos, luva, protetor auricular e botina.',
    composicao: [
      { nome: 'Capacete, óculos, luva e protetor', inclusao: 'incluso' },
      { nome: 'Botina de segurança', inclusao: 'incluso' },
      { nome: 'Logotipo da empresa', inclusao: 'opcional', precoAdicionalCentavos: 1900 },
    ],
  },
  {
    nome: 'Papel A4 75 g, caixa com 10 resmas',
    codigo: 'PAP-075',
    categoria: 'Papelaria',
    unidade: 'caixa',
    preco: 27900,
    descricaoCurta: 'Entrega no dia seguinte na Grande São Paulo.',
  },
  {
    nome: 'Kit limpeza profissional',
    codigo: 'LIM-050',
    categoria: 'Limpeza',
    unidade: 'kit',
    preco: 34900,
    descricaoCurta: 'Rende um mês para um escritório de até 30 pessoas.',
  },
  {
    nome: 'Entrega e montagem',
    codigo: 'SRV-001',
    categoria: 'Serviços',
    tipo: 'servico',
    unidade: 'visita',
    preco: 35000,
    aPartirDe: true,
    descricaoCurta: 'Equipe própria na Grande São Paulo.',
    prazo: { texto: 'Junto com a entrega' },
  },
  {
    nome: 'Projeto de layout do espaço',
    codigo: 'SRV-002',
    categoria: 'Serviços',
    tipo: 'servico',
    unidade: 'projeto',
    preco: 98000,
    descricaoCurta: 'Medição, planta e lista de móveis em 5 dias.',
    prazo: { texto: '5 dias úteis após a visita', valor: 5, unidade: 'dias' },
  },
  {
    nome: 'Contrato de reposição mensal',
    codigo: 'SRV-003',
    categoria: 'Serviços',
    tipo: 'servico',
    unidade: 'mês',
    preco: null,
    descricaoCurta: 'Entrega programada de papelaria e limpeza, com preço fixo por 12 meses.',
  },
];

export const ETIQUETAS = Object.freeze({
  Escritório: '#3B82F6',
  Oficina: '#F59E0B',
  Indústria: '#6366F1',
  Limpeza: '#14B8A6',
  Obra: '#F97316',
  Licitação: '#8B5CF6',
  Recorrente: '#22C55E',
  VIP: '#EC4899',
});

export const SEGMENTOS = [
  ...['Escritório', 'Oficina mecânica', 'Indústria', 'Construção', 'Logística'],
  ...['Saúde', 'Educação', 'Varejo', 'Hotelaria', 'Serviços'],
];
