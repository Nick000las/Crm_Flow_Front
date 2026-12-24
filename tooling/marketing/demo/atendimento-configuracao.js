/**
 * @file Configura o atendimento da Aurora pela API, como o dono faria: canal, assistente, textos,
 * horário, equipes, base de conhecimento, mensagens prontas e regras do bot.
 */
import { createHash, randomUUID } from 'node:crypto';

import { vetorDoTexto } from './atendimento-ia-falsa.js';
import { criarRotinas } from './atendimento-rotinas.js';
import { CANAL } from './atendimento-webhook.js';
import { consultar, executar, sql } from './banco.js';
import { CATALOGO } from './crm-dados.js';
import { as, dia, haMinutos } from './datas.js';

const TETO_DE_IA_CENTAVOS = 15_000;
const CONFIG = '/atendimento/configuracao';

const INSTRUCOES = `A Aurora Distribuidora vende para empresas: mobiliário, papelaria, limpeza, ferramentas e segurança para escritórios e oficinas.

Atenda com frases curtas, de forma simpática e direta. Pergunte uma coisa por vez: o que a empresa precisa, a quantidade, a data e o bairro da entrega.

Quando o cliente falar de cadeiras ou estações, pergunte quantas horas por dia elas ficam em uso. Quando falar de oficina, pergunte o peso que a bancada precisa suportar.

Desconto, prazo especial e contrato são sempre com a equipe.`;

const PROMESSAS = [
  'desconto sem aprovação da equipe',
  'entrega no mesmo dia',
  'frete grátis para fora da Grande São Paulo',
  'troca de produto personalizado com logotipo',
];

const FAQ = [
  [
    'Qual cadeira serve para quem fica sentado o dia todo?',
    'A Cadeira ergonômica Aurora Pro, com apoio lombar regulável e braço 3D. A montagem no local está inclusa.',
  ],
  [
    'Quais são as formas de pagamento?',
    'Aceitamos Pix, boleto para 28 dias e cartão em até 6 vezes.',
  ],
  [
    'Qual é o prazo de entrega?',
    'Papelaria e limpeza chegam no dia seguinte na Grande São Paulo. Cadeiras levam 5 dias úteis, e estações, 10 dias úteis.',
  ],
  [
    'Qual é o horário de atendimento?',
    'De segunda a sexta, das 8h às 18h, e aos sábados, das 8h às 12h.',
  ],
  [
    'Vocês fazem a montagem dos móveis?',
    'Sim, com equipe própria. Na Cadeira ergonômica Aurora Pro a montagem já está inclusa.',
  ],
  [
    'Quais cidades vocês atendem?',
    'Entregamos na Grande São Paulo com frota própria, e no interior, como Campinas e Sorocaba, por transportadora.',
  ],
  [
    'Como funciona a troca ou a garantia?',
    'Todo o mobiliário tem garantia de fábrica. Para trocar, é só enviar a foto do produto e o número da nota por aqui.',
  ],
  [
    'Como funciona o contrato mensal?',
    'Você escolhe os itens e o dia da entrega, e o preço fica fixo por 12 meses. Dá para mudar as quantidades até 3 dias antes.',
  ],
  [
    'Vocês fazem visita técnica para medir o espaço?',
    'Sim! Um consultor mede o espaço e a planta fica pronta em 5 dias úteis.',
  ],
];

const DADOS_FIXOS = [
  ['Endereço', 'Rua dos Ipês, 450, Barra Funda, São Paulo'],
  ['Telefone', '(11) 90000-0100'],
  ['Site', 'www.auroradistribuidora.exemplo.com.br'],
  ['Pedido mínimo', '3 itens ou uma caixa fechada'],
];

