import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  acessosDoInicio,
  agendaDoDia,
  conversasPrioritarias,
  diasDeAtraso,
  distribuirPaineis,
  etapasDoFunil,
  minutosDesde,
  quadrosDoInicio,
  responsavelDoRecorte,
} from './painel-do-dia.js';

const AGORA = Date.parse('2026-12-23T15:00:00.000Z');

describe('painel do dia', () => {
  it('mostra só o que o menu da pessoa tem, e leads esfriando só com a flag', () => {
    const modulos = [{ key: 'crm', pages: [{ key: 'leads' }, { key: 'negocios' }] }];
    const semFlag = acessosDoInicio(modulos, { featuresAtivas: [] });

    assert.deepEqual(
      Object.keys(semFlag).filter((chave) => semFlag[chave]),
      ['leads', 'funil'],
    );

    assert.equal(acessosDoInicio(modulos, { featuresAtivas: ['crm.inatividade'] }).esfriando, true);
  });

  it('recorta pelo responsável só para o operador', () => {
    assert.equal(responsavelDoRecorte({ id: 'u1', role: 'OPERADOR' }), 'u1');
    assert.equal(responsavelDoRecorte({ id: 'u1', role: 'DONO' }), null);
  });

  it('junta tudo numa área quando falta um dos lados', () => {
    assert.deepEqual(distribuirPaineis({ conversas: true, agenda: true }), {
      principal: ['conversas'],
      lateral: ['agenda'],
    });

    assert.deepEqual(distribuirPaineis({ funil: true, quadros: true }), {
      principal: ['funil', 'quadros'],
      lateral: [],
    });
  });

  it('prioriza quem espera a equipe e só depois as sem responsável', () => {
    assert.equal(
      conversasPrioritarias({ aguardandoHumano: 2, semDono: 9 }).filtro,
      'aguardando_humano',
    );

    assert.deepEqual(conversasPrioritarias({ aguardandoHumano: 0, semDono: 9 }), {
      filtro: 'sem_dono',
      quantidade: 9,
    });

    assert.equal(conversasPrioritarias({ aguardandoHumano: 0, semDono: 0 }), null);
    assert.equal(conversasPrioritarias(undefined), null);
  });

  it('conta minutos de espera e dias de atraso', () => {
    assert.equal(minutosDesde('2026-12-23T14:48:30.000Z', AGORA), 11);
    assert.equal(minutosDesde(null, AGORA), null);
    assert.equal(diasDeAtraso('2026-12-20', '2026-12-23'), 3);
    assert.equal(diasDeAtraso('2026-12-20T00:00:00.000Z', '2026-12-23'), 3);
    assert.equal(diasDeAtraso('2026-12-23', '2026-12-23'), null);
    assert.equal(diasDeAtraso(null, '2026-12-23'), null);
  });

  it('deixa na agenda só o que ainda não terminou, sem as canceladas', () => {
    const reserva = (id, inicio, fim, estado = 'confirmada') => ({ id, inicio, fim, estado });
    const { proximas, total } = agendaDoDia(
      [
        reserva('depois', '2026-12-23T17:00:00.000Z', '2026-12-23T18:00:00.000Z'),
        reserva('agora', '2026-12-23T14:30:00.000Z', '2026-12-23T15:30:00.000Z'),
        reserva('passou', '2026-12-23T12:00:00.000Z', '2026-12-23T13:00:00.000Z'),
        reserva('caiu', '2026-12-23T16:00:00.000Z', '2026-12-23T17:00:00.000Z', 'cancelada'),
      ],
      AGORA,
    );

    assert.equal(total, 3);

    assert.deepEqual(
      proximas.map(({ id, emAndamento }) => [id, emAndamento]),
      [
        ['agora', true],
        ['depois', false],
      ],
    );
  });

  it('soma só as etapas abertas e ativas', () => {
    const { etapas, total } = etapasDoFunil({
      status: [
        { key: 'a', label: 'Novo', category: 'aberto', ativo: true, usos: 8 },
        { key: 'b', label: 'Proposta', category: 'aberto', ativo: true, usos: 2 },
        { key: 'c', label: 'Antiga', category: 'aberto', ativo: false, usos: 5 },
        { key: 'd', label: 'Ganho', category: 'ganho', ativo: true, usos: 30 },
      ],
    });

    assert.equal(total, 10);

    assert.deepEqual(
      etapas.map(({ proporcao }) => proporcao),
      [1, 0.25],
    );

    assert.equal(etapasDoFunil(null).total, 0);
  });

  it('põe os quadros recentes primeiro, sem repetir nem mostrar o que perdeu acesso', () => {
    const recentes = [
      { id: 'board:b9', path: '/kanban?quadro=b9', label: 'Sem acesso', kind: 'board' },
      { id: 'pipeline:p1', path: '/crm/negocios?pipeline=p1', label: 'Vendas', kind: 'pipeline' },
    ];
    const boards = [
      { id: 'b1', nome: 'Operação' },
      { quadroRef: 'p1', nome: 'Vendas', modo: 'entidade', boardType: 'crm_oportunidades' },
    ];

    assert.deepEqual(
      quadrosDoInicio(recentes, boards, 6).map(({ id, recente }) => [id, recente]),
      [
        ['pipeline:p1', true],
        ['board:b1', false],
      ],
    );

    assert.equal(quadrosDoInicio(recentes, undefined, 6).length, 2);
    assert.equal(quadrosDoInicio(recentes, boards, 1).length, 1);
  });
});
