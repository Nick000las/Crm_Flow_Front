import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  estadosValidosDoTipo,
  formatarDisponibilidade,
  instanteDeBrasilia,
  validarIncidente,
  valoresIniciaisDoIncidente,
} from './status-plataforma.js';

test('formatarDisponibilidade', () => {
  assert.equal(formatarDisponibilidade(99.03), '99,03%');
  assert.equal(formatarDisponibilidade(100), '100,00%');
  assert.equal(formatarDisponibilidade(null), 'sem dados');
});

test('estados por tipo e horário de Brasília', () => {
  assert.deepEqual(estadosValidosDoTipo('manutencao'), ['agendada', 'em_andamento', 'concluida']);
  assert.equal(estadosValidosDoTipo('incidente').length, 4);
  assert.equal(instanteDeBrasilia('2027-01-10', '14:30'), '2027-01-10T14:30:00-03:00');
  assert.equal(instanteDeBrasilia('2027-01-10', ''), null);
});

test('incidente: título, mensagem, componentes e impacto', () => {
  const resultado = validarIncidente(valoresIniciaisDoIncidente());

  assert.deepEqual(Object.keys(resultado.erros).sort(), ['componentes', 'mensagem', 'titulo']);

  const ok = validarIncidente({
    ...valoresIniciaisDoIncidente(),
    titulo: ' Lentidão ',
    mensagem: 'Investigando',
    componentes: ['api', 'desconhecido'],
  });

  assert.deepEqual(ok.corpo, {
    tipo: 'incidente',
    titulo: 'Lentidão',
    impacto: 'degradado',
    componentes: ['api'],
    mensagem: 'Investigando',
  });
});

test('manutenção exige início e fim, fim depois do início, impacto manutenção', () => {
  const base = {
    ...valoresIniciaisDoIncidente(),
    tipo: 'manutencao',
    impacto: 'manutencao',
    titulo: 'Janela',
    mensagem: 'Atualização do banco',
    componentes: ['banco'],
  };

  assert.ok(validarIncidente(base).erros.fimPrevisto);

  assert.equal(
    validarIncidente({
      ...base,
      inicioData: '2027-01-10',
      inicioHora: '22:00',
      fimData: '2027-01-10',
      fimHora: '21:00',
    }).erros.fimPrevisto,
    'O fim precisa ser depois do início.',
  );

  assert.ok(validarIncidente({ ...base, impacto: 'fora' }).erros.impacto);

  const ok = validarIncidente({
    ...base,
    inicioData: '2027-01-10',
    inicioHora: '22:00',
    fimData: '2027-01-11',
    fimHora: '00:30',
  });

  assert.equal(ok.corpo.inicioPrevisto, '2027-01-10T22:00:00-03:00');
  assert.equal(ok.corpo.fimPrevisto, '2027-01-11T00:30:00-03:00');
});
