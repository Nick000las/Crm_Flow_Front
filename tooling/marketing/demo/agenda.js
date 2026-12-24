/**
 * @file Semeia a agenda da demonstração: quem atende, serviços, expediente, bloqueios, regras, link
 * público, lista de espera e os agendamentos desta semana e da próxima. O futuro nasce pela API; o
 * que já passou, que a API recusa, entra por SQL.
 */
import { randomUUID } from 'node:crypto';

import { consultar, executar, sql } from './banco.js';
import { as, dia, haHoras, MS_POR_DIA, MS_POR_MINUTO, segunda } from './datas.js';

const DIAS_UTEIS = 5;
const DIAS_NA_SEMANA = 7;
const DIAS_NO_ANO = 366;
const VALIDADE_DA_ESPERA_DIAS = 30;
const DIAS_DO_LINK = 60;
/** Num sábado ou domingo, hoje abre com o movimento deste dia (contado da segunda-feira). */
const DIA_MODELO = 3;

const RECURSOS = {
  camila: {
    tipo: 'profissional',
    nome: 'Camila Rocha',
    descricao: 'Consultora de escritórios. Atende na Grande São Paulo e por vídeo.',
  },
  rafael: {
    tipo: 'profissional',
    nome: 'Rafael Nunes',
    descricao: 'Consultor de oficinas e indústrias. Mede o espaço e indica o equipamento.',
  },
  showroom: {
    tipo: 'sala',
    nome: 'Showroom',
    descricao: 'Rua das Acácias, 480, São Paulo. Cadeiras, estações e bancadas para experimentar.',
  },
};

const SERVICOS = {
  visita: {
    nome: 'Visita técnica',
    descricao: 'Vamos até a sua empresa medir o espaço e entender o que você precisa.',
    instrucoesDePreparo:
      'Tenha em mãos a planta ou as medidas do espaço e deixe alguém da equipe para nos receber.',
    duracaoMinutos: 90,
    intervaloMinutos: 30,
    quemAtende: ['camila', 'rafael'],
  },
  demonstracao: {
    nome: 'Demonstração de produto',
    descricao: 'Experimente cadeiras, mesas e bancadas no nosso showroom.',
    instrucoesDePreparo:
      'Chegue 5 minutos antes. Se puder, traga fotos do ambiente. Há estacionamento no local.',
    duracaoMinutos: 45,
    intervaloMinutos: 15,
    quemAtende: ['showroom'],
  },
  reuniao: {
    nome: 'Reunião comercial',
    descricao: 'Proposta, prazos e condições, por vídeo ou na sua empresa.',
    instrucoesDePreparo: 'Separe a lista de itens e a quantidade aproximada de cada um.',
    duracaoMinutos: 60,
    intervaloMinutos: 0,
    quemAtende: ['camila', 'rafael'],
  },
};

const TURNOS = [
  { inicio: '08:00', fim: '12:00' },
  { inicio: '13:00', fim: '18:00' },
];

/** Feriados nacionais de data fixa: nesses dias ninguém atende. */
const FERIADOS = {
  '01-01': 'Confraternização Universal',
  '04-21': 'Tiradentes',
  '05-01': 'Dia do Trabalho',
  '09-07': 'Independência do Brasil',
  '10-12': 'Nossa Senhora Aparecida',
  '11-02': 'Finados',
  '11-15': 'Proclamação da República',
  '11-20': 'Consciência Negra',
  '12-25': 'Natal',
};
const FERIADOS_NO_CADASTRO = 3;

/**
 * Por recurso, uma linha por dia útil a partir da segunda-feira desta semana (as cinco últimas são
 * da próxima): hora, serviço, pessoa e, quando não é uma confirmada comum, a situação.
 */
