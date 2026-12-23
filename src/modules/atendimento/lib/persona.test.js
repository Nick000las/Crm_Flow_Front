/**
 * @file Testa as regras puras do tom e do nome do assistente: validação e prévia.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { OPCOES_DE_TOM, previaDaPersona, TONS, validarPersona } from './persona.js';

const LIMITE = 40;

describe('validarPersona', () => {
  it('aceita um nome dentro do limite e um tom da lista', () => {
    assert.deepEqual(validarPersona({ nomeAssistente: 'Luna', tom: TONS.FORMAL }, LIMITE), {});
  });

  it('nome vazio ou só com espaços: erro no campo do nome', () => {
    for (const nomeAssistente of ['', '   ']) {
      assert.ok(validarPersona({ nomeAssistente, tom: TONS.NEUTRO }, LIMITE).nomeAssistente);
    }
  });

  it('nome acima do limite recusa; no limite exato passa', () => {
    const noLimite = 'a'.repeat(LIMITE);
    const acima = 'a'.repeat(LIMITE + 1);

    assert.deepEqual(validarPersona({ nomeAssistente: noLimite, tom: TONS.NEUTRO }, LIMITE), {});

    assert.match(
      validarPersona({ nomeAssistente: acima, tom: TONS.NEUTRO }, LIMITE).nomeAssistente,
      /até 40 caracteres/,
    );
  });

  it('tom fora da lista recusa', () => {
    assert.ok(validarPersona({ nomeAssistente: 'Luna', tom: 'amigavel' }, LIMITE).tom);
  });

  it('o padrão do limite é 40 quando não é informado', () => {
    assert.ok(validarPersona({ nomeAssistente: 'a'.repeat(41), tom: TONS.NEUTRO }).nomeAssistente);
  });
});

describe('OPCOES_DE_TOM', () => {
  it('tem uma frase de exemplo para cada tom do contrato', () => {
    assert.deepEqual(
      OPCOES_DE_TOM.map((opcao) => opcao.valor),
      [TONS.FORMAL, TONS.NEUTRO, TONS.DESCONTRAIDO],
    );

    for (const opcao of OPCOES_DE_TOM) {
      assert.ok(opcao.exemplo.length > 0);
    }
  });
});

describe('previaDaPersona', () => {
  it('o autor é o nome digitado e o texto é a frase do tom escolhido', () => {
    assert.deepEqual(previaDaPersona({ nomeAssistente: '  Luna ', tom: TONS.DESCONTRAIDO }), {
      autor: 'Luna',
      texto: OPCOES_DE_TOM[2].exemplo,
    });
  });

  it('nome em branco mostra o padrão "Assistente" na prévia', () => {
    assert.equal(previaDaPersona({ nomeAssistente: '  ', tom: TONS.FORMAL }).autor, 'Assistente');
  });

  it('tom desconhecido cai no neutro', () => {
    assert.equal(
      previaDaPersona({ nomeAssistente: 'Luna', tom: 'x' }).texto,
      OPCOES_DE_TOM[1].exemplo,
    );
  });
});
