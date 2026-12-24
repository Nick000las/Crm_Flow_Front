/**
 * @file As semanas anteriores de atendimento: conversas curtas e resolvidas, com o ritmo de uma
 * empresa pequena (mais movimento de segunda a sexta, pico no meio da manhã). O sorteio tem semente
 * fixa: os números das telas de resultado saem parecidos em toda semeadura.
 */
import { as, dia, MS_POR_MINUTO } from './datas.js';

const DIAS = 41;
const SEMENTE = 20_417;
const DOMINGO = 0;
const SABADO = 6;
const HORAS = [8, 8, 9, 9, 9, 10, 10, 10, 10, 11, 11, 11, 13, 13, 14, 14, 14, 15, 15, 16, 16, 17];

/** Quem escreveu e ainda não está no CRM (sem cadastro ligado à conversa). */
const SEM_CADASTRO = [
  'Bruna Teles',
  'Caio Rezende',
  'Débora Lins',
  'Elton Bragança',
  'Flávia Moraes',
  'Heitor Lacerda',
  'Ivone Peixoto',
  'Júlio Valadares',
  'Karina Boaventura',
  'Lauro Quintela',
  'Miriam Sodré',
  'Natan Figueira',
];
const PRIMEIRO_SEM_CADASTRO = 5_511_900_000_301;

function sorteador(semente) {
  let estado = semente;

  return () => {
    estado = (estado * 1_103_515_245 + 12_345) % 2_147_483_648;

    return estado / 2_147_483_648;
  };
}

const APRESENTACAO = 'Sou Lia, assistente virtual da Aurora Distribuidora.';

/** Roteiros resolvidos só pelo bot. `{n}` é o primeiro nome do cliente. */
const DO_BOT = [
  {
    intencao: 'duvida',
    etiquetas: ['Entrega'],
    falas: [
      ['cliente', 'Bom dia, qual o prazo de entrega da cadeira ergonômica?'],
      [
        'bot',
        `Oi, {n}! ${APRESENTACAO} A Cadeira ergonômica Aurora Pro chega em 5 dias úteis, já com a montagem. Para qual bairro seria?`,
      ],
      ['cliente', 'Moema. Obrigado, vou ver com meu sócio'],
      ['bot', 'Combinado, {n}! Moema está na nossa rota. Quando decidir, eu já preparo o pedido.'],
    ],
  },
  {
    intencao: 'duvida',
    etiquetas: [],
    falas: [
      ['cliente', 'vcs aceitam cartao?'],
      [
        'bot',
        `Oi, {n}! ${APRESENTACAO} Aceitamos cartão em até 6 vezes, Pix e boleto para 28 dias. Qual fica melhor para você?`,
      ],
      ['cliente', 'boleto. valeu!'],
      ['bot', 'Perfeito, {n}! Deixei boleto como sua forma preferida.'],
    ],
  },
  {
    intencao: 'duvida',
    etiquetas: ['Orçamento'],
    falas: [
      ['cliente', 'Quanto custa o kit de EPI?'],
      [
        'bot',
        `Oi, {n}! ${APRESENTACAO} O Kit EPI completo sai por R$ 249,00. Vocês querem com o logotipo da empresa?`,
      ],
      ['cliente', 'Sem logo mesmo. São 6'],
      ['bot', 'Anotado: 6 kits sem logotipo. Posso preparar o orçamento para você?'],
      ['cliente', 'Pode sim'],
      ['bot', 'Pronto, {n}! O orçamento segue para o seu e-mail ainda hoje.'],
    ],
    orcou: [149_400, 298_800],
    rotina: 'orcamento',
  },
  {
    intencao: 'suporte',
    etiquetas: ['Entrega'],
    falas: [
      ['cliente', 'Meu pedido de papel chega hoje?'],
      [
        'bot',
        `Oi, {n}! ${APRESENTACAO} Sim, seu pedido está na rota da manhã, entre 9h e 12h. Tem alguém para receber?`,
      ],
      ['cliente', 'Tem sim, a recepção'],
      ['bot', 'Ótimo! Avisei o motorista para procurar a recepção.'],
    ],
    rotina: 'entrega',
  },
  {
    intencao: 'agendamento',
    etiquetas: ['Visita técnica'],
    falas: [
      ['cliente', 'Queria que alguém viesse medir a sala para os móveis'],
      [
        'bot',
        `Oi, {n}! ${APRESENTACAO} Claro! Qual o tamanho aproximado da sala, e prefere de manhã ou à tarde?`,
      ],
      ['cliente', 'Uns 40 m², de manhã'],
      ['bot', 'Tenho quarta às 9h ou quinta às 10h. Qual fica melhor?'],
      ['cliente', 'Quarta às 9h'],
      ['bot', 'Visita marcada para quarta, às 9h. Até lá, {n}!'],
    ],
    agendou: true,
    rotina: 'visita',
  },
  {
    intencao: 'compra',
    etiquetas: ['Contrato mensal'],
    falas: [
      [
        'template:reposicao_do_mes',
        'Oi, {n}! Está chegando a hora de repor papel, toner e limpeza. Quer repetir o último pedido?',
      ],
      ['cliente', 'Quero repetir'],
      [
        'bot',
        'Perfeito, {n}! Repeti o último pedido. A entrega fica para amanhã de manhã, tudo bem?',
      ],
      ['cliente', 'Tudo certo'],
      ['bot', 'Combinado! Você recebe um aviso quando o pedido sair.'],
    ],
    orcou: [83_700, 334_800],
  },
  {
    intencao: 'duvida',
    etiquetas: [],
    falas: [
      ['cliente', 'Vocês abrem no sábado?'],
      [
        'bot',
        `Oi, {n}! ${APRESENTACAO} Abrimos, sim: aos sábados, das 8h às 12h. Quer retirar algum item?`,
      ],
      ['cliente', 'Isso, vou buscar 2 kits de limpeza'],
      ['bot', 'Deixei 2 kits separados no seu nome. Esperamos você, {n}!'],
    ],
  },
];

