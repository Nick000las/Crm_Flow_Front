import assert from 'node:assert/strict';
import { test } from 'node:test';

import { descreverRegua, lerRegua, REGUA_INICIAL, valoresDaRegua } from './regua.js';

const VALORES = valoresDaRegua(REGUA_INICIAL);

test('ida e volta: os avisos saem em ordem', () => {
  assert.deepEqual(lerRegua(VALORES), { dados: { ...REGUA_INICIAL, avisos: [0, 3, 7] } });
  assert.deepEqual(lerRegua({ ...VALORES, avisos: '7;0 3' }).dados.avisos, [0, 3, 7]);
});

test('sem suspender, suspensaoDias vai null, mesmo com o campo preenchido', () => {
  for (const acaoFinal of ['avisar', 'marcar']) {
    assert.equal(lerRegua({ ...VALORES, acaoFinal }).dados.suspensaoDias, null);
  }

  assert.equal(valoresDaRegua({ ...REGUA_INICIAL, suspensaoDias: null }).suspensaoDias, '');
});

test('a suspensão vem depois da carência e do último aviso', () => {
  for (const mudanca of [
    { suspensaoDias: '7' },
    { carenciaDias: '15' },
    { suspensaoDias: '' },
    { suspensaoDias: '91' },
  ]) {
    assert.deepEqual(Object.keys(lerRegua({ ...VALORES, ...mudanca }).erros), [
      'dados.suspensaoDias',
    ]);
  }
});

test('avisos: de 1 a 6, inteiros até 90, sem repetir', () => {
  for (const avisos of ['', '1,2,3,4,5,6,7', '3, 3', '91', '-1', 'a']) {
    assert.deepEqual(Object.keys(lerRegua({ ...VALORES, avisos }).erros), ['dados.avisos'], avisos);
  }
});

test('hora dos avisos: inteira, de 6 a 20', () => {
  for (const horaDosAvisos of ['6', '20']) {
    assert.equal(
      lerRegua({ ...VALORES, horaDosAvisos }).dados.horaDosAvisos,
      Number(horaDosAvisos),
    );
  }

  for (const horaDosAvisos of ['5', '21', '', '8,5', '8h']) {
    assert.deepEqual(
      Object.keys(lerRegua({ ...VALORES, horaDosAvisos }).erros),
      ['dados.horaDosAvisos'],
      horaDosAvisos,
    );
  }
});

test('regra antiga, sem a hora dos avisos: mostra e reenvia o padrão', () => {
  const { horaDosAvisos, ...antiga } = REGUA_INICIAL;

  assert.equal(valoresDaRegua(antiga).horaDosAvisos, '8');
  assert.equal(lerRegua(valoresDaRegua(antiga)).dados.horaDosAvisos, horaDosAvisos);
  assert.match(descreverRegua(antiga), /a partir das 8h\./);
});

test('a regra em português', () => {
  assert.equal(
    descreverRegua(REGUA_INICIAL),
    'Avisa por e-mail nestes dias depois do vencimento: 0, 3, 7, a partir das 8h. Marca como inadimplente depois de 3 dias, com acesso normal. Suspende o acesso com 15 dias de atraso.',
  );

  assert.match(
    descreverRegua({ carenciaDias: 0, avisos: [1], acaoFinal: 'avisar', suspensaoDias: null }),
    /Não marca nem suspende\.$/,
  );
});