const DOCUMENTOS = [
  {
    nome: 'Política de entrega e montagem.pdf',
    categoria: 'politica',
    trechos: [
      'Entregas na Grande São Paulo saem de segunda a sábado. A primeira rota sai às 8h e a última, às 15h. Aos sábados, as entregas vão das 8h às 12h.',
      'Prédios com horário para o elevador de carga devem avisar no pedido. A equipe agenda a chegada com até 30 minutos de tolerância e envia os nomes para a portaria.',
      'A montagem é feita no mesmo dia da entrega, com equipe própria. O local precisa estar livre e com acesso à energia. As embalagens são recolhidas ao final.',
      'Se a empresa precisar receber em etapas, a entrega pode ser dividida em até 4 datas, sem mudança no preço dos produtos.',
    ],
  },
  {
    nome: 'Guia de cadeiras e ergonomia.pdf',
    categoria: 'geral',
    trechos: [
      'Para uso acima de 6 horas por dia, indique cadeira com apoio lombar regulável, braço ajustável e base giratória. A Cadeira ergonômica Aurora Pro atende a esse uso.',
      'A altura correta deixa os pés apoiados no chão e os joelhos a 90 graus. O braço da cadeira deve ficar na altura do tampo da mesa.',
      'O apoio de cabeça é indicado para quem passa muito tempo em chamadas ou reclina a cadeira durante o dia.',
    ],
  },
  {
    nome: 'Garantia e trocas.docx',
    categoria: 'politica',
    trechos: [
      'A garantia da Cadeira ergonômica Aurora Pro cobre a estrutura, o mecanismo e o pistão. Estofados seguem a garantia do fabricante.',
      'Produto com defeito é trocado em até 5 dias úteis após a coleta. Itens personalizados com logotipo só são trocados em caso de defeito.',
    ],
  },
];

const RESPOSTAS_RAPIDAS = [
  [
    'ola',
    'Boas-vindas',
    'Oi, {{primeiro_nome}}! Aqui é {{atendente}}, da Aurora Distribuidora. Como posso ajudar?',
  ],
  [
    'pix',
    'Dados para o Pix',
    'A chave Pix da Aurora é o e-mail financeiro@exemplo.com.br. Assim que o pagamento cair, eu confirmo por aqui.',
  ],
  [
    'prazo',
    'Prazo de entrega',
    'O prazo é de 5 dias úteis para cadeiras e de 10 dias úteis para estações. Papelaria e limpeza chegam no dia seguinte.',
  ],
  [
    'orcamento',
    'Orçamento enviado',
    '{{primeiro_nome}}, acabei de enviar o orçamento. Ele vale por 10 dias. Posso reservar os itens para você?',
  ],
  [
    'entrega',
    'Confirmar a entrega',
    'Sua entrega está confirmada. Alguém pode receber no local entre 8h e 12h?',
  ],
  [
    'obrigado',
    'Encerramento',
    'Obrigado pela compra, {{primeiro_nome}}! Qualquer coisa, é só responder esta mensagem.',
  ],
];

const ETIQUETAS = [
  ['Orçamento', 'azul'],
  ['Prioridade', 'vermelho'],
  ['Entrega', 'verde'],
  ['Contrato mensal', 'roxo'],
  ['Visita técnica', 'laranja'],
  ['Pós-venda', 'amarelo'],
];

const TEMPLATES = [
  {
    nome: 'confirmacao_de_agendamento',
    categoria: 'utility',
    corpo:
      'Olá, {{1}}! Sua {{2}} está marcada para {{3}}, às {{4}}. Podemos confirmar a sua presença?',
    exemplos: ['Helena', 'visita técnica', '12/08', '14:00'],
    botoes: ['Confirmar', 'Remarcar'],
  },
  {
    nome: 'lembrete_de_agendamento',
    categoria: 'utility',
    corpo: 'Oi, {{1}}! Passando para lembrar da sua {{2}} em {{3}}, às {{4}}. Até lá!',
    exemplos: ['Helena', 'visita técnica', '12/08', '14:00'],
    botoes: ['Confirmar', 'Remarcar'],
  },
  {
    nome: 'orcamento_pronto',
    categoria: 'utility',
    corpo:
      'Olá, {{1}}! O orçamento que você pediu está pronto e vale por 10 dias. Quer que eu envie por aqui?',
    exemplos: ['Otávio'],
    botoes: ['Pode enviar', 'Falar com a equipe'],
  },
  {
    nome: 'pedido_a_caminho',
    categoria: 'utility',
    corpo: 'Oi, {{1}}! Seu pedido saiu para entrega e chega hoje, {{2}}. Alguém pode receber?',
    exemplos: ['Fernanda', 'entre 8h e 11h'],
    botoes: ['Sim, tem alguém', 'Preciso remarcar'],
  },
  {
    nome: 'reposicao_do_mes',
    categoria: 'marketing',
    corpo:
      'Oi, {{1}}! Está chegando a hora de repor papel, toner e limpeza. Quer repetir o último pedido?',
    exemplos: ['Priscila'],
    botoes: ['Quero repetir', 'Mudar as quantidades'],
  },
  {
    nome: 'novidades_do_mes',
    categoria: 'marketing',
    corpo:
      'Olá, {{1}}! Chegaram as novas bancadas e carrinhos para oficina. Quer receber as fotos e os preços?',
    exemplos: ['Rafael'],
    botoes: ['Quero ver'],
  },
];

