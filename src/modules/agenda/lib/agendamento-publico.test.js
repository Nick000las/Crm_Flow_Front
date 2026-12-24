import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  chaveDoHorario,
  corpoDaEsperaPublica,
  corpoDoPedidoPublico,
  esperaInicial,
  hojeNoFuso,
  horariosPorDia,
  lerErroPublico,
  profissionaisDoServico,
  rotuloDaSemanaPublica,
  somarDiasPublico,
  TEXTOS_AGENDAMENTO_PUBLICO as T,
  validarEsperaPublica,
  validarPedidoPublico,
} from './agendamento-publico.js';
import { empresaTemLink, nomeDoLink, recursosDoEscopo, urlCompleta } from './link-publico.js';

const HORARIO = {
  recursoId: 'r1',
  inicio: '2026-12-20T15:00:00.000Z',
  data: '2026-12-20',
  hora: '12:00',
};

test('o dia de hoje sai no fuso da empresa, não no do navegador', () => {
  const quaseMeiaNoiteUtc = new Date('2026-12-20T01:30:00Z');

  assert.equal(hojeNoFuso('America/Sao_Paulo', quaseMeiaNoiteUtc), '2026-12-19');
  assert.equal(hojeNoFuso('UTC', quaseMeiaNoiteUtc), '2026-12-20');
});

test('somar dias atravessa mês e ano sem fuso', () => {
  assert.equal(somarDiasPublico('2026-12-28', 7), '2027-01-04');
  assert.equal(somarDiasPublico('2026-02-27', 2), '2026-03-01');
});

test('o período da semana sai curto e atravessa o ano', () => {
  assert.equal(rotuloDaSemanaPublica('2026-12-28', '2027-01-03'), '28/12 a 03/01');
});

test('horários agrupados por dia, na ordem, e a chave separa profissionais no mesmo início', () => {
  const dias = horariosPorDia([
    HORARIO,
    { ...HORARIO, recursoId: 'r2' },
    { ...HORARIO, data: '2026-12-21', inicio: '2026-12-21T15:00:00.000Z' },
  ]);

  assert.deepEqual(
    dias.map((dia) => [dia.data, dia.horarios.length]),
    [
      ['2026-12-20', 2],
      ['2026-12-21', 1],
    ],
  );

  assert.notEqual(chaveDoHorario(HORARIO), chaveDoHorario({ ...HORARIO, recursoId: 'r2' }));
});

test('validação local: horário, nome, WhatsApp com DDD e aceite', () => {
  assert.deepEqual(
    validarPedidoPublico({ horario: null, nome: ' ', telefone: '1234', aceite: false }),
    {
      horario: T.erros.HORARIO,
      nome: T.erros.NOME,
      telefone: T.erros.TELEFONE,
      aceite: T.erros.ACEITE,
    },
  );

  assert.deepEqual(
    validarPedidoPublico({
      horario: HORARIO,
      nome: 'Ana',
      telefone: '(11) 98765-4321',
      aceite: true,
    }),
    {},
  );
});

test('corpo do pedido: só os campos do contrato; a isca só vai quando preenchida', () => {
  const base = {
    servicoId: 's1',
    horario: HORARIO,
    nome: ' Ana ',
    telefone: ' 11 98765-4321 ',
    chave: 'k',
  };

  assert.deepEqual(corpoDoPedidoPublico(base), {
    servicoId: 's1',
    recursoId: 'r1',
    inicio: HORARIO.inicio,
    nome: 'Ana',
    telefone: '11 98765-4321',
    aceite: true,
    chave: 'k',
  });

  assert.equal(corpoDoPedidoPublico({ ...base, isca: 'x' }).site, 'x');
});

test('erros da API: 404 fecha, 409 no início volta à escolha, 400 vai aos campos, 429 espera', () => {
  assert.equal(lerErroPublico({ status: 404 }).fecha, true);

  assert.equal(
    lerErroPublico({ status: 409, fields: { inicio: ['x'] }, message: 'm' }).horarioTomado,
    true,
  );

  assert.equal(
    lerErroPublico({ status: 409, message: 'Fale com a gente' }).texto,
    'Fale com a gente',
  );

  assert.deepEqual(lerErroPublico({ status: 400, fields: { telefone: ['Informe'] } }).campos, {
    telefone: 'Informe',
  });

  assert.match(lerErroPublico({ status: 429, retryAfter: 30 }).texto, /30 segundos/u);
  assert.equal(lerErroPublico({ status: 500 }).texto, T.erros.GENERICA);
  assert.equal(lerErroPublico(null), null);
});

