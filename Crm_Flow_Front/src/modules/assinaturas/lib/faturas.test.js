import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  arquivosDaNota,
  linkSeguro,
  partesDaFatura,
  rotaDaFatura,
  rotuloDoTotal,
  textoDaNotaNaFatura,
  textoDoCredito,
  textoDoEndereco,
} from './faturas.js';

test('nota na fatura: cada situação, e nada sem nota', () => {
  assert.equal(textoDaNotaNaFatura(null), null);
  assert.equal(textoDaNotaNaFatura({ estado: 'nova' }), null);
  assert.equal(textoDaNotaNaFatura({ estado: 'em_emissao' }), 'Nota fiscal em emissão');
  assert.equal(textoDaNotaNaFatura({ estado: 'emitida', numero: '1021' }), 'Nota fiscal nº 1021');
  assert.equal(textoDaNotaNaFatura({ estado: 'emitida', numero: null }), 'Nota fiscal emitida');
  assert.equal(textoDaNotaNaFatura({ estado: 'cancelada' }), 'Nota fiscal cancelada');
});

test('links: só https, e só os que existem', () => {
  assert.equal(linkSeguro('https://asaas.example/1'), 'https://asaas.example/1');
  assert.equal(linkSeguro('javascript:alert(1)'), null);
  assert.equal(linkSeguro(null), null);
  assert.deepEqual(arquivosDaNota({ linkPdf: null, linkXml: 'https://x' }), [['XML', 'https://x']]);
});

test('crédito, total e rota', () => {
  assert.match(
    textoDoCredito({ numero: 3, valorCentavos: 5000, data: '2027-04-12' }),
    /^Documento de crédito nº 3, R\$\s50,00 devolvidos em 12\/04\/2027$/,
  );

  assert.equal(rotuloDoTotal('paga'), 'Total pago');
  assert.equal(rotuloDoTotal('aberta'), 'Total a pagar');
  assert.equal(rotaDaFatura('a/1', 'b1'), '/assinaturas/assinaturas/a%2F1/cobrancas/b1/fatura');
});

test('partes: o que é null não vira linha', () => {
  const vazias = partesDaFatura({
    emissor: { razaoSocial: 'Matiz', documento: null, endereco: null },
    cliente: {
      nome: 'Estúdio',
      razaoSocial: null,
      documento: null,
      inscricaoMunicipal: null,
      endereco: {},
    },
  });

  assert.deepEqual(vazias, {
    emissor: { nome: 'Matiz', linhas: [] },
    cliente: { nome: 'Estúdio', linhas: [] },
  });

  const { cliente } = partesDaFatura({
    emissor: { razaoSocial: 'Matiz', documento: null, endereco: null },
    cliente: {
      nome: 'Estúdio',
      razaoSocial: 'Estúdio Ltda',
      documento: '11222333000181',
      inscricaoMunicipal: '99',
      endereco: {
        logradouro: 'Rua A',
        numero: '10',
        cidade: 'Blumenau',
        uf: 'SC',
        cep: '89010000',
      },
    },
  });

  assert.deepEqual(cliente, {
    nome: 'Estúdio Ltda',
    linhas: [
      'Estúdio',
      'CPF/CNPJ 11.222.333/0001-81',
      'Inscrição municipal 99',
      'Rua A, 10 · Blumenau/SC · CEP 89010-000',
    ],
  });

  assert.equal(textoDoEndereco(null), null);
});