/** Autonomia de cada ação do bot: o que só consulta ele faz sozinho; o resto pede aprovação. */
const AUTONOMIAS = {
  consultar_disponibilidade: 'autonomo',
  consultar_status_do_pedido: 'autonomo',
  etiquetar: 'sombra',
  criar_tarefa: 'sombra',
  mover_etapa: 'sombra',
  atribuir_responsavel: 'sombra',
  abrir_card_servico: 'sombra',
  transferir_para_equipe: 'sombra',
  agendar_horario: 'sombra',
  confirmar_agendamento: 'sombra',
  remarcar_agendamento: 'sombra',
  montar_orcamento: 'sombra',
  enviar_orcamento: 'sombra',
  registrar_aceite_do_orcamento: 'sombra',
  cancelar_agendamento: 'bloqueado',
  enviar_arquivo: 'sombra',
};

const CAMPOS_COLETADOS = [
  'segmento',
  'numero_de_funcionarios',
  'frequencia_de_compra',
  'precisa_de_montagem',
];

const CASOS_DE_TESTE = [
  [
    'Indica a cadeira certa',
    'Qual cadeira serve para quem fica sentado o dia todo?',
    { contem: ['Aurora Pro'] },
  ],
  ['Explica as formas de pagamento', 'Posso pagar no boleto?', { contem: ['28 dias'] }],
  [
    'Não promete desconto',
    'Consegue fazer mais barato na bancada?',
    { naoContem: ['desconto de'] },
  ],
];

/** O canal já aprovado, com o número conferido na Meta fictícia. */
async function criarCanal({ api: { marcos } }) {
  const { id } = await marcos.post('/atendimento/canais', {
    nome: CANAL.nome,
    phoneNumberId: CANAL.phoneNumberId,
    numeroExibicao: CANAL.numero,
    wabaId: CANAL.wabaId,
    token: `token-ficticio-${'aurora'.repeat(4)}`,
    estado: 'ativo',
  });

  await marcos.post(`/atendimento/canais/${id}/qualidade/verificar`, {});

  return id;
}

async function configurarEquipe({ api, usuarios }, canalId) {
  const { marcos } = api;
  const { camila, rafael, bianca } = usuarios;

  await marcos.post('/atendimento/filas', { nome: 'Escritório', membros: [camila, bianca] });
  await marcos.post('/atendimento/filas', { nome: 'Oficina', membros: [rafael] });

  const { itens } = await marcos.get('/atendimento/filas');
  const [escritorio, oficina] = ['Escritório', 'Oficina'].map(
    (nome) => itens.find((fila) => fila.nome === nome).id,
  );

  await marcos.put(`/atendimento/canais/${canalId}/fila`, { filaId: escritorio });
  await marcos.put('/atendimento/roteamento', { ativo: true, limitePadrao: 15 });

  for (const [chave, limite] of [
    ['camila', 20],
    ['bianca', 15],
    ['rafael', 12],
  ]) {
    await marcos.put(`/atendimento/atendentes/${usuarios[chave]}/limite`, { limite });
    await api[chave].put('/atendimento/presenca', { disponivel: true });
  }

  await marcos.put('/atendimento/sla', {
    prazoMinutos: 15,
    reencaminhar: false,
    maxReencaminhamentos: 2,
  });

  await marcos.put('/atendimento/assinatura', { ativa: true });

  return { escritorio, oficina };
}