const AGENDAMENTOS = {
  camila: [
    [
      ['09:00', 'reuniao', 'gustavo', 'presenca'],
      ['14:00', 'visita', 'ricardo'],
    ],
    [
      ['09:30', 'visita', 'thiago'],
      ['15:00', 'reuniao', 'aline', 'link'],
    ],
    [
      ['08:30', 'reuniao', 'patricia'],
      ['10:00', 'visita', 'sandra', 'presenca'],
      ['15:30', 'reuniao', 'monica', 'bot'],
    ],
    [
      ['09:00', 'visita', 'sergio', 'presenca'],
      ['14:00', 'reuniao', 'fernanda', 'presenca'],
    ],
    [
      ['10:00', 'reuniao', 'luciana'],
      ['14:00', 'visita', 'simone', 'pendente'],
    ],
    [
      ['09:00', 'visita', 'helena', 'presenca'],
      ['14:30', 'reuniao', 'ricardo', 'pendente'],
    ],
    [['10:00', 'reuniao', 'gustavo']],
    [
      ['09:00', 'visita', 'aline', 'link'],
      ['15:00', 'reuniao', 'vanessa', 'bot'],
    ],
    [['10:30', 'reuniao', 'thiago']],
    [['14:00', 'visita', 'cristina']],
  ],
  rafael: [
    [
      ['10:00', 'visita', 'otavio', 'bot'],
      ['15:00', 'reuniao', 'leandro'],
    ],
    [
      ['08:30', 'visita', 'fabio', 'presenca'],
      ['14:00', 'reuniao', 'wagner', 'bot'],
    ],
    [
      ['09:00', 'reuniao', 'andre'],
      ['14:00', 'visita', 'paulo'],
    ],
    [
      ['10:30', 'reuniao', 'rodrigo'],
      ['15:30', 'visita', 'cesar', 'bot'],
    ],
    [
      ['09:00', 'visita', 'jorge'],
      ['15:00', 'reuniao', 'marcelo', 'link'],
    ],
    [['10:00', 'visita', 'igor', 'link']],
    [
      ['09:00', 'reuniao', 'douglas'],
      ['14:00', 'visita', 'roberto', 'pendente'],
    ],
    [['10:00', 'visita', 'leandro']],
    [
      ['09:00', 'reuniao', 'fabio'],
      ['14:30', 'visita', 'andre', 'bot'],
    ],
    [['10:00', 'reuniao', 'paulo']],
  ],
  showroom: [
    [['11:00', 'demonstracao', 'larissa', 'link']],
    [['10:00', 'demonstracao', 'renata']],
    [['11:00', 'demonstracao', 'juliana', 'presenca']],
    [
      ['09:30', 'demonstracao', 'marina', 'link'],
      ['16:00', 'demonstracao', 'beatriz', 'pendente'],
    ],
    [['11:00', 'demonstracao', 'carolina']],
    [['11:00', 'demonstracao', 'tatiane', 'presenca']],
    [['15:00', 'demonstracao', 'daniela']],
    [['10:00', 'demonstracao', 'edson', 'pendente']],
    [['16:00', 'demonstracao', 'larissa', 'link']],
    [['11:00', 'demonstracao', 'priscila']],
  ],
};

/** O único cancelamento, sempre hoje, num horário que ninguém mais ocupa. */
const CANCELADO_HOJE = ['showroom', '14:00', 'demonstracao', 'priscila'];

/** Pessoa, serviço, quem atende, até quantos dias, período, origem, horas na lista e avisos. */
const ESPERA = [
  ['wagner', 'visita', 'rafael', 10, 'manha', 'bot', 3, 0],
  ['monica', 'reuniao', 'camila', 7, 'tarde', 'bot', 22, 1],
  ['edson', 'demonstracao', 'showroom', 12, 'qualquer', 'link', 27, 0],
  ['igor', 'visita', null, 9, 'manha', 'link', 51, 1],
];

const diaDaSemana = (dias) => new Date(`${dia(dias)}T12:00:00Z`).getUTCDay();

/** Dias contados de hoje do dia útil `indice` (0 = segunda-feira desta semana). */
const diaUtil = (indice) =>
  segunda() + Math.floor(indice / DIAS_UTEIS) * DIAS_NA_SEMANA + (indice % DIAS_UTEIS);

