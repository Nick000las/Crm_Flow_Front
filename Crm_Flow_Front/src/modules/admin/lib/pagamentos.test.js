import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  duplicadosDoErro,
  ehAvisoDeDuplicidade,
  formatarData,
  hojeEmSaoPaulo,
  pagamentoParaEnvio,
} from './pagamentos.js';

const HOJE = '2026-12-10';
const base = {
  reais: '199,00',
  pagoEm: HOJE,
  vencimento: '2026-12-15',
  forma: 'pix',
  observacao: '',
};

test('hojeEmSaoPaulo usa o dia de São Paulo, não o de UTC', () => {
  assert.equal(hojeEmSaoPaulo(new Date('2026-12-11T02:30:00Z')), '2026-12-10');
  assert.equal(hojeEmSaoPaulo(new Date('2026-12-11T03:30:00Z')), '2026-12-11');
});

test('formatarData não desloca o dia', () => {
  assert.equal(formatarData('2026-12-05'), '05/12/2026');
  assert.equal(formatarData(null), '—');
});

test('pagamentoParaEnvio converte reais em centavos e omite observação vazia', () => {
  assert.deepEqual(pagamentoParaEnvio(base, HOJE), {
    corpo: { valorCentavos: 19900, pagoEm: HOJE, vencimento: '2026-12-15', forma: 'pix' },
  });
});

test('pagamentoParaEnvio manda a observação aparada', () => {
  const { corpo } = pagamentoParaEnvio({ ...base, observacao: '  Pago ao sócio ' }, HOJE);

  assert.equal(corpo.observacao, 'Pago ao sócio');
});

test('pagamentoParaEnvio recusa valor zero, data futura e campos vazios', () => {
  const { erros } = pagamentoParaEnvio(
    { reais: '0,00', pagoEm: '2026-12-11', vencimento: '', forma: 'cheque', observacao: '' },
    HOJE,
  );

  assert.deepEqual(Object.keys(erros).sort(), ['forma', 'pagoEm', 'valorCentavos', 'vencimento']);
  assert.match(erros.pagoEm, /futuro/);
});

test('ehAvisoDeDuplicidade e duplicadosDoErro leem o 409', () => {
  const erro = {
    code: 'DUPLICATE_WARNING',
    details: { duplicados: [{ id: 'a', valorCentavos: 19900 }, { semId: true }] },
  };

  assert.equal(ehAvisoDeDuplicidade(erro), true);
  assert.equal(ehAvisoDeDuplicidade({ code: 'RESOURCE_CONFLICT' }), false);
  assert.deepEqual(duplicadosDoErro(erro), [{ id: 'a', valorCentavos: 19900 }]);
  assert.deepEqual(duplicadosDoErro({ details: null }), []);
});
