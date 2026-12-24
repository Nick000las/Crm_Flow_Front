/**
 * @file Semeia três quadros da demonstração. Cada card nasce na primeira coluna e é movido pelo
 * responsável, como no uso real; depois as datas voltam para o dia da história.
 */
import { randomUUID } from 'node:crypto';

import { executar, sql } from './banco.js';
import { as, dia, haHoras, haMinutos, util } from './datas.js';

const FIM_DO_EXPEDIENTE = 18;
const HORAS_ATE_LER = 20;

/**
 * Datas em dias contados de hoje: `prazo` à frente (negativo já venceu), `criado` e `desde` (entrada
 * na coluna) para trás. Checklist: `x ` marca o item feito. Comentário: autor, há quantos dias,
 * hora e texto, com `@apelido` virando menção.
 */
const QUADROS = [
  {
    chave: 'entregas',
    nome: 'Entregas da semana',
    tipo: 'projetos',
    colunas: ['Pedido confirmado', 'Separação', 'Pronto para envio', 'Em rota', 'Entregue'],
    limites: { Separação: 3 },
    etiquetas: {
      Mobiliário: 'azul',
      Oficina: 'amarelo',
      EPIs: 'vermelho',
      Limpeza: 'verde',
      Papelaria: 'cinza',
      Montagem: 'roxo',
    },
    cards: [
      {
        titulo: 'Rios Coworking: 60 estações de trabalho',
        coluna: 'Pedido confirmado',
        descricao:
          'Entrega em duas viagens, pela doca lateral. A montagem começa no mesmo dia, no segundo andar.',
        etiquetas: ['Mobiliário', 'Montagem'],
        prioridade: 'alta',
        responsavel: 'camila',
        prazo: 5,
        ...{ criado: 2, desde: 2, pessoa: 'fernanda' },
        checklist: [
          'x Conferir as medidas do elevador',
          'x Reservar dois caminhões',
          'Combinar o horário com a portaria',
          'Separar o kit de montagem',
        ],
        comentarios: [
          ['camila', 1, '10:20', 'A Fernanda pediu a primeira viagem antes das 9h. @rafael, dá?'],
          ['rafael', 1, '10:48', 'Dá sim. Saio do depósito às 7h30 com a equipe de montagem.'],
        ],
      },
      {
        titulo: 'Moreira Imóveis: mesas das 3 filiais',
        coluna: 'Pedido confirmado',
        descricao: 'Uma filial por dia, começando por Santo André.',
        etiquetas: ['Mobiliário'],
        prioridade: 'media',
        responsavel: 'bianca',
        prazo: 6,
        ...{ criado: 1, desde: 1, pessoa: 'tatiane' },
        checklist: ['x Confirmar os três endereços', 'Definir a ordem das entregas'],
      },
      {
        titulo: 'Padaria Bom Trigo: descartáveis do mês',
        coluna: 'Pedido confirmado',
        descricao: 'Copos, guardanapos e detergente. Entregar pela porta dos fundos.',
        etiquetas: ['Limpeza'],
        prioridade: 'baixa',
        responsavel: 'camila',
        prazo: 4,
        ...{ criado: 1, desde: 1, pessoa: 'vanessa' },
      },
      {
        titulo: 'Pacheco Metalúrgica: 230 kits de EPI',
        coluna: 'Separação',
        descricao: 'Separar por setor e tamanho de botina, conforme a planilha do cliente.',
        etiquetas: ['EPIs'],
        prioridade: 'urgente',
        responsavel: 'rafael',
        prazo: 0,
        ...{ criado: 4, desde: 1, pessoa: 'rodrigo' },
        checklist: [
          'x Capacetes e óculos',
          'x Luvas por tamanho',
          'x Protetor auricular',
          'Botinas do 38 ao 44',
          'Etiquetar as caixas por setor',
        ],
        comentarios: [
          ['rafael', 1, '16:05', 'Faltam 12 pares de botina 42. @bianca, chega hoje?'],
          ['bianca', 1, '16:31', 'Chega no fim da tarde, já confirmei com o fornecedor.'],
        ],
      },
      {
        titulo: 'Brandão Laboratórios: reposição de limpeza',
        coluna: 'Separação',
        descricao: 'Pedido mensal do contrato. Conferir o lote do álcool antes de fechar a caixa.',
        etiquetas: ['Limpeza'],
        prioridade: 'media',
        responsavel: 'camila',
        prazo: 1,
        ...{ criado: 3, desde: 1, pessoa: 'luciana' },
        checklist: ['x Conferir a lista do contrato', 'x Separar os galões', 'Conferir os lotes'],
      },
      {
        titulo: 'Cunha Funilaria: bancadas de pintura',
        coluna: 'Pronto para envio',
        descricao: 'Duas bancadas de 2 m, com proteção nas quinas. Levar a paleteira.',
        etiquetas: ['Oficina', 'Montagem'],
        prioridade: 'alta',
        responsavel: 'rafael',
        prazo: -1,
        ...{ criado: 6, desde: 2, pessoa: 'roberto' },
        checklist: ['x Conferir as gavetas', 'x Embalar o tampo', 'Agendar a montagem'],
        comentarios: [
          ['marcos', 0, '09:10', '@rafael, o Roberto prefere receber de manhã. Consegue amanhã?'],
        ],
      },
      {
        titulo: 'Neves Cosméticos: papelaria e embalagens',
        coluna: 'Pronto para envio',
        descricao: '18 caixas. Nota fiscal já emitida e anexada ao pedido.',
        etiquetas: ['Papelaria'],
        prioridade: 'media',
        responsavel: 'bianca',
        prazo: 1,
        ...{ criado: 5, desde: 1, pessoa: 'priscila' },
        checklist: ['x Conferir as quantidades', 'x Emitir a nota fiscal'],
      },
      {
        titulo: 'Tavares Construções: EPIs da segunda obra',
        coluna: 'Em rota',
        descricao: 'Entregar ao encarregado da obra, com assinatura no canhoto.',
        etiquetas: ['EPIs'],
        prioridade: 'alta',
        responsavel: 'rafael',
        prazo: 0,
        ...{ criado: 7, desde: 0, pessoa: 'sergio' },
        checklist: ['x Carregar o caminhão', 'x Avisar o cliente da saída', 'Colher a assinatura'],
        comentarios: [['rafael', 0, '08:15', 'Saiu do depósito agora há pouco.']],
      },
      {
        titulo: 'Furtado Seguros: cadeiras do escritório novo',
        coluna: 'Entregue',
        descricao: 'Entrega e montagem de 19 cadeiras em Santos.',
        etiquetas: ['Mobiliário', 'Montagem'],
        prioridade: 'media',
        responsavel: 'bianca',
        prazo: -2,
        ...{ criado: 12, desde: 2, pessoa: 'daniela', pronto: true },
        checklist: ['x Entregar', 'x Montar', 'x Recolher as embalagens'],
        comentarios: [
          ['bianca', 2, '15:40', 'Tudo montado. A Daniela elogiou a equipe de montagem.'],
          ['marcos', 2, '16:02', 'Ótimo trabalho, @bianca e @rafael!'],
        ],
      },
      {
        titulo: 'Paiva Contadores: toner e papel',
        coluna: 'Entregue',
        descricao: 'Reposição mensal entregue na recepção.',
        etiquetas: ['Papelaria'],
        prioridade: 'baixa',
        responsavel: 'camila',
        prazo: -3,
        ...{ criado: 9, desde: 3, pessoa: 'cristina', pronto: true },
        checklist: ['x Separar', 'x Entregar'],
      },
    ],
  },
  {
    chave: 'marketing',
    nome: 'Marketing',
    tipo: 'postagens_agencia',
    colunas: ['Ideias', 'Em produção', 'Em aprovação', 'Agendado', 'Publicado'],
    limites: { 'Em produção': 3 },
    etiquetas: {
      Instagram: 'roxo',
      WhatsApp: 'verde',
      'E-mail': 'azul',
      Site: 'cinza',
      Campanha: 'vermelho',
      Vídeo: 'amarelo',
    },
    cards: [
      {
        titulo: 'Guia: como escolher a cadeira certa',
        coluna: 'Ideias',
        descricao: 'Cinco pontos para comparar antes de comprar, com fotos do showroom.',
        etiquetas: ['Site', 'E-mail'],
        prioridade: 'media',
        responsavel: 'bianca',
        ...{ criado: 6, desde: 6 },
        checklist: ['Listar as dúvidas mais comuns', 'Fotografar três modelos', 'Escrever o texto'],
      },
      {
        titulo: 'Bastidores da montagem de um coworking',
        coluna: 'Ideias',
        descricao: 'Acompanhar um dia de montagem e mostrar o antes e o depois.',
        etiquetas: ['Instagram', 'Vídeo'],
        prioridade: 'baixa',
        responsavel: 'camila',
        ...{ criado: 4, desde: 4, pessoa: 'fernanda' },
        comentarios: [
          ['bianca', 3, '11:15', '@camila, vê com a Fernanda se podemos gravar lá?'],
          ['camila', 3, '14:02', 'Falei com ela, topou! Só pediu para avisar um dia antes.'],
        ],
      },
      {
        titulo: 'Campanha Volta às aulas',
        coluna: 'Em produção',
        descricao:
          'Kits de papelaria para escolas, com preço por aluno e entrega em toda a Grande São Paulo.',
        etiquetas: ['Campanha', 'Instagram', 'E-mail'],
        prioridade: 'urgente',
        responsavel: 'bianca',
        prazo: 0,
        ...{ criado: 14, desde: 3 },
        checklist: [
          'x Definir os três kits',
          'x Aprovar os preços',
          'x Fotografar os produtos',
          'Escrever as legendas',
          'Montar o e-mail',
        ],
        comentarios: [
          ['marcos', 2, '09:30', 'Preços aprovados. @bianca, pode seguir com as artes.'],
          ['bianca', 1, '17:12', 'Fotos prontas. Hoje fecho as legendas.'],
        ],
      },
      {
        titulo: 'Vídeo: organização da oficina em 30 segundos',
        coluna: 'Em produção',
        descricao: 'Mostrar a bancada, o carrinho de 7 gavetas e o painel de ferramentas em uso.',
        etiquetas: ['Vídeo', 'Instagram'],
        prioridade: 'alta',
        responsavel: 'rafael',
        prazo: 4,
        ...{ criado: 9, desde: 2, pessoa: 'marcelo' },
        checklist: ['x Escrever o roteiro', 'x Separar as ferramentas', 'Gravar', 'Editar'],
      },
      {
        titulo: 'Depoimento da Salles Consultoria',
        coluna: 'Em aprovação',
        descricao: 'O Henrique conta como ficou o escritório depois da troca das cadeiras.',
        etiquetas: ['Instagram', 'Site'],
        prioridade: 'media',
        responsavel: 'bianca',
        prazo: 1,
        ...{ criado: 11, desde: 1, pessoa: 'henrique' },
        checklist: ['x Entrevistar', 'x Escolher a foto', 'Receber o aceite do cliente'],
        comentarios: [['bianca', 1, '15:20', 'Texto enviado ao Henrique. @marcos, dá uma olhada?']],
      },
      {
        titulo: 'Tabela de preços do próximo mês',
        coluna: 'Em aprovação',
        descricao: 'Versão para mandar pelo WhatsApp, com as faixas de desconto por volume.',
        etiquetas: ['WhatsApp'],
        prioridade: 'alta',
        responsavel: 'marcos',
        prazo: -1,
        ...{ criado: 10, desde: 3 },
        checklist: ['x Revisar o catálogo', 'x Montar o arquivo', 'Aprovar os descontos'],
      },
      {
        titulo: 'Dica da semana: postura no trabalho',
        coluna: 'Agendado',
        descricao: 'Três ajustes de um minuto na cadeira e na mesa.',
        etiquetas: ['Instagram'],
        prioridade: 'baixa',
        responsavel: 'camila',
        prazo: 5,
        ...{ criado: 8, desde: 2 },
        checklist: ['x Arte', 'x Legenda'],
      },
      {
        titulo: 'E-mail: novos prazos de entrega',
        coluna: 'Agendado',
        descricao: 'Prazos por região e até que horas pedir para receber no dia seguinte.',
        etiquetas: ['E-mail', 'WhatsApp'],
        prioridade: 'media',
        responsavel: 'bianca',
        prazo: 1,
        ...{ criado: 7, desde: 1 },
        checklist: ['x Confirmar os prazos', 'x Escrever', 'x Agendar o envio'],
      },
      {
        titulo: 'Antes e depois: recepção da Clínica Vida Plena',
        coluna: 'Publicado',
        descricao: 'Sequência de fotos do projeto de layout da recepção.',
        etiquetas: ['Instagram'],
        prioridade: 'media',
        responsavel: 'camila',
        prazo: -4,
        ...{ criado: 18, desde: 4, pronto: true },
        checklist: ['x Escolher as fotos', 'x Pedir autorização', 'x Publicar'],
        comentarios: [['camila', 3, '10:05', 'Já chegaram quatro pedidos de orçamento por aqui.']],
      },
      {
        titulo: 'Página de EPIs com o kit completo',
        coluna: 'Publicado',
        descricao: 'Página nova com os itens do kit e o botão para pedir orçamento.',
        etiquetas: ['Site'],
        prioridade: 'alta',
        responsavel: 'rafael',
        prazo: -6,
        ...{ criado: 21, desde: 6, pronto: true },
        checklist: ['x Fotos', 'x Textos', 'x Botão de orçamento', 'x Revisão final'],
      },
    ],
  },
  {
    chave: 'implantacao',
    nome: 'Implantação de clientes',
    tipo: 'projetos',
    colunas: ['Boas-vindas', 'Levantamento', 'Preparação', 'Montagem', 'Concluído'],
    limites: { Montagem: 3 },
    etiquetas: {
      Escritório: 'azul',
      Oficina: 'amarelo',
      Indústria: 'roxo',
      'Contrato anual': 'verde',
      Prioritário: 'vermelho',
    },
    cards: [
      {
        titulo: 'Cunha Funilaria',
        coluna: 'Boas-vindas',
        descricao: 'Cliente novo. Apresentar a equipe e combinar a data da visita técnica.',
        etiquetas: ['Oficina'],
        prioridade: 'media',
        responsavel: 'rafael',
        prazo: 2,
        ...{ criado: 2, desde: 2, pessoa: 'roberto' },
        checklist: ['x Enviar a mensagem de boas-vindas', 'Marcar a visita técnica'],
      },
      {
        titulo: 'Neves Cosméticos',
        coluna: 'Boas-vindas',
        descricao: 'Definir quem faz os pedidos e o melhor dia de entrega.',
        etiquetas: ['Contrato anual'],
        prioridade: 'media',
        responsavel: 'bianca',
        prazo: 4,
        ...{ criado: 4, desde: 4, pessoa: 'priscila' },
        checklist: [
          'x Enviar a mensagem de boas-vindas',
          'x Cadastrar os contatos',
          'Definir o dia',
        ],
      },
      {
        titulo: 'Tavares Construções',
        coluna: 'Levantamento',
        descricao: 'Levantar a quantidade de EPIs por função nas duas obras.',
        etiquetas: ['Indústria', 'Prioritário'],
        prioridade: 'alta',
        responsavel: 'camila',
        prazo: 0,
        ...{ criado: 12, desde: 3, pessoa: 'sergio' },
        checklist: [
          'x Visitar a primeira obra',
          'x Listar as funções',
          'Visitar a segunda obra',
          'Fechar a lista de tamanhos',
        ],
        comentarios: [
          ['camila', 2, '11:40', 'Primeira obra pronta: 84 pessoas em seis funções.'],
          ['marcos', 2, '13:15', 'Boa! @camila, leva o @rafael na segunda, ele conhece o local.'],
        ],
      },
      {
        titulo: 'Furtado Seguros',
        coluna: 'Levantamento',
        descricao: 'Medir a sala de reunião e a copa para a segunda etapa do projeto.',
        etiquetas: ['Escritório'],
        prioridade: 'baixa',
        responsavel: 'bianca',
        prazo: 7,
        ...{ criado: 20, desde: 5, pessoa: 'daniela' },
        checklist: ['x Pedir a planta', 'Medir a sala', 'Medir a copa'],
      },
      {
        titulo: 'Meireles Caminhões',
        coluna: 'Preparação',
        descricao: 'Montar o painel de ferramentas dos três boxes antes de levar ao cliente.',
        etiquetas: ['Oficina'],
        prioridade: 'alta',
        responsavel: 'rafael',
        prazo: -2,
        ...{ criado: 26, desde: 4, pessoa: 'jorge' },
        checklist: [
          'x Definir o layout dos boxes',
          'x Separar as ferramentas',
          'Montar os painéis',
        ],
        comentarios: [
          [
            'rafael',
            1,
            '14:25',
            'O painel do terceiro box chega amanhã. @marcos, remarco a visita?',
          ],
          ['marcos', 1, '14:50', 'Pode remarcar. Já avisei o Jorge.'],
        ],
      },
      {
        titulo: 'Salles Consultoria',
        coluna: 'Preparação',
        descricao: 'Personalizar a papelaria com a marca nova do cliente.',
        etiquetas: ['Escritório', 'Contrato anual'],
        prioridade: 'media',
        responsavel: 'bianca',
        prazo: 3,
        ...{ criado: 24, desde: 2, pessoa: 'henrique' },
        checklist: ['x Receber a marca', 'x Aprovar a prova', 'Produzir'],
      },
      {
        titulo: 'Vilela Têxtil',
        coluna: 'Montagem',
        descricao:
          'Armários e uniformes para 310 pessoas, em três turnos. A entrega segue a escala da fábrica.',
        etiquetas: ['Indústria', 'Prioritário', 'Contrato anual'],
        prioridade: 'urgente',
        responsavel: 'camila',
        prazo: 1,
        ...{ criado: 27, desde: 1, pessoa: 'sandra' },
        checklist: [
          'x Conferir os tamanhos',
          'x Montar os armários do turno da manhã',
          'x Montar os armários do turno da tarde',
          'Montar os armários do turno da noite',
          'Entregar os uniformes',
          'Colher o aceite da Sandra',
        ],
        comentarios: [
          ['rafael', 1, '12:10', 'Turno da tarde pronto. Amanhã fechamos o da noite.'],
          ['camila', 1, '12:32', 'Perfeito. @rafael, a Sandra acompanha a entrega dos uniformes.'],
          ['marcos', 0, '08:40', 'Cliente feliz com o andamento. Parabéns, time!'],
        ],
      },
      {
        titulo: 'Brandão Laboratórios',
        coluna: 'Montagem',
        descricao: 'Instalar os suportes de papel e sabonete nas duas unidades.',
        etiquetas: ['Contrato anual'],
        prioridade: 'media',
        responsavel: 'camila',
        prazo: 6,
        ...{ criado: 28, desde: 3, pessoa: 'luciana' },
        checklist: ['x Unidade Centro', 'Unidade Cambuí'],
      },
      {
        titulo: 'Paiva Contadores',
        coluna: 'Concluído',
        descricao: 'Sede completa: 42 lugares, sala de reunião e reposição mensal ativa.',
        etiquetas: ['Escritório', 'Contrato anual'],
        prioridade: 'media',
        responsavel: 'camila',
        prazo: -5,
        ...{ criado: 30, desde: 5, pessoa: 'cristina', pronto: true },
        checklist: ['x Entrega', 'x Montagem', 'x Treinamento de ajuste das cadeiras', 'x Aceite'],
        comentarios: [['camila', 5, '16:20', 'Aceite assinado. A reposição mensal já está ativa.']],
      },
      {
        titulo: 'Antunes Retífica',
        coluna: 'Concluído',
        descricao: 'Bancadas instaladas e equipe treinada no uso do carrinho de ferramentas.',
        etiquetas: ['Oficina'],
        prioridade: 'baixa',
        responsavel: 'rafael',
        prazo: -8,
        ...{ criado: 29, desde: 8, pessoa: 'marcelo', pronto: true },
        checklist: ['x Entrega', 'x Montagem', 'x Aceite'],
      },
    ],
  },
];

