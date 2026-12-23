import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { recusaPedeOutroHorario, textoDaRecusa } from './recusas.js';

const conflito = (motivo) => ({ status: 409, details: motivo ? { motivo } : undefined });

describe('recusas do C14', () => {
  it('cada motivo vira uma frase que diz o que fazer', () => {
    for (const motivo of [
      'passado',
      'antecedencia_minima',
      'antecedencia_maxima',
      'fora_do_expediente',
      'bloqueado',
      'ocupado',
      'limite_do_dia',
      'cancelada',
      'expirada',
    ]) {
      const texto = textoDaRecusa(conflito(motivo));

      assert.ok(texto && texto.length > 20, motivo);
      assert.ok(!texto.includes('_'), `${motivo}: sem código na tela`);
    }
  });

  it('o horário ocupado avisa que a agenda foi atualizada', () => {
    assert.match(textoDaRecusa(conflito('ocupado')), /ocupado.*Atualizamos a agenda/);
  });

  it('409 sem motivo conhecido cai na frase geral; outro status não é conflito', () => {
    assert.match(textoDaRecusa(conflito()), /Atualizamos a tela/);
    assert.match(textoDaRecusa(conflito('novo_motivo')), /Atualizamos a tela/);
    assert.equal(textoDaRecusa({ status: 400 }), null);
    assert.equal(textoDaRecusa(null), null);
  });

  it('cancelada e expirada não pedem outro horário', () => {
    assert.equal(recusaPedeOutroHorario(conflito('ocupado')), true);
    assert.equal(recusaPedeOutroHorario(conflito('cancelada')), false);
    assert.equal(recusaPedeOutroHorario({ status: 500 }), false);
  });
});
