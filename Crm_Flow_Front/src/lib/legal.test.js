import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  aceitaveis,
  ehAceitePendente,
  formatarDataLegal,
  pendenciasLegais,
  rotuloDoDocumento,
  temAceitePendente,
} from './legal.js';

const privacidade = {
  documentoId: 'p',
  tipo: 'privacidade',
  versao: 1,
  quemAceita: 'usuario',
  podeAceitar: true,
};
const termos = {
  documentoId: 't',
  tipo: 'termos_uso',
  versao: 2,
  quemAceita: 'dono',
  podeAceitar: false,
};

test('pendenciasLegais tolera usuário sem legal', () => {
  assert.deepEqual(pendenciasLegais(null), { pendentes: [], aguardandoDono: false });
  assert.deepEqual(pendenciasLegais({ role: 'DONO' }), { pendentes: [], aguardandoDono: false });
  assert.equal(temAceitePendente({ legal: { pendentes: [], aguardandoDono: false } }), false);
});

test('pendenciasLegais descarta itens sem documentoId', () => {
  const user = { legal: { pendentes: [privacidade, { tipo: 'dpa' }], aguardandoDono: true } };

  assert.deepEqual(pendenciasLegais(user), { pendentes: [privacidade], aguardandoDono: true });
  assert.equal(temAceitePendente(user), true);
});

test('aceitaveis deixa só o que o usuário pode aceitar', () => {
  assert.deepEqual(aceitaveis([privacidade, termos]), [privacidade]);
});

test('rótulos, código e data', () => {
  assert.equal(rotuloDoDocumento('dpa'), 'Acordo de tratamento de dados (DPA)');
  assert.equal(rotuloDoDocumento('novo'), 'novo');
  assert.equal(ehAceitePendente({ code: 'ACEITE_LEGAL_PENDENTE' }), true);
  assert.equal(ehAceitePendente({ code: 'FORBIDDEN' }), false);
  assert.equal(formatarDataLegal('2027-01-10T03:00:00.000Z'), '10/01/2027');
  assert.equal(formatarDataLegal('2027-01-10T02:00:00.000Z'), '09/01/2027');
  assert.equal(formatarDataLegal(null), '—');
});
