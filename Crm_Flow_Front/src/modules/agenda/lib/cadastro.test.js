import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  agruparRecursosPorTipo,
  alternarId,
  corpoDoRecurso,
  corpoDoServico,
  dividirAntecedencia,
  errosDoBack,
  formatarDuracao,
  lerInteiro,
  mesmosIds,
  montarBloqueio,
  montarRegra,
  ordenarRecursos,
  periodoDoBloqueio,
  regraParaOFormulario,
  resumoDaRegra,
  situacaoDoBloqueio,
  validarRecurso,
  validarServico,
} from './cadastro.js';

const FUSO = 'America/Sao_Paulo';

describe('lerInteiro', () => {
  it('aceita só dígitos', () => {
    assert.equal(lerInteiro(' 45 '), 45);
    assert.equal(lerInteiro('0'), 0);

    for (const ruim of ['', '4.5', '-3', 'abc', null, undefined]) {
      assert.equal(lerInteiro(ruim), null, String(ruim));
    }
  });
});

describe('recurso', () => {
  it('exige nome e limita o tamanho', () => {
    assert.ok(validarRecurso({ nome: '   ' }).nome);
    assert.ok(validarRecurso({ nome: 'x'.repeat(121) }).nome);
    assert.ok(validarRecurso({ nome: 'Ana', descricao: 'y'.repeat(2001) }).descricao);
    assert.deepEqual(validarRecurso({ nome: 'Ana' }), {});
  });

  it('criar leva o tipo; editar não leva (o tipo não muda)', () => {
    const valores = { tipo: 'profissional', nome: ' Ana ', descricao: '', unidadeId: 'u1' };

    assert.deepEqual(corpoDoRecurso(valores, { criando: true }), {
      tipo: 'profissional',
      nome: 'Ana',
      descricao: null,
      unidadeId: 'u1',
      ativo: true,
    });

    assert.deepEqual(corpoDoRecurso(valores, { criando: false }), {
      nome: 'Ana',
      descricao: null,
      unidadeId: 'u1',
    });
  });

  it('unidade nunca manda unidadeId (o back recusa); sem unidade manda null', () => {
    const unidade = { tipo: 'unidade', nome: 'Centro', descricao: 'x', unidadeId: 'u1' };

    assert.equal(corpoDoRecurso(unidade, { criando: true }).unidadeId, null);
    assert.ok(!('unidadeId' in corpoDoRecurso(unidade, { criando: false })));

    assert.equal(
      corpoDoRecurso({ tipo: 'sala', nome: 'S', descricao: '', unidadeId: '' }, { criando: false })
        .unidadeId,
      null,
    );
  });

  it('agrupa por tipo, em ordem de nome, sem grupos vazios', () => {
    const grupos = agruparRecursosPorTipo([
      { tipo: 'sala', nome: 'B' },
      { tipo: 'profissional', nome: 'Zé' },
      { tipo: 'profissional', nome: 'Ana' },
    ]);

    assert.deepEqual(
      grupos.map((g) => [g.tipo, g.itens.map((i) => i.nome)]),
      [
        ['profissional', ['Ana', 'Zé']],
        ['sala', ['B']],
      ],
    );
  });
});

describe('ordem dos recursos', () => {
  it('profissionais, depois salas, depois unidades; cada tipo por nome', () => {
    const ordenados = ordenarRecursos([
      { id: 'u', tipo: 'unidade', nome: 'Centro' },
      { id: 's', tipo: 'sala', nome: 'Sala 1' },
      { id: 'b', tipo: 'profissional', nome: 'Bia' },
      { id: 'a', tipo: 'profissional', nome: 'Ana' },
    ]);

    assert.deepEqual(
      ordenados.map((r) => r.id),
      ['a', 'b', 's', 'u'],
    );
  });
});

describe('serviço', () => {
  const ok = { nome: 'Consulta', duracao: '30', intervalo: '' };

  it('duração de 5 a 1440 e intervalo de 0 a 480', () => {
    assert.deepEqual(validarServico(ok), {});
    assert.ok(validarServico({ ...ok, duracao: '4' }).duracao);
    assert.ok(validarServico({ ...ok, duracao: '1441' }).duracao);
    assert.ok(validarServico({ ...ok, duracao: '' }).duracao);
    assert.ok(validarServico({ ...ok, duracao: '30,5' }).duracao);
    assert.ok(validarServico({ ...ok, intervalo: '481' }).intervalo);
    assert.ok(validarServico({ ...ok, nome: '' }).nome);
  });

  it('corpo com números e intervalo vazio = 0', () => {
    assert.deepEqual(corpoDoServico({ ...ok, descricao: ' ' }), {
      nome: 'Consulta',
      descricao: null,
      instrucoesDePreparo: null,
      duracaoMinutos: 30,
      intervaloMinutos: 0,
    });
  });

  it('formata duração', () => {
    assert.equal(formatarDuracao(45), '45 min');
    assert.equal(formatarDuracao(60), '1 h');
    assert.equal(formatarDuracao(90), '1 h 30 min');
  });

  it('alterna ids sem repetir e compara listas sem ordem', () => {
    assert.deepEqual(alternarId(['a'], 'b', true), ['a', 'b']);
    assert.deepEqual(alternarId(['a', 'b'], 'a', false), ['b']);
    assert.deepEqual(alternarId(['a'], 'a', true), ['a']);
    assert.equal(mesmosIds(['a', 'b'], ['b', 'a']), true);
    assert.equal(mesmosIds(['a'], ['a', 'b']), false);
  });
});

