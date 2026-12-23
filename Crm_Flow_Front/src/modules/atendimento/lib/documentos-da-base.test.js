import assert from 'node:assert/strict';
import { test } from 'node:test';

import { descricaoDaMudanca, problemaNoArquivo } from './documentos-da-base.js';

test('arquivo: exige escolha, extensão aceita e tamanho', () => {
  assert.equal(problemaNoArquivo(null), 'Escolha um arquivo.');
  assert.equal(problemaNoArquivo({ name: 'a.exe', size: 1 }), 'Envie um PDF, DOCX ou TXT.');

  assert.equal(
    problemaNoArquivo({ name: 'a.PDF', size: 2097153 }, 2097152),
    'O arquivo passa de 2 MB.',
  );

  assert.equal(problemaNoArquivo({ name: 'a.txt', size: 1 }), null);
});

test('mudança: datas em pt-BR, trecho identificado ou recriado', () => {
  const base = { campo: 'validade', antes: null, depois: '2026-12-31', trechoId: null };

  assert.equal(descricaoDaMudanca(base), 'Validade: sem data → 31/12/2026');

  assert.equal(
    descricaoDaMudanca({ ...base, trechoId: 't', posicaoDoTrecho: 1 }),
    'Validade da parte 2: sem data → 31/12/2026',
  );

  assert.match(
    descricaoDaMudanca({ ...base, trechoId: 't', posicaoDoTrecho: null }),
    /parte que não existe mais/,
  );

  assert.equal(
    descricaoDaMudanca({ campo: 'categoria', antes: 'geral', depois: 'faq', trechoId: null }),
    'Categoria: geral → faq',
  );
});