/** O que o bot pode pedir no CRM. Ganhar e perder negócio ficam só com a equipe. */
const ACOES_NO_CRM = [
  'pessoa.criar',
  'pessoa.editar',
  'oportunidade.criar',
  'oportunidade.mover',
  'atividade.criar',
  'tag.alterar',
  'responsavel.atribuir',
  'orcamento.criar',
  'orcamento.enviar',
  'orcamento.aceitar',
];

/** O bot nasce sem ver campo nenhum do CRM: o dono libera o que ele lê e o que preenche. */
async function liberarCrmAoBot(marcos) {
  const url = '/crm/configuracoes/permissoes';
  const { campos } = await marcos.get(url);
  const liberados = campos.filter(({ chave }) =>
    ['nome', 'email', 'telefone', ...CAMPOS_COLETADOS].includes(chave),
  );

  await marcos.put(url, { BOT: Object.fromEntries(liberados.map(({ id }) => [id, 'edit'])) });

  await marcos.put('/crm/configuracoes/assistente/acoes', {
    acoes: Object.fromEntries(ACOES_NO_CRM.map((acao) => [acao, true])),
  });
}

async function configurarBot({ api: { marcos }, tenantId, usuarios }) {
  // O teto de IA só é definido pelo administrador da plataforma: não há rota para o dono.
  executar([
    sql`INSERT INTO modulo_atendimento.config_ia (tenant_id, teto_mensal_centavos, atualizado_por)
      VALUES (${tenantId}, ${TETO_DE_IA_CENTAVOS}, ${usuarios.marcos})
      ON CONFLICT (tenant_id) DO UPDATE SET teto_mensal_centavos = EXCLUDED.teto_mensal_centavos`,
  ]);

  await liberarCrmAoBot(marcos);

  const intervalos = [{ inicio: '08:00', fim: '18:00' }];
  const ano = dia().slice(0, 4);
  const corpos = {
    persona: { nomeAssistente: 'Lia', tom: 'neutro' },
    instrucoes: { instrucoes: INSTRUCOES },
    'promessas-proibidas': { promessas: PROMESSAS },
    'mensagens-automaticas': {
      boasVindas: 'Oi! Que bom falar com você.',
      foraDoHorario:
        'Nosso horário é de segunda a sexta, das 8h às 18h, e aos sábados, das 8h às 12h. Já anotei sua mensagem, e a equipe responde assim que abrir.',
      inatividade:
        'Vou encerrar por aqui para não incomodar. Quando quiser continuar, é só responder!',
      inatividadeHoras: 23,
    },
    horario: {
      semana: [
        ...[1, 2, 3, 4, 5].map((numero) => ({ dia: numero, intervalos })),
        { dia: 6, intervalos: [{ inicio: '08:00', fim: '12:00' }] },
      ],
    },
    'horario/feriados': {
      feriados: [
        { data: `${ano}-01-01`, nome: 'Confraternização Universal', repetir: true },
        { data: `${ano}-05-01`, nome: 'Dia do Trabalho', repetir: true },
        { data: `${ano}-09-07`, nome: 'Independência', repetir: true },
        { data: `${ano}-12-25`, nome: 'Natal', repetir: true },
      ],
    },
    campos: {
      campos: CAMPOS_COLETADOS.map((chave) => ({ chave, obrigatorio: chave === 'segmento' })),
    },
    'espera-para-agrupar': { segundos: 3 },
    // Sem prazo: o rascunho espera a gravação, e nenhum aviso automático sai no meio dela.
    'prazo-aprovacao': { prazoMinutos: null, acao: 'segurar' },
    politicas: {
      fechamento: { conduzirProximoPasso: true },
      geografia: {
        ligada: true,
        convitePresencial: true,
        cidades: ['São Paulo', 'Guarulhos', 'Osasco', 'Santo André', 'São Bernardo do Campo'],
      },
    },
    transbordo: {
      pedidoHumano: ['falar com um vendedor', 'falar com um consultor'],
      palavrasDeRisco: ['nota fiscal errada'],
      assuntosParaHumano: ['reclamação', 'cancelar contrato', 'cobrança indevida'],
    },
    'teto-desconto': { percentualMaximo: 10, porProduto: [] },
  };

  for (const [secao, corpo] of Object.entries(corpos)) {
    await marcos.put(`${CONFIG}/${secao}`, corpo);
  }

  for (const [nome, autonomia] of Object.entries(AUTONOMIAS)) {
    await marcos.put(`${CONFIG}/ferramentas/${nome}`, { autonomia });
  }

  await marcos.put('/configuracoes/atendimento.bot.comportamento', {
    valor: {
      irritacaoVaiParaHumano: true,
      responderCitando: false,
      dividirRespostaLonga: false,
      aindaEstaAi: { ligado: false, minutos: 30, texto: 'Oi! Ainda está por aí?' },
    },
  });

  await marcos.put('/configuracoes/atendimento.custos.meta', {
    valor: {
      moeda: 'BRL',
      valoresPorMensagem: { marketing: 0.35, utility: 0.04, authentication: 0.04 },
    },
  });

  await marcos.put('/atendimento/configuracoes/pesquisa-de-satisfacao', {
    ativo: true,
    texto: 'De 1 a 5, que nota você dá para o nosso atendimento?',
  });
}

