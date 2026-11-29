import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  formatarBytes,
  larguraDaBarra,
  nivelDoUso,
  normalizarResumo,
  textoDoPercentual,
  textoDosArquivos,
  textoDoUso,
} from './armazenamento.js';

// Intl usa espaço comum entre número e unidade aqui (a unidade é nossa).
test('formatarBytes: GB decimal a partir de 10⁹, com até 2 casas', () => {
  assert.equal(formatarBytes(10_000_000_000), '10 GB');
  assert.equal(formatarBytes(5_370_000_000), '5,37 GB');
  assert.equal(formatarBytes(1_000_000_000), '1 GB');
});

test('formatarBytes: MB abaixo de 1 GB, com até 1 casa', () => {
  assert.equal(formatarBytes(999_000_000), '999 MB');
  assert.equal(formatarBytes(12_345_678), '12,3 MB');
  assert.equal(formatarBytes(0), '0 MB');
});

test('formatarBytes: arquivo pequeno não vira "0 MB"', () => {
  assert.equal(formatarBytes(500), '< 0,1 MB');
});

test('formatarBytes: sem número ou negativo, traço', () => {
  for (const valor of [null, undefined, '100', NaN, Infinity, -1]) {
    assert.equal(formatarBytes(valor), '—');
  }
});

test('nivelDoUso: aviso a partir de 80, cheio a partir de 100', () => {
  assert.equal(nivelDoUso(0), 'normal');
  assert.equal(nivelDoUso(79.99), 'normal');
  assert.equal(nivelDoUso(80), 'aviso');
  assert.equal(nivelDoUso(99.99), 'aviso');
  assert.equal(nivelDoUso(100), 'cheio');
  assert.equal(nivelDoUso(130.5), 'cheio');
});

test('nivelDoUso: sem número, nunca inventa alerta', () => {
  assert.equal(nivelDoUso(null), 'normal');
  assert.equal(nivelDoUso('95'), 'normal');
});

test('larguraDaBarra: presa entre 0 e 100', () => {
  assert.equal(larguraDaBarra(53.69), 53.69);
  assert.equal(larguraDaBarra(130), 100);
  assert.equal(larguraDaBarra(-5), 0);
  assert.equal(larguraDaBarra(null), 0);
});

test('textoDoPercentual: como vem, em pt-BR', () => {
  assert.equal(textoDoPercentual(53.69), '53,69%');
  assert.equal(textoDoPercentual(120), '120%');
  assert.equal(textoDoPercentual(null), '—');
});

test('textoDoUso e textoDosArquivos', () => {
  assert.equal(
    textoDoUso({ usadoBytes: 5_370_000_000, cotaBytes: 10_000_000_000 }),
    '5,37 GB de 10 GB',
  );

  assert.equal(textoDosArquivos(1234), '1.234');
  assert.equal(textoDosArquivos(0), '0');
  assert.equal(textoDosArquivos(undefined), '—');
});

test('normalizarResumo: mantém a ordem e os números da resposta', () => {
  const porTenant = [
    { tenantId: 'b', nome: 'B', bytes: 9, arquivos: 2 },
    { tenantId: 'a', nome: 'A', bytes: 10, arquivos: 1 },
  ];
  const resumo = normalizarResumo({ usadoBytes: 19, cotaBytes: 100, percentual: 19, porTenant });

  assert.deepEqual(resumo, { usadoBytes: 19, cotaBytes: 100, percentual: 19, porTenant });
});

test('normalizarResumo: resposta fora do formato não quebra', () => {
  assert.deepEqual(normalizarResumo(null), {
    usadoBytes: null,
    cotaBytes: null,
    percentual: null,
    porTenant: [],
  });

  assert.deepEqual(normalizarResumo({ porTenant: [null, { nome: 'sem id' }] }).porTenant, []);
});
