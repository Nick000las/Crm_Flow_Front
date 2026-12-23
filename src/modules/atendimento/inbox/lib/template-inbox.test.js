/**
 * @file Testes das regras puras do envio de template pelo inbox (S1-F04).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { corpoDoEnvio, estaCompleto, valoresDaPrevia } from './template-inbox.js';

const template = {
  cabecalho: null,
  corpo: 'Olá {{1}}, às {{2}}?',
  rodape: null,
  botoes: [
    { indice: 0, tipo: 'resposta_rapida', texto: 'Sim' },
    { indice: 1, tipo: 'url', texto: 'Ver', url: 'https://x.test/{{1}}' },
    { indice: 2, tipo: 'url', texto: 'Site', url: 'https://x.test' },
  ],
};
const previa = { categoria: 'utility', valores: { 1: 'Maria' }, pendentes: [2] };

describe('template pelo inbox', () => {
  it('só está completo com as pendências e o link dinâmico preenchidos', () => {
    const dados = { template, previa, valores: { 2: '10h' }, links: {} };

    assert.equal(estaCompleto(dados), false);
    assert.equal(estaCompleto({ ...dados, links: { 1: 'abc' } }), true);
    assert.equal(estaCompleto({ ...dados, valores: { 2: '  ' }, links: { 1: 'abc' } }), false);
    assert.equal(estaCompleto({ ...dados, previa: undefined }), false);
  });

  it('manda só o que a pessoa digitou, aparado', () => {
    const corpo = corpoDoEnvio({
      template,
      previa,
      valores: { 1: 'Outro nome', 2: ' 10h ' },
      links: { 1: 'abc', 2: 'sobra' },
    });

    assert.deepEqual(corpo, { valoresManuais: { 2: '10h' }, valoresDosBotoes: { 1: 'abc' } });
  });

  it('sem nada a digitar, o corpo é vazio', () => {
    const corpo = corpoDoEnvio({
      template: { ...template, botoes: [] },
      previa: { ...previa, pendentes: [] },
      valores: {},
      links: {},
    });

    assert.deepEqual(corpo, {});
  });

  it('na prévia o valor do CRM vale mais que o digitado', () => {
    const dados = valoresDaPrevia({ template, previa, valores: { 1: 'X', 2: '10h' } });

    assert.deepEqual(dados.exemplos, { 1: 'Maria', 2: '10h' });
    assert.equal(dados.cabecalho, '');
  });
});