test('aba do dono: nome do link, recursos do escopo sem repetir e URL absoluta', () => {
  const recursos = [
    { id: 'p1', tipo: 'profissional', nome: 'Ana', ativo: true },
    { id: 'p2', tipo: 'profissional', nome: 'Bia', ativo: false },
    { id: 'p3', tipo: 'profissional', nome: 'Caio', ativo: true },
    { id: 'u1', tipo: 'unidade', nome: 'Centro', ativo: true },
  ];
  const links = [{ escopo: 'profissional', recurso: { id: 'p1', nome: 'Ana' } }];

  assert.deepEqual(
    recursosDoEscopo(recursos, 'profissional', links).map((r) => r.id),
    ['p3'],
  );

  assert.deepEqual(
    recursosDoEscopo(recursos, 'unidade', links).map((r) => r.id),
    ['u1'],
  );

  assert.deepEqual(recursosDoEscopo(recursos, 'empresa', links), []);
  assert.equal(nomeDoLink({ escopo: 'empresa', recurso: null }), 'Toda a empresa');
  assert.equal(nomeDoLink(links[0]), 'Ana');
  assert.equal(empresaTemLink(links), false);

  assert.equal(
    urlCompleta('/agendar/abc', 'https://app.exemplo.com'),
    'https://app.exemplo.com/agendar/abc',
  );

  assert.equal(urlCompleta('https://x.com/agendar/a', 'https://y.com'), 'https://x.com/agendar/a');
});

const ESPERA_VALIDA = Object.freeze({
  dataDe: '2026-12-20',
  dataAte: '2026-12-26',
  nome: 'Maria',
  telefone: '(11) 98888-7777',
  aceite: true,
  hoje: '2026-12-18',
  diasMaximo: 62,
});

test('lista de espera: começa na semana sem horário, qualquer profissional e parte do dia', () => {
  assert.deepEqual(esperaInicial({ de: '2026-12-20', ate: '2026-12-26' }), {
    recursoId: '',
    dataDe: '2026-12-20',
    dataAte: '2026-12-26',
    periodo: 'qualquer',
  });
});

test('lista de espera: só os profissionais que atendem o serviço', () => {
  const profissionais = [
    { id: 'a', servicoIds: ['s1'] },
    { id: 'b', servicoIds: ['s2'] },
  ];

  assert.deepEqual(
    profissionaisDoServico(profissionais, 's1').map((p) => p.id),
    ['a'],
  );

  assert.deepEqual(profissionaisDoServico(undefined, 's1'), []);
});

test('lista de espera: validação local de dias, nome, WhatsApp e aceite', () => {
  assert.deepEqual(validarEsperaPublica(ESPERA_VALIDA), {});

  assert.deepEqual(
    Object.keys(
      validarEsperaPublica({
        ...ESPERA_VALIDA,
        dataDe: '',
        nome: ' ',
        telefone: '123',
        aceite: false,
      }),
    ).sort(),
    ['aceite', 'dataDe', 'nome', 'telefone'],
  );

  assert.equal(
    validarEsperaPublica({ ...ESPERA_VALIDA, dataAte: '2026-12-19' }).dataAte,
    T.erros.DATA_ATE,
  );

  assert.equal(
    validarEsperaPublica({ ...ESPERA_VALIDA, dataAte: '2027-03-30' }).dataAte,
    T.erros.PERIODO_LONGO(62),
  );

  assert.equal(
    validarEsperaPublica({ ...ESPERA_VALIDA, dataDe: '2026-12-01', dataAte: '2026-12-10' }).dataAte,
    T.erros.PASSADO,
  );

  assert.equal(
    validarEsperaPublica({ ...ESPERA_VALIDA, aceite: false }).aceite,
    T.erros.ACEITE_ESPERA,
  );
});

test('lista de espera: o corpo não leva unidade, pessoa nem origem; sem profissional, sem recursoId', () => {
  const espera = { recursoId: '', dataDe: '2026-12-20', dataAte: '2026-12-20', periodo: 'tarde' };
  const corpo = corpoDaEsperaPublica({
    servicoId: 's1',
    espera,
    nome: '  Maria ',
    telefone: ' (11) 98888-7777 ',
    chave: 'k1',
  });

  assert.deepEqual(corpo, {
    servicoId: 's1',
    dataDe: '2026-12-20',
    dataAte: '2026-12-20',
    periodo: 'tarde',
    nome: 'Maria',
    telefone: '(11) 98888-7777',
    aceite: true,
    chave: 'k1',
  });

  assert.equal(
    corpoDaEsperaPublica({
      servicoId: 's1',
      espera: { ...espera, recursoId: 'r1' },
      nome: 'Maria',
      telefone: '11988887777',
      chave: 'k2',
      isca: 'robo',
    }).site,
    'robo',
  );
});

test('lista de espera: erro de data volta no campo; recusa genérica vira texto', () => {
  const datas = lerErroPublico({
    status: 400,
    fields: { dataAte: ['Esse período já passou. Escolha outros dias.'] },
  });

  assert.deepEqual(datas.campos, { dataAte: 'Esse período já passou. Escolha outros dias.' });
  assert.equal(datas.texto, null);

  const recusa = lerErroPublico({
    status: 409,
    message: 'Não conseguimos pôr você na lista de espera pela página.',
  });

  assert.equal(recusa.texto, 'Não conseguimos pôr você na lista de espera pela página.');
  assert.equal(recusa.horarioTomado, false);
});
