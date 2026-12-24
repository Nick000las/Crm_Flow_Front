/**
 * @file Testes das regras puras do horário de atendimento e dos feriados (EQP-01).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  cruzaMeiaNoite,
  diasEditaveis,
  feriadosEditaveis,
  feriadosParaGravar,
  nomeDoFuso,
  semanaParaGravar,
  validarFeriados,
  validarSemana,
} from './horario.js';

const dia = (numero, ...intervalos) => ({
  dia: numero,
  intervalos: intervalos.map(([inicio, fim]) => ({ inicio, fim })),
});

const errosDe = (...semana) => Object.values(validarSemana(diasEditaveis(semana)));

describe('nome do fuso', () => {
  it('diz o fuso como a pessoa fala; o que não conhece, mostra como veio', () => {
    assert.equal(nomeDoFuso('America/Sao_Paulo'), 'horário de Brasília');
    assert.equal(nomeDoFuso('America/Manaus'), 'horário do Amazonas');
    assert.equal(nomeDoFuso('X/Y'), 'fuso X/Y');
  });
});

describe('semana', () => {
  it('grava só os dias com intervalo, em ordem de início', () => {
    const semana = [dia(1, ['13:00', '18:00'], ['08:00', '12:00'])];

    assert.deepEqual(semanaParaGravar(diasEditaveis(semana)), [
      dia(1, ['08:00', '12:00'], ['13:00', '18:00']),
    ]);
  });

  it('fim 00:00 vira 24:00', () => {
    const semana = [dia(6, ['18:00', '00:00']), dia(0, ['00:00', '08:00'])];
    const dias = diasEditaveis(semana);

    assert.deepEqual(validarSemana(dias), {});
    assert.deepEqual(semanaParaGravar(dias)[1], dia(6, ['18:00', '24:00']));
  });

  it('aceita 24:00, o dia inteiro e turno que cruza a meia-noite', () => {
    assert.deepEqual(errosDe(dia(1, ['00:00', '24:00']), dia(2, ['22:00', '02:00'])), []);
    assert.deepEqual(errosDe(dia(2, ['22:00', '02:00']), dia(3, ['02:00', '08:00'])), []);
    assert.equal(cruzaMeiaNoite({ inicio: '22:00', fim: '02:00' }), true);
    assert.equal(cruzaMeiaNoite({ inicio: '22:00', fim: '00:00' }), false);
    assert.equal(cruzaMeiaNoite({ inicio: '22:00', fim: '24:00' }), false);
  });

  it('recusa incompleto e fim igual ao início', () => {
    assert.match(errosDe(dia(1, ['08:00', '']))[0], /início e o fim/);
    assert.match(errosDe(dia(1, ['00:00', '00:00']))[0], /diferente/);
  });

  it('recusa sobreposição no mesmo dia, inclusive intervalo contido', () => {
    const erros = errosDe(dia(1, ['08:00', '18:00'], ['09:00', '10:00'], ['11:00', '12:00']));

    assert.equal(erros.length, 2);
  });

  it('recusa sobreposição com o turno da véspera, também de sábado para domingo', () => {
    const dias = diasEditaveis([dia(6, ['22:00', '03:00']), dia(0, ['02:00', '08:00'])]);

    assert.deepEqual(validarSemana(dias), {
      [dias[0][0].id]: 'Sobrepõe o turno de Sábado que passa da meia-noite.',
    });
  });
});

describe('feriados', () => {
  it('exige data real, sem repetir, e nome dentro do limite', () => {
    const linhas = feriadosEditaveis([
      { data: '2026-12-25', nome: 'Natal', repetir: true },
      { data: '2026-12-25', nome: '  ', repetir: false },
      { data: '2026-02-30', nome: 'abcdef', repetir: false },
    ]);

    assert.deepEqual(Object.values(validarFeriados(linhas, 5)), [
      { data: 'Já há um feriado nesta data.', nome: 'Informe o nome do feriado.' },
      { data: 'Informe uma data válida.', nome: 'Use até 5 caracteres.' },
    ]);
  });

  it('grava sem o id local e com o nome aparado', () => {
    const linhas = feriadosEditaveis([{ data: '2026-12-25', nome: ' Natal ', repetir: true }]);

    assert.deepEqual(feriadosParaGravar(linhas), [
      { data: '2026-12-25', nome: 'Natal', repetir: true },
    ]);
  });
});
