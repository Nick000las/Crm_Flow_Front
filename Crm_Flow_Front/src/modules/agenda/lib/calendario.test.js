import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  dataValida,
  deslocarPeriodo,
  hojeNoFuso,
  horaDosMinutos,
  inicioDaSemana,
  janelaDaVisao,
  minutosDaHora,
  rotuloCurtoDoDia,
  rotuloDoPeriodo,
  somarDias,
} from './calendario.js';

describe('datas da agenda', () => {
  it('valida só datas que existem', () => {
    assert.equal(dataValida('2026-03-10'), true);
    assert.equal(dataValida('2026-02-30'), false);
    assert.equal(dataValida('10/03/2026'), false);
    assert.equal(dataValida(undefined), false);
  });

  it('hoje respeita o fuso do tenant', () => {
    const agora = new Date('2026-03-10T01:30:00Z');

    assert.equal(hojeNoFuso('America/Sao_Paulo', agora), '2026-03-09');
    assert.equal(hojeNoFuso('Asia/Tokyo', agora), '2026-03-10');
    assert.equal(hojeNoFuso('Fuso/Inexistente', agora), '2026-03-09');
  });

  it('soma dias virando mês e ano', () => {
    assert.equal(somarDias('2026-12-31', 1), '2027-01-01');
    assert.equal(somarDias('2026-03-01', -1), '2026-02-28');
  });

  it('a semana começa na segunda (domingo é o fim da semana anterior)', () => {
    assert.equal(inicioDaSemana('2026-03-10'), '2026-03-09');
    assert.equal(inicioDaSemana('2026-03-09'), '2026-03-09');
    assert.equal(inicioDaSemana('2026-03-15'), '2026-03-09');
  });

  it('a janela da visão e a navegação andam um dia ou uma semana', () => {
    assert.deepEqual(janelaDaVisao('dia', '2026-03-10'), { data: '2026-03-10', dias: 1 });
    assert.deepEqual(janelaDaVisao('semana', '2026-03-12'), { data: '2026-03-09', dias: 7 });
    assert.equal(deslocarPeriodo('dia', '2026-03-10', 1), '2026-03-11');
    assert.equal(deslocarPeriodo('semana', '2026-03-10', -1), '2026-03-03');
  });

  it('rótulos em português', () => {
    assert.equal(rotuloCurtoDoDia('2026-03-10'), 'ter, 10/03');
    assert.equal(rotuloDoPeriodo('dia', '2026-03-10'), 'terça-feira, 10 de março de 2026');
    assert.equal(rotuloDoPeriodo('semana', '2026-03-10'), '09/03 a 15/03/2026');
  });

  it('converte hora e minutos', () => {
    assert.equal(minutosDaHora('08:30'), 510);
    assert.equal(minutosDaHora('24:00'), 1440);
    assert.equal(horaDosMinutos(510), '08:30');
  });
});