/** O instante de `dias` atrás na hora dada, nunca depois de agora. */
function quando(dias, hora) {
  const pedido = as(dias === 0 ? 0 : util(-dias, -1), hora);
  const limite = haMinutos(35);

  return pedido < limite ? pedido : limite;
}

const maisTarde = (...datas) => new Date(Math.max(...datas));

function detalhesDoCard(card, etiquetas) {
  return {
    descricao: card.descricao,
    prioridade: card.prioridade,
    etiquetas: card.etiquetas.map((nome) => etiquetas[nome]),
    checklist: (card.checklist ?? []).map((item) => ({
      id: randomUUID(),
      titulo: item.replace(/^x /u, ''),
      concluido: item.startsWith('x '),
    })),
    prazo: card.prazo === undefined ? null : dia(util(card.prazo, Math.sign(card.prazo) || 1)),
    prazoConcluido: card.pronto ?? false,
  };
}

async function comentar({ api, usuarios }, cardId, [autor, , , texto]) {
  const apelidos = Object.keys(usuarios).filter((apelido) => texto.includes(`@${apelido}`));
  const conteudo = apelidos.reduce(
    (parcial, apelido) => parcial.replaceAll(`@${apelido}`, `@{${usuarios[apelido]}}`),
    texto,
  );

  const { id } = await api[autor].post(`/kanban/cards/${cardId}/comments`, {
    conteudo,
    mencionados: apelidos.map((apelido) => usuarios[apelido]),
  });

  return id;
}