/** Roteiros que o bot passou para a equipe. `{d}` é o nome de quem assumiu. */
const COM_EQUIPE = [
  {
    intencao: 'orcamento',
    etiquetas: ['Orçamento'],
    transbordo: { gatilho: 'regra', motivo: 'pediu_orcamento' },
    falas: [
      ['cliente', 'Preciso de 15 estações de trabalho, consegue um preço melhor?'],
      [
        'bot',
        `Oi, {n}! ${APRESENTACAO} A Estação de trabalho 1,40 m sai por R$ 949,00. Para 15 unidades, passei seu pedido para a equipe ver a condição.`,
      ],
      [
        'dono',
        'Oi, {n}! {d} aqui. Para 15 estações consigo 5% e a montagem inclusa. Envio a proposta agora?',
      ],
      ['cliente', 'Pode enviar, por favor'],
      ['dono', 'Enviada! Ela vale por 10 dias. Qualquer ajuste, me fala por aqui.'],
      ['cliente', 'Recebi, obrigado'],
    ],
    acao: { ferramenta: 'mover_etapa', entrada: { etapa: 'Proposta enviada' } },
    orcou: [949_000, 1_423_500],
  },
  {
    intencao: 'falar_com_pessoa',
    etiquetas: ['Pós-venda'],
    transbordo: { gatilho: 'pedido_do_cliente', motivo: 'pedido_do_cliente', termo: 'atendente' },
    falas: [
      ['cliente', 'Quero falar com um atendente sobre a minha nota'],
      ['bot', 'Claro, {n}! Já chamei a equipe, e alguém continua com você por aqui.'],
      ['dono', 'Oi, {n}! {d} aqui. O que aconteceu com a nota?'],
      ['cliente', 'Preciso da segunda via do mês passado'],
      ['dono', 'Acabei de enviar para o seu e-mail. Chegou aí?'],
      ['cliente', 'Chegou, muito obrigada!'],
    ],
    acao: { ferramenta: 'criar_tarefa', entrada: { titulo: 'Enviar a segunda via da nota' } },
  },
  {
    intencao: 'duvida',
    etiquetas: ['Orçamento'],
    transbordo: { gatilho: 'regra', motivo: 'precisa_de_especialista' },
    falas: [
      ['cliente', 'A bancada de 2 metros aguenta uma prensa de 600 kg?'],
      [
        'bot',
        `Oi, {n}! ${APRESENTACAO} A Bancada industrial 2 m suporta 800 kg. Como é uma prensa, chamei um consultor para confirmar a fixação com você.`,
      ],
      [
        'dono',
        'Oi, {n}! {d} aqui. Aguenta bem. Para prensa, indico chumbar no piso, e a gente já leva o kit.',
      ],
      ['cliente', 'Era essa a minha dúvida. Vou pedir duas'],
      ['dono', 'Fechado! Reservei as duas para você.'],
    ],
    acao: { ferramenta: 'criar_tarefa', entrada: { titulo: 'Separar o kit de fixação' } },
  },
  {
    intencao: 'reclamacao',
    etiquetas: ['Pós-venda'],
    transbordo: { gatilho: 'regra', motivo: 'assunto_do_dono', termo: 'reclamação' },
    falas: [
      ['cliente', 'Tenho uma reclamação, veio uma cadeira com o braço solto'],
      ['bot', 'Sinto muito, {n}. Já chamei a equipe para resolver com você.'],
      [
        'dono',
        'Oi, {n}! {d} aqui. Desculpe pelo transtorno. Mando um técnico amanhã de manhã para ajustar, pode ser?',
      ],
      ['cliente', 'Pode sim'],
      ['dono', 'Agendado. Ele leva uma peça nova, por garantia.'],
    ],
    acao: {
      ferramenta: 'criar_tarefa',
      entrada: { titulo: 'Enviar técnico para ajustar a cadeira' },
    },
  },
  {
    intencao: 'duvida',
    etiquetas: [],
    transbordo: { gatilho: 'regra', motivo: 'sem_informacao' },
    falas: [
      ['cliente', 'Vocês alugam cadeiras para evento?'],
      ['bot', 'Vou confirmar essa informação com a equipe, {n}. Alguém já responde você por aqui.'],
      [
        'dono',
        'Oi, {n}! {d} aqui. Aluguel a gente não faz, mas consigo um preço especial para compra acima de 30 cadeiras.',
      ],
      ['cliente', 'Entendi, vou avaliar. Obrigado!'],
    ],
    acao: { ferramenta: 'transferir_para_equipe', entrada: { motivo: 'outro' } },
  },
];