const nomeDoFeriado = (dias) => FERIADOS[dia(dias).slice('AAAA-'.length)];

/** Hoje nunca fica vazio, mesmo se a semeadura rodar num feriado. */
const folga = (dias) => dias !== 0 && Boolean(nomeDoFeriado(dias));

async function cadastrar({ api, usuarios }) {
  const recursos = {};
  const servicos = {};
  const diasDeTrabalho = new Set([1, 2, 3, 4, 5, diaDaSemana(0)]);

  for (const [chave, recurso] of Object.entries(RECURSOS)) {
    const { id } = await api.marcos.post('/agenda/recursos', {
      ...recurso,
      usuarioId: usuarios[chave] ?? null,
    });

    await api.marcos.put(`/agenda/recursos/${id}/expediente`, {
      intervalos: [...diasDeTrabalho].flatMap((diaSemana) =>
        TURNOS.map((turno) => ({ diaSemana, ...turno })),
      ),
    });

    recursos[chave] = id;
  }

  for (const [chave, { quemAtende, ...servico }] of Object.entries(SERVICOS)) {
    const { id } = await api.marcos.post('/agenda/servicos', servico);

    await api.marcos.put(`/agenda/servicos/${id}/recursos`, {
      recursoIds: quemAtende.map((recurso) => recursos[recurso]),
    });

    servicos[chave] = id;
  }

  return { recursos, servicos };
}

async function bloquear({ api }, recursos) {
  const feriados = Array.from({ length: DIAS_NO_ANO }, (_, indice) => segunda() + indice)
    .filter(folga)
    .slice(0, FERIADOS_NO_CADASTRO)
    .map((dias) => [
      null,
      'feriado',
      nomeDoFeriado(dias),
      as(dias, '00:00'),
      as(dias + 1, '00:00'),
    ]);
  const ferias = diaUtil(DIAS_UTEIS * 5);
  const pontuais = [
    ['rafael', 1, 'Almoço com fornecedor', '12:00', '13:30'],
    ['showroom', 6, 'Montagem da nova vitrine', '08:00', '12:00'],
    ['camila', 8, 'Treinamento da linha de cadeiras', '14:00', '17:00'],
  ].map(([recurso, indice, motivo, inicio, fim]) => [
    ...[recursos[recurso], 'pontual', motivo],
    ...[as(diaUtil(indice), inicio), as(diaUtil(indice), fim)],
  ]);

  for (const [recursoId, tipo, motivo, inicio, fim] of [
    ...feriados,
    ...pontuais,
    [
      recursos.rafael,
      'ferias',
      'Férias',
      as(ferias, '00:00'),
      as(ferias + DIAS_NA_SEMANA, '00:00'),
    ],
  ]) {
    await api.marcos.post('/agenda/bloqueios', {
      ...{ recursoId, tipo, motivo },
      ...{ inicio: inicio.toISOString(), fim: fim.toISOString() },
    });
  }
}

/** Os agendamentos das duas semanas, com as datas e os ids já resolvidos. */
function pedidos({ usuarios, pessoas }, { recursos, servicos }) {
  const montar = (recurso, dias, [hora, servico, chave, situacao = 'confirmada']) => {
    const { duracaoMinutos, intervaloMinutos } = SERVICOS[servico];
    const inicio = as(dias, hora);
    const fim = new Date(inicio.getTime() + duracaoMinutos * MS_POR_MINUTO);
    const pessoa = pessoas[chave];

    return {
      ...{ id: randomUUID(), chave, pessoa, recurso, situacao, inicio, fim },
      ocupadoAte: new Date(fim.getTime() + intervaloMinutos * MS_POR_MINUTO),
      recursoId: recursos[recurso],
      servicoId: servicos[servico],
      usuarioId: usuarios[recurso] ?? usuarios.bianca,
      negocioId: ['ganho', 'perdido'].includes(pessoa.negocio.etapa) ? null : pessoa.negocioId,
    };
  };
  const fimDeSemana = diaDaSemana(0) % (DIAS_NA_SEMANA - 1) === 0;
  const [sala, ...cancelado] = CANCELADO_HOJE;

  return [
    ...Object.entries(AGENDAMENTOS).flatMap(([recurso, semanas]) => [
      ...semanas.flatMap((itens, indice) =>
        folga(diaUtil(indice)) ? [] : itens.map((item) => montar(recurso, diaUtil(indice), item)),
      ),
      ...(fimDeSemana ? semanas[DIA_MODELO].map((item) => montar(recurso, 0, item)) : []),
    ]),
    montar(sala, 0, [...cancelado, 'cancelada']),
  ].sort((a, b) => a.inicio - b.inicio);
}

