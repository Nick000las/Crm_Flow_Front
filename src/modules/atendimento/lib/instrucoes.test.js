/**
 * @file Testes das regras puras das instruções do bot (CFG-04).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  contarCaracteres,
  EXEMPLOS_DE_INSTRUCOES,
  inserirExemplo,
  validarTextoDasInstrucoes,
} from './instrucoes.js';

const LIMITE = 4000;

describe('exemplos', () => {
  it('traz de 3 a 5 exemplos curtos, em texto puro e com ids únicos', () => {
    assert.ok(EXEMPLOS_DE_INSTRUCOES.length >= 3 && EXEMPLOS_DE_INSTRUCOES.length <= 5);

    const ids = new Set(EXEMPLOS_DE_INSTRUCOES.map((item) => item.id));

    assert.equal(ids.size, EXEMPLOS_DE_INSTRUCOES.length);

    for (const item of EXEMPLOS_DE_INSTRUCOES) {
      assert.ok(item.texto.length > 0 && item.texto.length <= 300, item.id);
      assert.equal(validarTextoDasInstrucoes(item.texto, LIMITE), null, item.id);
    }
  });
});

describe('validarTextoDasInstrucoes', () => {
  it('aceita texto puro, inclusive com "<" solto', () => {
    assert.equal(validarTextoDasInstrucoes('Não prometa prazo menor que 2 dias.', LIMITE), null);
    assert.equal(validarTextoDasInstrucoes('', LIMITE), null);
  });

  it('recusa HTML', () => {
    assert.match(validarTextoDasInstrucoes('<b>oi</b>', LIMITE), /HTML/);
    assert.match(validarTextoDasInstrucoes('<!-- x -->', LIMITE), /HTML/);
  });

  it('recusa acima do limite, no limite passa', () => {
    assert.equal(validarTextoDasInstrucoes('a'.repeat(LIMITE), LIMITE), null);
    assert.match(validarTextoDasInstrucoes('a'.repeat(LIMITE + 1), LIMITE), /4000/);
  });
});

describe('inserirExemplo', () => {
  it('em texto vazio, o exemplo entra sem separador', () => {
    assert.deepEqual(inserirExemplo('', 'Seja cordial.', LIMITE), {
      texto: 'Seja cordial.',
      cabe: true,
    });
  });

  it('em texto preenchido, separa por linha em branco', () => {
    assert.deepEqual(inserirExemplo('Primeiro.\n', 'Segundo.', LIMITE), {
      texto: 'Primeiro.\n\nSegundo.',
      cabe: true,
    });
  });

  it('não passa do limite e devolve o texto original', () => {
    const atual = 'a'.repeat(LIMITE - 2);

    assert.deepEqual(inserirExemplo(atual, 'Mais um trecho', LIMITE), {
      texto: atual,
      cabe: false,
    });
  });

  it('conta caracteres, não bytes', () => {
    assert.equal(contarCaracteres('ação'), 4);
  });
});