/** Conversas que a própria equipe puxou, sem o bot. */
const DA_EQUIPE = [
  {
    intencao: 'compra',
    etiquetas: ['Entrega'],
    falas: [
      [
        'template:pedido_a_caminho',
        'Oi, {n}! Seu pedido saiu para entrega e chega hoje, entre 8h e 11h. Alguém pode receber?',
      ],
      ['cliente', 'Sim, tem alguém'],
      ['dono', 'Perfeito, {n}! O motorista liga quando chegar.'],
    ],
  },
  {
    intencao: 'compra',
    etiquetas: ['Orçamento'],
    falas: [
      ['cliente', '{d}, conseguiu ver aquele orçamento?'],
      ['dono', 'Consegui, {n}! Já está no seu e-mail, com a condição que combinamos.'],
      ['cliente', 'Vi aqui, está aprovado'],
      ['dono', 'Ótimo! Programo a entrega e te aviso a data.'],
    ],
  },
];

const NOTAS = [5, 5, 5, 4, 5, 4, 5, 3, 5, 4, 5, 5, 4, 2, 5, 5];

/** Acrescenta ao gravador as conversas das semanas anteriores. */
export function gravarHistorico(gravador, { pessoas, usuarios }, { rotinas }) {
  const sorteio = sorteador(SEMENTE);
  const entre = (minimo, maximo) => Math.floor(minimo + sorteio() * (maximo - minimo));
  const escolher = (lista) => lista[entre(0, lista.length)];
  const cadastrados = Object.values(pessoas);
  const desconhecidos = SEM_CADASTRO.map((nome, posicao) => ({
    nome,
    telefone: String(PRIMEIRO_SEM_CADASTRO + posicao),
  }));
  let numero = 1_040;
  let total = 0;

  function espera(quem, anterior) {
    if (quem === 'bot') {
      return entre(5, 13);
    }

    if (quem === 'dono') {
      return anterior === 'bot' ? entre(180, 1_500) : entre(60, 540);
    }

    return entre(25, 320);
  }

  function gravarUma(diasAtras) {
    const hora = as(-diasAtras, `${String(escolher(HORAS)).padStart(2, '0')}:00`);
    const antigos = cadastrados.filter(
      ({ criadaHa }) => criadaHa === undefined || criadaHa > diasAtras,
    );
    const pessoa =
      sorteio() < 0.7 && antigos.length > 0 ? escolher(antigos) : escolher(desconhecidos);
    const dono = pessoa.responsavel ?? escolher(['camila', 'bianca', 'rafael']);
    const sorte = sorteio();
    const roteiro = escolher(sorte < 0.6 ? DO_BOT : sorte < 0.88 ? COM_EQUIPE : DA_EQUIPE);
    const nomeDoDono = dono.charAt(0).toUpperCase() + dono.slice(1);
    const falas = roteiro.falas.map(([quem, texto], indice) => [
      quem === 'dono' ? dono : quem,
      espera(quem, roteiro.falas[indice - 1]?.[0]),
      texto.replaceAll('{n}', pessoa.nome.split(' ')[0]).replaceAll('{d}', nomeDoDono),
    ]);
    const duracao = falas.slice(1).reduce((soma, [, segundos]) => soma + segundos, 0);
    const termina = new Date(hora.getTime() + entre(0, 55) * MS_POR_MINUTO + duracao * 1_000);
    const respondeu = sorteio();

    numero += roteiro.orcou ? 1 : 0;
    total += 1;

    const id = gravador.gravar({
      contato: {
        telefone: pessoa.telefone,
        nome: pessoa.nome,
        leadId: pessoa.id,
        oficina: dono === 'rafael',
      },
      historica: true,
      resolvida: true,
      dono: roteiro.transbordo || roteiro.falas.some(([quem]) => quem === 'dono') ? dono : null,
      modo: 'autopilot',
      intencao: roteiro.intencao,
      etiquetas: roteiro.etiquetas,
      transbordo: roteiro.transbordo,
      ...(roteiro.acao
        ? {
            acao: {
              ...roteiro.acao,
              decisao: sorteio() < 0.9 ? 'aprovada' : 'rejeitada',
              por: usuarios[dono] ? dono : 'camila',
            },
          }
        : {}),
      ...(roteiro.orcou ? { orcou: { numero, total: escolher(roteiro.orcou) } } : {}),
      agendou: roteiro.agendou,
      ...(respondeu < 0.55 ? { nota: escolher(NOTAS) } : { semNota: respondeu < 0.85 }),
      termina,
      falas,
    });

    if (roteiro.rotina) {
      gravador.usarRotina(id, rotinas[roteiro.rotina], 'concluida', termina);
    }
  }

  for (let diasAtras = DIAS; diasAtras >= 1; diasAtras -= 1) {
    const semana = new Date(`${dia(-diasAtras)}T12:00:00Z`).getUTCDay();
    // O movimento cresce um pouco a cada semana: o gráfico conta uma história.
    const ritmo = 5 + Math.round(((DIAS - diasAtras) / DIAS) * 4);
    const quantas =
      semana === DOMINGO ? entre(0, 2) : semana === SABADO ? entre(2, 4) : ritmo + entre(-1, 3);

    for (let vez = 0; vez < quantas; vez += 1) {
      gravarUma(diasAtras);
    }
  }

  return total;
}
