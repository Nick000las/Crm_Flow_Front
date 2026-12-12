import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  documentoParaEnvio,
  mensagemDoConflito,
  proximaVersao,
  seloDoDocumento,
} from './documentos-legais.js';

const AGORA = new Date('2026-12-11T15:00:00.000Z');
const base = { tipo: 'termos_uso', conteudo: '  # Termos\n', quando: 'agora', data: '', hora: '' };

test('"agora" omite vigenteDesde e apara o texto', () => {
  assert.deepEqual(documentoParaEnvio(base, AGORA), {
    corpo: { tipo: 'termos_uso', conteudo: '# Termos' },
  });
});

test('data futura vai em horário de Brasília', () => {
  const { corpo } = documentoParaEnvio(
    { ...base, quando: 'data', data: '2027-01-10', hora: '00:00' },
    AGORA,
  );

  assert.equal(corpo.vigenteDesde, '2027-01-10T00:00:00-03:00');
});

test('data passada, data vazia, tipo e texto inválidos dão erro', () => {
  const passada = documentoParaEnvio(
    { ...base, quando: 'data', data: '2026-12-11', hora: '11:00' },
    AGORA,
  );

  assert.match(passada.erros.vigenteDesde, /futuro/);

  const { erros } = documentoParaEnvio(
    { tipo: 'outro', conteudo: '   ', quando: 'data', data: '', hora: '' },
    AGORA,
  );

  assert.deepEqual(Object.keys(erros).sort(), ['conteudo', 'tipo', 'vigenteDesde']);
});

test('selo e próxima versão', () => {
  assert.equal(seloDoDocumento({ vigente: true, agendada: false }), 'vigente');
  assert.equal(seloDoDocumento({ vigente: false, agendada: true }), 'agendada');
  assert.equal(seloDoDocumento({ vigente: false, agendada: false }), null);

  const itens = [
    { tipo: 'dpa', versao: 3 },
    { tipo: 'dpa', versao: 2 },
    { tipo: 'termos_ia', versao: 1 },
  ];

  assert.equal(proximaVersao(itens, 'dpa'), 4);
  assert.equal(proximaVersao(itens, 'privacidade'), 1);
});

test('mensagemDoConflito usa a versão do details', () => {
  assert.match(
    mensagemDoConflito({ details: { versao: 2, vigenteDesde: '2027-01-10T03:00:00.000Z' } }),
    /versão 2.*10\/01\/2027/,
  );

  assert.match(mensagemDoConflito({}), /última versão/);
});
