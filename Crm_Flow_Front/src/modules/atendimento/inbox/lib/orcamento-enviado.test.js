import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { rotuloDoOrcamentoEnviado } from './orcamento-enviado.js';

describe('rótulo do orçamento enviado pelo bot (S2-D04)', () => {
  it('com número: "Orçamento nº X enviado"', () => {
    assert.equal(rotuloDoOrcamentoEnviado({ numero: 3 }), 'Orçamento nº 3 enviado');
  });

  it('sem número válido: rótulo genérico', () => {
    assert.equal(rotuloDoOrcamentoEnviado({ numero: null }), 'Orçamento enviado');
    assert.equal(rotuloDoOrcamentoEnviado({ numero: 0 }), 'Orçamento enviado');
  });

  it('mensagem comum: sem rótulo', () => {
    assert.equal(rotuloDoOrcamentoEnviado(null), null);
    assert.equal(rotuloDoOrcamentoEnviado(undefined), null);
  });
});