/** Pela API quando ainda vai acontecer; devolve o id que ficou. */
async function marcar({ api, tenantId }, pedido) {
  if (pedido.inicio > new Date(Date.now() + MS_POR_MINUTO)) {
    const autor = pedido.recurso === 'showroom' ? 'bianca' : pedido.recurso;
    const { reserva } = await api[autor].post('/agenda/reservas', {
      pessoaId: pedido.pessoa.id,
      recursoId: pedido.recursoId,
      servicoId: pedido.servicoId,
      ...(pedido.negocioId && { oportunidadeId: pedido.negocioId }),
      inicio: pedido.inicio.toISOString(),
    });

    return { ...pedido, id: reserva.id };
  }

  executar([
    sql`INSERT INTO modulo_agenda.reserva (id, tenant_id, recurso_id, servico_id, pessoa_id,
        oportunidade_id, inicio, fim, ocupado_ate, estado, origem, chave_idempotencia, confirmada_em)
      VALUES (${pedido.id}, ${tenantId}, ${pedido.recursoId}, ${pedido.servicoId},
        ${pedido.pessoa.id}, ${pedido.negocioId}, ${pedido.inicio}, ${pedido.fim},
        ${pedido.ocupadoAte}, 'confirmada', 'equipe', ${`equipe:${pedido.id}`}, ${pedido.inicio})`,
  ]);

  return pedido;
}

const ORIGENS = { bot: 'bot', pendente: 'bot', link: 'link' };

/** Situação, origem e datas: a API só cria confirmada, pela equipe e agora. */
function contarHistoria(reserva, posicao) {
  const { id, situacao, inicio, usuarioId, pessoa } = reserva;
  const agora = new Date();
  const base = Math.min(inicio, agora);
  const criada = new Date(base - (1 + (posicao % 4)) * MS_POR_DIA - posicao * 7 * MS_POR_MINUTO);
  const presenca = new Date(Math.min(inicio - MS_POR_DIA, agora - 50 * MS_POR_MINUTO));
  const pendente = situacao === 'pendente' && inicio > agora;
  const origem = ORIGENS[situacao] ?? 'equipe';
  const cancelada = situacao === 'cancelada' ? haHoras(20) : null;

  return [
    sql`UPDATE modulo_agenda.reserva SET origem = ${origem},
        criado_por_id = ${origem === 'equipe' ? usuarioId : null}::uuid,
        created_at = ${criada}, updated_at = ${cancelada ?? criada},
        confirmada_em = ${pendente ? null : criada}::timestamptz,
        confirmada_pelo_cliente_em = ${situacao === 'presenca' ? presenca : null}::timestamptz
      WHERE id = ${id}`,
    sql`UPDATE modulo_crm.crm_activity SET created_at = ${criada}, updated_at = ${criada}
      WHERE lead_id = ${pessoa.id} AND agendada_para = ${inicio}`,
    ...(pendente
      ? [
          sql`UPDATE modulo_agenda.reserva SET estado = 'pendente_confirmacao', expira_em = ${inicio}
            WHERE id = ${id}`,
        ]
      : []),
    ...(cancelada
      ? [
          sql`UPDATE modulo_agenda.reserva SET estado = 'cancelada', cancelada_em = ${cancelada},
              motivo_cancelamento = 'cliente' WHERE id = ${id}`,
        ]
      : []),
  ];
}