describe('bloqueio', () => {
  const base = {
    tipo: 'ferias',
    recursoId: 'r1',
    motivo: ' Férias ',
    diaInteiro: true,
    dataInicio: '2026-07-01',
    horaInicio: '',
    dataFim: '2026-07-15',
    horaFim: '',
  };

  it('dia inteiro vai da meia-noite do primeiro dia à meia-noite depois do último', () => {
    const { corpo, erros } = montarBloqueio(base, FUSO);

    assert.deepEqual(erros, {});

    assert.deepEqual(corpo, {
      recursoId: 'r1',
      tipo: 'ferias',
      motivo: 'Férias',
      inicio: '2026-07-01T03:00:00.000Z',
      fim: '2026-07-16T03:00:00.000Z',
    });
  });

  it('um dia só (início = fim) é válido no dia inteiro; empresa toda manda recursoId null', () => {
    const { corpo } = montarBloqueio(
      { ...base, recursoId: '', dataFim: '2026-07-01', motivo: '' },
      FUSO,
    );

    assert.equal(corpo.recursoId, null);
    assert.equal(corpo.motivo, null);
    assert.equal(corpo.fim, '2026-07-02T03:00:00.000Z');
  });

  it('com hora, usa a hora do relógio do tenant', () => {
    const { corpo } = montarBloqueio(
      { ...base, diaInteiro: false, dataFim: '2026-07-01', horaInicio: '08:00', horaFim: '12:00' },
      FUSO,
    );

    assert.equal(corpo.inicio, '2026-07-01T11:00:00.000Z');
    assert.equal(corpo.fim, '2026-07-01T15:00:00.000Z');
  });

  it('recusa fim antes do início, datas e horas vazias', () => {
    assert.ok(montarBloqueio({ ...base, dataFim: '2026-06-30' }, FUSO).erros.dataFim);
    assert.ok(montarBloqueio({ ...base, dataInicio: '' }, FUSO).erros.dataInicio);
    assert.ok(montarBloqueio({ ...base, dataFim: '' }, FUSO).erros.dataFim);

    const semHora = montarBloqueio(
      { ...base, diaInteiro: false, dataFim: '2026-07-01', horaInicio: '', horaFim: '' },
      FUSO,
    );

    assert.ok(semHora.erros.horaInicio && semHora.erros.horaFim);
    assert.equal(semHora.corpo, null);
  });

  it('mostra o período: dias inteiros em "a", com hora completa nos demais', () => {
    const inteiro = montarBloqueio(base, FUSO).corpo;

    assert.equal(periodoDoBloqueio(inteiro, FUSO), '01/07/2026 a 15/07/2026');

    assert.equal(
      periodoDoBloqueio(montarBloqueio({ ...base, dataFim: '2026-07-01' }, FUSO).corpo, FUSO),
      '01/07/2026',
    );

    assert.equal(
      periodoDoBloqueio({ inicio: '2026-07-01T11:00:00Z', fim: '2026-07-01T15:00:00Z' }, FUSO),
      '01/07/2026 08:00 a 01/07/2026 12:00',
    );
  });

  it('situação em relação a agora', () => {
    const b = { inicio: '2026-07-01T00:00:00Z', fim: '2026-07-03T00:00:00Z' };

    assert.equal(situacaoDoBloqueio(b, new Date('2026-06-30T00:00:00Z')), 'futuro');
    assert.equal(situacaoDoBloqueio(b, new Date('2026-07-02T00:00:00Z')), 'em_andamento');
    assert.equal(situacaoDoBloqueio(b, new Date('2026-07-03T00:00:00Z')), 'encerrado');
  });
});