async function criarCard(contexto, quadro, card) {
  const { api, usuarios, pessoas } = contexto;
  const { id } = await api.marcos.post(`/kanban/boards/${quadro.id}/cards`, {
    titulo: card.titulo,
    colunaId: quadro.colunas[quadro.primeira],
    responsavelId: usuarios[card.responsavel],
    dadosExtras: detalhesDoCard(card, quadro.etiquetas),
  });

  if (card.pessoa) {
    await api.marcos.put(`/kanban/cards/${id}/vinculo`, {
      entidadeTipo: 'pessoa',
      entidadeId: pessoas[card.pessoa].id,
    });
  }

  if (card.coluna !== quadro.primeira) {
    await api[card.responsavel].patch(`/kanban/cards/${id}/mover`, {
      novaColunaId: quadro.colunas[card.coluna],
      novaOrdem: quadro.cards.filter(({ coluna }) => coluna === card.coluna).length,
    });
  }

  const comentarios = [];

  for (const comentario of card.comentarios ?? []) {
    const [, dias, hora] = comentario;

    comentarios.push({
      id: await comentar(contexto, id, comentario),
      data: quando(dias, hora),
    });
  }

  return { ...card, id, comentarios };
}

async function criarQuadro(contexto, { chave, nome, tipo, limites, ...modelo }) {
  const { api, usuarios } = contexto;
  const { id } = await api.marcos.post('/kanban/boards', {
    nome,
    boardType: tipo,
    participantes: Object.values(usuarios),
    colunasIniciais: modelo.colunas,
  });
  const { colunas } = await api.marcos.get(`/kanban/boards/${id}`);
  const quadro = {
    chave,
    id,
    primeira: modelo.colunas[0],
    colunas: Object.fromEntries(colunas.map((coluna) => [coluna.nome, coluna.id])),
    cards: [],
    etiquetas: Object.fromEntries(
      Object.entries(modelo.etiquetas).map(([rotulo, cor]) => [
        rotulo,
        { id: randomUUID(), nome: rotulo, cor },
      ]),
    ),
  };

  for (const [coluna, wipLimit] of Object.entries(limites)) {
    await api.marcos.patch(`/kanban/colunas/${quadro.colunas[coluna]}`, { nome: coluna, wipLimit });
  }

  for (const card of modelo.cards) {
    quadro.cards.push(await criarCard(contexto, quadro, card));
  }

  return quadro;
}