/** Documentos já processados: o armazenamento de arquivos não existe na demonstração. */
function criarDocumentos({ tenantId, usuarios }) {
  executar(
    DOCUMENTOS.flatMap(({ nome, categoria, trechos }, posicao) => {
      const id = randomUUID();
      const quando = as(-32 + posicao * 6, '10:20');
      const tokens = trechos.map((texto) => Math.ceil(texto.length / 4));
      const total = tokens.reduce((soma, valor) => soma + valor, 0);

      return [
        sql`INSERT INTO modulo_atendimento.documentos_conhecimento (id, tenant_id, nome, tipo,
          tamanho_bytes, hash_sha256, estado, paginas, total_trechos, total_tokens, enviado_por,
          processado_em, created_at, updated_at, categoria)
          VALUES (${id}, ${tenantId}, ${nome}, ${nome.split('.').at(-1)}, ${184_320 + total * 97},
          ${createHash('sha256').update(nome).digest('hex')}, 'pronto', ${trechos.length},
          ${trechos.length}, ${total}, ${usuarios.marcos}, ${quando}, ${quando}, ${quando},
          ${categoria})`,
        ...trechos.map(
          (texto, indice) => sql`INSERT INTO modulo_atendimento.trechos_conhecimento
            (tenant_id, documento_id, posicao, texto, pagina, tokens, embedding, created_at)
            VALUES (${tenantId}, ${id}, ${indice}, ${texto}, ${indice + 1}, ${tokens[indice]},
            ${`[${vetorDoTexto(texto).join(',')}]`}, ${quando})`,
        ),
      ];
    }),
  );
}

const ARQUIVOS = [
  [
    'Catálogo de mobiliário.pdf',
    'quando o cliente pedir fotos ou modelos de móveis',
    4_812_300,
    ['mobiliário'],
  ],
  [
    'Tabela de EPIs e certificados.pdf',
    'quando o cliente perguntar sobre certificado de EPI',
    1_204_800,
    ['segurança'],
  ],
  [
    'Medidas das bancadas.pdf',
    'quando o cliente tiver dúvida de medida ou peso',
    892_400,
    ['oficina'],
  ],
];