/** Agendar não é conversar: a última interação e as datas de cada pessoa ficam como estavam. */
function guardarPessoas(tenantId) {
  const antes = consultar(sql`SELECT id, updated_at, ultima_interacao_em
    FROM modulo_crm.leads WHERE tenant_id = ${tenantId}`);

  return () =>
    antes.map(
      (pessoa) => sql`UPDATE modulo_crm.leads SET updated_at = ${pessoa.updated_at},
        ultima_interacao_em = ${pessoa.ultima_interacao_em} WHERE id = ${pessoa.id}`,
    );
}

/** A espera só nasce do bot ou do link público, que dependem do WhatsApp ligado. */
function porNaEspera({ tenantId, pessoas }, { recursos, servicos }) {
  return ESPERA.map(([chave, servico, recurso, ate, periodo, origem, horas, avisos]) => {
    const criada = haHoras(horas);
    const expira = new Date(criada.getTime() + VALIDADE_DA_ESPERA_DIAS * MS_POR_DIA);

    return sql`INSERT INTO modulo_agenda.lista_de_espera (tenant_id, pessoa_id, servico_id,
        recurso_id, data_de, data_ate, periodo, origem, expira_em, chave_idempotencia, avisos,
        ultimo_aviso_em, created_at, updated_at)
      VALUES (${tenantId}, ${pessoas[chave].id}, ${servicos[servico]},
        ${recursos[recurso] ?? null}, ${dia(1)}, ${dia(ate)}, ${periodo}, ${origem}, ${expira},
        ${`${origem}:${randomUUID()}`}, ${avisos}, ${avisos ? haHoras(2) : null}, ${criada},
        ${criada})`;
  });
}

async function regrasELinks({ api }, recursos) {
  await api.marcos.put('/agenda/regras', {
    antecedenciaMinimaMinutos: 120,
    antecedenciaMaximaDias: DIAS_DO_LINK,
    limitePorDia: 6,
  });

  await api.marcos.put(`/agenda/recursos/${recursos.showroom}/regras`, {
    antecedenciaMinimaMinutos: 240,
    antecedenciaMaximaDias: 30,
    limitePorDia: 8,
  });

  const empresa = await api.marcos.post('/agenda/links-de-agendamento', { escopo: 'empresa' });
  const camila = await api.marcos.post('/agenda/links-de-agendamento', {
    escopo: 'profissional',
    recursoId: recursos.camila,
  });

  return { linkPublico: empresa.url, linkDaCamila: camila.url };
}

/** @param {{ api: Record<string, any>, tenantId: string }} contexto */
export async function semear(contexto, uteis) {
  const cadastro = await cadastrar(contexto);
  const { recursos, servicos } = cadastro;
  const reporPessoas = guardarPessoas(contexto.tenantId);
  const reservas = [];

  await bloquear(contexto, recursos);

  // Antes das regras: a antecedência mínima recusaria os agendamentos de daqui a pouco.
  for (const pedido of pedidos(contexto, cadastro)) {
    reservas.push(await marcar(contexto, pedido));
  }

  const links = await regrasELinks(contexto, recursos);

  executar([
    ...reservas.flatMap(contarHistoria),
    ...porNaEspera(contexto, cadastro),
    ...reporPessoas(),
  ]);

  const semana = (recurso) => `/agenda?visao=semana&recurso=${recursos[recurso]}`;

  uteis.agenda = {
    ...links,
    recursos,
    servicos,
    rotas: {
      hoje: '/agenda',
      semanaDaCamila: semana('camila'),
      semanaDoRafael: semana('rafael'),
      semanaDoShowroom: semana('showroom'),
      cadastro: '/agenda/cadastro',
      listaDeEspera: '/agenda/lista-de-espera',
    },
    reservas: reservas.map(({ id, chave, recurso, situacao, inicio }) => ({
      ...{ id, pessoa: chave, recurso, situacao },
      inicio: inicio.toISOString(),
    })),
  };

  return { agenda: uteis.agenda };
}