describe('regra de antecedência e limite (AG-06)', () => {
  it('divide os minutos na maior unidade exata', () => {
    assert.deepEqual(dividirAntecedencia(0), { valor: '0', unidade: 'minutos' });
    assert.deepEqual(dividirAntecedencia(90), { valor: '90', unidade: 'minutos' });
    assert.deepEqual(dividirAntecedencia(120), { valor: '2', unidade: 'horas' });
    assert.deepEqual(dividirAntecedencia(2880), { valor: '2', unidade: 'dias' });
  });

  it('ida e volta: regra do back -> formulário -> corpo', () => {
    const regra = { antecedenciaMinimaMinutos: 120, antecedenciaMaximaDias: 60, limitePorDia: 8 };
    const { corpo, erros } = montarRegra(regraParaOFormulario(regra));

    assert.deepEqual(erros, {});
    assert.deepEqual(corpo, regra);
  });

  it('"sem limite" manda null e ignora o número digitado', () => {
    const form = {
      ...regraParaOFormulario({
        antecedenciaMinimaMinutos: 0,
        antecedenciaMaximaDias: null,
        limitePorDia: null,
      }),
      maximaDias: '999999',
      limitePorDia: 'abc',
    };

    assert.deepEqual(montarRegra(form).corpo, {
      antecedenciaMinimaMinutos: 0,
      antecedenciaMaximaDias: null,
      limitePorDia: null,
    });
  });

  it('converte a unidade e recusa fora dos limites do back', () => {
    const base = regraParaOFormulario({
      antecedenciaMinimaMinutos: 0,
      antecedenciaMaximaDias: 90,
      limitePorDia: null,
    });

    assert.equal(
      montarRegra({ ...base, minimaValor: '3', minimaUnidade: 'horas' }).corpo
        .antecedenciaMinimaMinutos,
      180,
    );

    assert.ok(montarRegra({ ...base, minimaValor: '366', minimaUnidade: 'dias' }).erros.minima);
    assert.ok(montarRegra({ ...base, minimaValor: '1,5' }).erros.minima);
    assert.ok(montarRegra({ ...base, maximaDias: '0' }).erros.maxima);
    assert.ok(montarRegra({ ...base, maximaDias: '731' }).erros.maxima);
    assert.ok(montarRegra({ ...base, semLimite: false, limitePorDia: '0' }).erros.limite);
    assert.ok(montarRegra({ ...base, semLimite: false, limitePorDia: '1001' }).erros.limite);
    assert.equal(montarRegra({ ...base, minimaValor: '' }).corpo.antecedenciaMinimaMinutos, 0);
  });

  it('resume a regra em frase', () => {
    assert.equal(
      resumoDaRegra({
        antecedenciaMinimaMinutos: 120,
        antecedenciaMaximaDias: 60,
        limitePorDia: 8,
      }),
      'mínimo de 2 horas de antecedência · até 60 dias à frente · até 8 atendimentos por dia',
    );

    assert.equal(
      resumoDaRegra({
        antecedenciaMinimaMinutos: 0,
        antecedenciaMaximaDias: null,
        limitePorDia: null,
      }),
      'sem antecedência mínima · sem limite de dias à frente · sem limite por dia',
    );

    assert.match(
      resumoDaRegra({
        antecedenciaMinimaMinutos: 1440,
        antecedenciaMaximaDias: 1,
        limitePorDia: 1,
      }),
      /mínimo de 1 dia de antecedência · até 1 dia à frente · até 1 atendimento por dia/,
    );
  });
});

describe('errosDoBack', () => {
  it('pega a primeira mensagem de cada campo', () => {
    assert.deepEqual(errosDoBack({ fields: { nome: ['Já existe', 'outra'], x: [] } }), {
      nome: 'Já existe',
    });

    assert.deepEqual(errosDoBack(null), {});
  });
});

describe('endereço, mapa e preparo (S3-A03)', () => {
  const unidade = { tipo: 'unidade', nome: 'Centro', descricao: '', unidadeId: '' };

  it('só a unidade manda endereço e link do mapa', () => {
    const corpo = corpoDoRecurso(
      { ...unidade, endereco: ' Rua A ', linkDoMapa: '' },
      { criando: false },
    );

    assert.equal(corpo.endereco, 'Rua A');
    assert.equal(corpo.linkDoMapa, null);
    assert.ok(!('endereco' in corpoDoRecurso({ ...unidade, tipo: 'sala' }, { criando: true })));
  });

  it('o link do mapa é só https e há limites de tamanho', () => {
    assert.deepEqual(validarRecurso({ ...unidade, linkDoMapa: 'https://maps.app.goo.gl/abc' }), {});

    for (const ruim of ['javascript:alert(1)', 'http://maps.google.com', 'maps.google.com']) {
      assert.ok(validarRecurso({ ...unidade, linkDoMapa: ruim }).linkDoMapa, ruim);
    }

    assert.ok(validarRecurso({ ...unidade, endereco: 'x'.repeat(301) }).endereco);

    assert.ok(
      validarServico({
        nome: 'Corte',
        duracao: '30',
        intervalo: '0',
        instrucoesDePreparo: 'x'.repeat(1001),
      }).instrucoesDePreparo,
    );
  });
});
