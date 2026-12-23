/**
 * @file Testa as regras puras das mensagens automáticas: valores, corpo e validação.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  corpoDasMensagens,
  validarMensagens,
  valoresDasMensagens,
} from './mensagens-automaticas.js';

const LIMITES = { texto: 1000, horasMinimo: 1, horasMaximo: 23 };
const VAZIO = valoresDasMensagens({ inatividadeHoras: null });

describe('mensagens automáticas', () => {
  it('converte as horas entre texto e número', () => {
    assert.equal(valoresDasMensagens({ inatividadeHoras: 3 }).inatividadeHoras, '3');
    assert.equal(VAZIO.inatividadeHoras, '');
    assert.equal(corpoDasMensagens(VAZIO).inatividadeHoras, null);
    assert.equal(corpoDasMensagens({ ...VAZIO, boasVindas: '  Oi  ' }).boasVindas, 'Oi');
  });

  it('aceita tudo vazio (desligado) e o par texto e horas', () => {
    assert.deepEqual(validarMensagens(VAZIO, LIMITES), {});

    assert.deepEqual(
      validarMensagens({ ...VAZIO, inatividade: 'Tchau', inatividadeHoras: '2' }, LIMITES),
      {},
    );
  });

  it('aponta o campo errado', () => {
    const casos = [
      [{ boasVindas: 'a'.repeat(LIMITES.texto + 1) }, 'boasVindas'],
      [{ foraDoHorario: '<b>oi</b>' }, 'foraDoHorario'],
      [{ inatividade: 'Tchau' }, 'inatividadeHoras'],
      [{ inatividadeHoras: '2' }, 'inatividade'],
      [{ inatividade: 'Tchau', inatividadeHoras: '24' }, 'inatividadeHoras'],
      [{ inatividade: 'Tchau', inatividadeHoras: '1.5' }, 'inatividadeHoras'],
    ];

    for (const [valores, campo] of casos) {
      assert.deepEqual(Object.keys(validarMensagens({ ...VAZIO, ...valores }, LIMITES)), [campo]);
    }
  });
});
