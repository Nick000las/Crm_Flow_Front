/** @file Testa os prazos, a regra de simulação e os textos do expurgo (S3-F03). */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { apagaMais, lerPrazos, mesmosPrazos, podeMudarExpurgo, podeVerExpurgo } from './expurgo.js';
import { TEXTOS_EXPURGO as T } from './expurgo-textos.js';

const LIMITES = { minimo: 1, maximo: 600 };

describe('lerPrazos', () => {
  it('lê os dois prazos', () => {
    assert.deepEqual(lerPrazos({ conversa: ' 12 ', midia: '6' }, LIMITES), {
      prazos: { mesesConversa: 12, mesesMidia: 6 },
      erros: {},
    });
  });

  it('recusa vazio, zero, fração, texto e acima do máximo', () => {
    for (const conversa of ['', '0', '1.5', 'x', '601', '-3']) {
      assert.equal(lerPrazos({ conversa, midia: '1' }, LIMITES).prazos, null);
    }
  });

  it('a mídia não passa da conversa', () => {
    assert.deepEqual(lerPrazos({ conversa: '6', midia: '7' }, LIMITES), {
      prazos: null,
      erros: { midia: T.midiaMaior },
    });
  });
});

describe('apagaMais', () => {
  const ligado = { ligado: true, mesesConversa: 12, mesesMidia: 6 };

  it('ligar ou encurtar apaga mais; alongar ou manter, não', () => {
    assert.equal(apagaMais({ ...ligado, ligado: false }, ligado), true);
    assert.equal(apagaMais(ligado, { mesesConversa: 11, mesesMidia: 6 }), true);
    assert.equal(apagaMais(ligado, { mesesConversa: 12, mesesMidia: 5 }), true);
    assert.equal(apagaMais(ligado, { mesesConversa: 24, mesesMidia: 6 }), false);
    assert.equal(apagaMais(ligado, ligado), false);
  });
});

describe('papéis, comparação e textos', () => {
  it('MASTER vê e não muda; OPERADOR não vê', () => {
    assert.deepEqual(
      ['DONO', 'MASTER', 'OPERADOR'].map((role) => [
        podeVerExpurgo({ role }),
        podeMudarExpurgo({ role }),
      ]),
      [
        [true, true],
        [true, false],
        [false, false],
      ],
    );
  });

  it('sem simulação nunca é igual', () => {
    assert.equal(mesmosPrazos(null, { mesesConversa: 1, mesesMidia: 1 }), false);
  });

  it('contagens no singular e no plural', () => {
    assert.equal(
      T.contagens({ conversas: 1, mensagens: 1200, midias: 0, contatos: 1 }),
      '1 conversa, 1.200 mensagens, 0 arquivos, 1 contato',
    );
  });
});
