import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  agruparPorDia,
  copiarDia,
  corpoDoExpediente,
  DIAS_UTEIS,
  diasComExpediente,
  expedienteMudou,
  expedienteVazio,
  fimDoCampo,
  fimParaOCampo,
  minutosDaHora,
  pausasDoDia,
  proximoTurno,
  resumoDoDia,
  validarExpediente,
} from './expediente.js';

const turno = (inicio, fim, chave = `${inicio}-${fim}`) => ({ chave, inicio, fim });

describe('minutosDaHora', () => {
  it('lê HH:MM e aceita 24:00 como fim do dia', () => {
    assert.equal(minutosDaHora('08:30'), 510);
    assert.equal(minutosDaHora('24:00'), 1440);
  });

  it('recusa o que não é hora', () => {
    for (const ruim of ['', '8:30', '25:00', '24:01', '10:60', 'abc', null]) {
      assert.equal(minutosDaHora(ruim), null, String(ruim));
    }
  });
});

describe('fim à meia-noite', () => {
  it('24:00 do back aparece como 00:00 no campo e volta como 24:00', () => {
    assert.equal(fimParaOCampo('24:00'), '00:00');
    assert.equal(fimDoCampo('00:00'), '24:00');
    assert.equal(fimDoCampo('18:00'), '18:00');
  });
});

describe('agruparPorDia e corpoDoExpediente', () => {
  const doBack = [
    { diaSemana: 1, inicio: '14:00', fim: '18:00' },
    { diaSemana: 1, inicio: '08:00', fim: '12:00' },
    { diaSemana: 0, inicio: '09:00', fim: '24:00' },
  ];

  it('agrupa por dia (0 = domingo), em ordem de horário', () => {
    const porDia = agruparPorDia(doBack);

    assert.deepEqual(
      porDia[1].map((t) => t.inicio),
      ['08:00', '14:00'],
    );

    assert.equal(porDia[0][0].fim, '00:00');
    assert.deepEqual(porDia[2], []);
  });

  it('devolve ao back na ordem seg..dom, com 24:00 no fim da noite', () => {
    const { intervalos } = corpoDoExpediente(agruparPorDia(doBack));

    assert.deepEqual(intervalos, [
      { diaSemana: 1, inicio: '08:00', fim: '12:00' },
      { diaSemana: 1, inicio: '14:00', fim: '18:00' },
      { diaSemana: 0, inicio: '09:00', fim: '24:00' },
    ]);
  });

  it('ida e volta não muda nada; sem turnos manda lista vazia', () => {
    assert.equal(expedienteMudou(agruparPorDia(doBack), agruparPorDia(doBack)), false);
    assert.equal(expedienteMudou(agruparPorDia(doBack), expedienteVazio()), true);
    assert.deepEqual(corpoDoExpediente(expedienteVazio()), { intervalos: [] });
  });
});

describe('validarExpediente', () => {
  it('aceita turnos que se encostam nas pontas (almoço sem folga)', () => {
    const porDia = { ...expedienteVazio(), 1: [turno('08:00', '12:00'), turno('12:00', '18:00')] };

    assert.equal(validarExpediente(porDia).valido, true);
  });

  it('acusa sobreposição no turno de baixo e no dia', () => {
    const porDia = {
      ...expedienteVazio(),
      2: [turno('08:00', '12:00', 'a'), turno('11:00', '15:00', 'b')],
    };
    const resultado = validarExpediente(porDia);

    assert.equal(resultado.valido, false);
    assert.match(resultado.turnos.b, /sobrep/);
    assert.match(resultado.dias[2], /sobrep/);
    assert.equal(resultado.turnos.a, undefined);
  });

  it('acusa sobreposição mesmo com os turnos fora de ordem na tela', () => {
    const porDia = {
      ...expedienteVazio(),
      3: [turno('14:00', '18:00', 'x'), turno('13:00', '15:00', 'y')],
    };

    assert.equal(validarExpediente(porDia).valido, false);
  });

  it('turnos de dias diferentes não se sobrepõem', () => {
    const porDia = {
      ...expedienteVazio(),
      1: [turno('08:00', '12:00')],
      2: [turno('08:00', '12:00')],
    };

    assert.equal(validarExpediente(porDia).valido, true);
  });

  it('fim antes do início, igual ao início e hora vazia são erros do turno', () => {
    const porDia = {
      ...expedienteVazio(),
      1: [turno('12:00', '08:00', 'a'), turno('09:00', '09:00', 'b'), turno('', '10:00', 'c')],
    };
    const { turnos, valido } = validarExpediente(porDia);

    assert.equal(valido, false);
    assert.ok(turnos.a && turnos.b && turnos.c);
  });

  it('00:00 no fim vale meia-noite: 18:00 às 00:00 é válido', () => {
    const porDia = { ...expedienteVazio(), 5: [turno('18:00', '00:00')] };

    assert.equal(validarExpediente(porDia).valido, true);
  });

  it('passa de 70 turnos na semana: erro geral', () => {
    const muitos = Array.from({ length: 11 }, (_, i) =>
      turno(`${String(i).padStart(2, '0')}:00`, `${String(i).padStart(2, '0')}:30`),
    );
    const porDia = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, muitos]));
    const resultado = validarExpediente(porDia);

    assert.equal(resultado.valido, false);
    assert.match(resultado.geral, /70/);
  });
});

describe('copiarDia', () => {
  it('copia para os destinos com chaves novas, sem mexer na origem nem nos outros dias', () => {
    const base = {
      ...expedienteVazio(),
      1: [turno('08:00', '12:00', 'k1')],
      6: [turno('09:00', '10:00')],
    };
    const copia = copiarDia(base, 1, DIAS_UTEIS);

    assert.equal(diasComExpediente(copia), 6);
    assert.equal(copia[3][0].inicio, '08:00');
    assert.notEqual(copia[3][0].chave, 'k1');
    assert.equal(copia[1][0].chave, 'k1');
    assert.equal(copia[6][0].inicio, '09:00');
    assert.deepEqual(base[2], []);
  });

  it('copiar um dia fechado fecha os destinos', () => {
    const base = { ...expedienteVazio(), 2: [turno('08:00', '12:00')] };

    assert.deepEqual(copiarDia(base, 1, [2])[2], []);
  });
});

describe('proximoTurno, resumoDoDia e pausasDoDia', () => {
  it('sugere o expediente comum num dia vazio e depois do último turno nos demais', () => {
    const primeiro = proximoTurno([]);

    assert.deepEqual([primeiro.inicio, primeiro.fim], ['08:00', '12:00']);

    const seguinte = proximoTurno([turno('08:00', '12:00')]);

    assert.deepEqual([seguinte.inicio, seguinte.fim], ['13:00', '17:00']);
  });

  it('resume o dia e acha a pausa entre os turnos', () => {
    const dia = [turno('08:00', '12:00'), turno('14:00', '18:00')];

    assert.equal(resumoDoDia(dia), '08:00 às 12:00 · 14:00 às 18:00');
    assert.equal(resumoDoDia([]), 'Fechado');
    assert.deepEqual(pausasDoDia(dia), [{ inicio: '12:00', fim: '14:00' }]);
    assert.deepEqual(pausasDoDia([turno('08:00', '12:00'), turno('12:00', '18:00')]), []);
  });
});