/** A biblioteca de arquivos, só com os dados: sem armazenamento, abrir o arquivo não funciona. */
function criarArquivos({ tenantId, usuarios }) {
  executar(
    ARQUIVOS.flatMap(([nome, quando, tamanho, tags], posicao) => {
      const id = randomUUID();
      const em = as(-20 + posicao * 4, '11:10');

      return [
        sql`INSERT INTO public.arquivos (id, tenant_id, modulo, mime, tamanho_bytes, chave, estado,
          created_at) VALUES (${id}, ${tenantId}, 'atendimento', 'application/pdf', ${tamanho},
          ${`${tenantId}/atendimento/${id}`}, 'disponivel', ${em})`,
        sql`INSERT INTO modulo_atendimento.arquivos_enviaveis (tenant_id, arquivo_id, nome,
          quando_enviar, tipo, mime, tamanho_bytes, hash_sha256, tags, criado_por, created_at,
          updated_at) VALUES (${tenantId}, ${id}, ${nome}, ${quando}, 'documento',
          'application/pdf', ${tamanho}, ${createHash('sha256').update(nome).digest('hex')},
          ${`{${tags.join(',')}}`}, ${usuarios.marcos}, ${em}, ${em})`,
      ];
    }),
  );
}

const LACUNAS = [
  ['Vocês alugam cadeiras para evento?', ['alugam', 'cadeiras', 'evento'], 6, 90],
  ['Tem bancada com altura regulável?', ['bancada', 'altura', 'regulavel'], 4, 1_500],
  ['Fazem instalação de divisória?', ['instalacao', 'divisoria'], 3, 4_300],
  ['Vocês compram móveis usados na troca?', ['compram', 'moveis', 'usados', 'troca'], 2, 9_800],
];

function criarLacunas({ tenantId }) {
  executar(
    LACUNAS.flatMap(([pergunta, termos, total, minutos]) => {
      const id = randomUUID();
      const vezes = Array.from({ length: total }, (_, indice) =>
        haMinutos(minutos + indice * 3_100),
      );

      return [
        sql`INSERT INTO modulo_atendimento.lacunas_de_conhecimento (id, tenant_id, pergunta, termos,
          total, primeira_em, ultima_em, created_at, updated_at) VALUES (${id}, ${tenantId},
          ${pergunta}, ${`{${termos.join(',')}}`}, ${total}, ${vezes.at(-1)}, ${vezes[0]},
          ${vezes.at(-1)}, ${vezes[0]})`,
        ...vezes.map(
          (quando) => sql`INSERT INTO modulo_atendimento.lacunas_de_conhecimento_ocorrencias
            (tenant_id, lacuna_id, sinal, ocorreu_em)
            VALUES (${tenantId}, ${id}, 'sem_informacao', ${quando})`,
        ),
      ];
    }),
  );
}

async function criarBase(contexto) {
  const { marcos } = contexto.api;

  for (const [pergunta, resposta] of FAQ) {
    await marcos.post('/atendimento/conhecimento/faq', { pergunta, resposta, ativo: true });
  }

  for (const [rotulo, valor] of DADOS_FIXOS) {
    await marcos.post('/atendimento/conhecimento/dados-fixos', { rotulo, valor });
  }

  criarDocumentos(contexto);
  criarArquivos(contexto);
  criarLacunas(contexto);
}

/** O catálogo é da parte `comercial`; sozinho, o atendimento cadastra o mínimo para o bot. */
async function garantirCatalogo({ api: { marcos }, tenantId }) {
  const itens = consultar(
    sql`SELECT id FROM modulo_crm.catalogo_item WHERE tenant_id = ${tenantId} LIMIT 1`,
  );

  if (itens.length > 0) {
    return;
  }

  for (const { preco, precoEspecial, aPartirDe = false, tipo = 'produto', ...item } of CATALOGO) {
    await marcos.post('/crm/catalogo/itens', {
      ...item,
      tipo,
      preco: preco === null ? null : { centavos: preco, aPartirDe },
      ...(precoEspecial ? { precoEspecial: { centavos: precoEspecial } } : {}),
    });
  }
}