/** O aviso de cada pessoa acompanha a data do que o causou; os antigos já foram lidos. */
function datasDosAvisos({ id }, { criado, entrou, falou }) {
  return sql`UPDATE public.notificacoes SET created_at = d.data,
      lida_em = CASE WHEN d.data < ${haHoras(HORAS_ATE_LER)}::timestamp
        THEN d.data + interval '1 hour' END
    FROM (SELECT n.id, CASE
        WHEN n.tipo LIKE '%atribuido' THEN ${criado}::timestamp
        WHEN n.tipo LIKE '%movido' THEN ${entrou}::timestamp
        ELSE ${falou}::timestamp END AS data
      FROM public.notificacoes n
      WHERE n.modulo LIKE 'kanban%' AND n.dados->>'cardId' = ${id}) d
    WHERE d.id = notificacoes.id`;
}

function datasDoCard(card, posicao) {
  const minuto = String(10 + ((posicao * 7) % 45)).padStart(2, '0');
  const criado = quando(card.criado, `09:${minuto}`);
  const entrou = maisTarde(quando(card.desde, card.desde === 0 ? '08:05' : `11:${minuto}`), criado);
  const falou = maisTarde(entrou, ...card.comentarios.map(({ data }) => data));

  return [
    ...card.comentarios.flatMap(({ id, data }) => [
      sql`UPDATE modulo_kanban_universal.activities a SET created_at = ${data}
        FROM modulo_kanban_universal.card_comments c
        WHERE c.id = ${id} AND a.card_id = c.card_id AND a.action = 'comment.create'
          AND a.created_at = c.created_at`,
      sql`UPDATE modulo_kanban_universal.card_comments SET created_at = ${data} WHERE id = ${id}`,
    ]),
    sql`UPDATE modulo_kanban_universal.activities
      SET created_at = CASE action
        WHEN 'card.create' THEN ${criado}::timestamp
        WHEN 'card.move' THEN ${entrou}::timestamp
        ELSE ${criado}::timestamp + interval '4 minutes' END
      WHERE card_id = ${card.id} AND action <> 'comment.create'`,
    sql`UPDATE modulo_kanban_universal.cards
      SET created_at = ${criado}, etapa_desde = ${entrou}, updated_at = ${falou}
      WHERE id = ${card.id}`,
    datasDosAvisos(card, { criado, entrou, falou }),
  ];
}

/** @param {{ api: Record<string, any>, usuarios: Record<string, string> }} contexto */
export async function semear(contexto, uteis) {
  const quadros = [];

  for (const modelo of QUADROS) {
    quadros.push(await criarQuadro(contexto, modelo));
  }

  executar([
    ...quadros.flatMap(({ cards }) => cards.flatMap(datasDoCard)),
    ...quadros.map(
      ({ id }, posicao) => sql`UPDATE modulo_kanban_universal.boards
        SET created_at = ${as(-60 + posicao, `${FIM_DO_EXPEDIENTE - posicao}:00`)} WHERE id = ${id}`,
    ),
  ]);

  uteis.quadros = Object.fromEntries(
    quadros.map(({ chave, id, colunas, cards }) => [
      chave,
      {
        id,
        rota: `/kanban?quadro=${id}`,
        colunas,
        cards: Object.fromEntries(
          cards.map((card) => [
            card.titulo,
            { id: card.id, rota: `/kanban?quadro=${id}&card=${card.id}` },
          ]),
        ),
      },
    ]),
  );

  return { quadros: uteis.quadros };
}