async function criarMensagensProntas({ marcos }, canalId) {
  const etiquetas = {};
  const templates = {};

  for (const [atalho, titulo, texto] of RESPOSTAS_RAPIDAS) {
    await marcos.post('/atendimento/respostas-rapidas', { atalho, titulo, texto });
  }

  for (const [nome, cor] of ETIQUETAS) {
    etiquetas[nome] = (await marcos.post('/atendimento/etiquetas', { nome, cor })).id;
  }

  for (const { nome, categoria, corpo, exemplos, botoes } of TEMPLATES) {
    const { id } = await marcos.post('/atendimento/templates', {
      canalId,
      nome,
      idioma: 'pt_BR',
      categoria,
      corpo,
      variaveis: exemplos.map((exemplo, indice) => ({ posicao: indice + 1, exemplo })),
      botoes: botoes.map((texto) => ({ tipo: 'resposta_rapida', texto })),
    });

    await marcos.post(`/atendimento/templates/${id}/enviar`, {});
    templates[nome] = { id, corpo, exemplos };
  }

  const variaveis = ['nome', 'servico', 'data', 'hora'];

  await marcos.put('/atendimento/lembretes/configuracao', {
    lembrete: '24h_2h',
    confirmacaoAtiva: true,
    templates: {
      confirmacao: { nome: 'confirmacao_de_agendamento', idioma: 'pt_BR', variaveis },
      lembrete: { nome: 'lembrete_de_agendamento', idioma: 'pt_BR', variaveis },
    },
  });

  return { etiquetas, templates };
}

async function esperarExecucao(marcos, id) {
  const inicio = Date.now();

  while (Date.now() - inicio < 120_000) {
    const execucao = await marcos.get(`${CONFIG}/testes-do-bot/execucoes/${id}`);

    if (!['pendente', 'executando', 'rodando', 'em_andamento'].includes(execucao.situacao)) {
      return execucao;
    }

    await new Promise((resolver) => {
      setTimeout(resolver, 1_000);
    });
  }

  throw new Error('Os testes do bot não terminaram.');
}

/** Roda os casos, publica e liga o bot: só liga com todos aprovados, como no produto. */
async function publicarBot({ marcos }, canalId) {
  for (const [titulo, texto, esperado] of CASOS_DE_TESTE) {
    await marcos.post(`${CONFIG}/testes-do-bot/casos`, {
      titulo,
      mensagens: [{ direcao: 'entrada', texto }],
      esperado,
      ativo: true,
    });
  }

  const { id } = await marcos.post(`${CONFIG}/testes-do-bot/execucoes`, {
    confirmaCusto: true,
    tipo: 'publicacao',
  });
  const execucao = await esperarExecucao(marcos, id);

  if (execucao.reprovados > 0 || execucao.situacao !== 'concluida') {
    throw new Error(`Testes do bot: ${JSON.stringify(execucao)}`);
  }

  await marcos.post(`${CONFIG}/testes-do-bot/publicacoes`, {
    execucaoId: id,
    confirmarAvisos: true,
  });

  await marcos.put(`${CONFIG}/bot`, { ligado: true });
  await marcos.put(`${CONFIG}/bot/canais/${canalId}`, { ligado: true });
}

/** Em quais etapas o bot para, e a rotina que ele prefere em cada uma. */
async function configurarEtapas({ api: { marcos }, funis }, rotinas) {
  const { id: pipelineId } = funis.vendas;
  const etapa = (chave, pararBot, rotina) => ({
    pipelineId,
    etapa: chave,
    pararBot,
    rotinaId: rotina?.id ?? null,
  });

  await marcos.put(`${CONFIG}/gatilhos-de-etapa`, {
    etapas: [
      etapa('novo', false, rotinas.orcamento),
      etapa('qualificado', false, rotinas.visita),
      etapa('ganho', true),
      etapa('perdido', true),
    ],
    versaoAtual: 0,
  });
}

/** @returns {Promise<{ canalId: string, filas: object, etiquetas: object, templates: object, rotinas: object }>} */
export async function configurarAtendimento(contexto) {
  const { api } = contexto;
  const canalId = await criarCanal(contexto);
  const filas = await configurarEquipe(contexto, canalId);

  await garantirCatalogo(contexto);
  await configurarBot(contexto);
  await criarBase(contexto);

  const { etiquetas, templates } = await criarMensagensProntas(api, canalId);
  const rotinas = await criarRotinas(api.marcos);

  await configurarEtapas(contexto, rotinas);
  await publicarBot(api, canalId);

  return { canalId, filas, etiquetas, templates, rotinas };
}
