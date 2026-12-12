/**
 * @file Testa as regras puras da Pontuação da conversa (S2-E06): sinal dos pontos, tendência,
 * texto do selo, cor da faixa em token e a explicação pronta para a tela.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  classeDoMarcador,
  CORES_DA_FAIXA,
  descreverTendencia,
  descricaoDoSelo,
  formatarPontos,
  linhasDaExplicacao,
  opcoesDeFaixa,
  SINAL_DE_MENOS,
  textoDoSelo,
} from './pontuacao.js';

describe('pontos com sinal', () => {
  const casos = [
    [25, '+25'],
    [-20, `${SINAL_DE_MENOS}20`],
    [0, '0'],
    [1, '+1'],
    [-50, '−50'],
    [12.9, '+12'],
    ['abc', '0'],
    [undefined, '0'],
  ];

  for (const [entrada, esperado] of casos) {
    it(`${String(entrada)} vira ${esperado}`, () => {
      assert.equal(formatarPontos(entrada), esperado);
    });
  }

  it('o menos é o tipográfico, não o hífen', () => {
    assert.notEqual(formatarPontos(-5)[0], '-');
    assert.equal(formatarPontos(-5).codePointAt(0), 0x2212);
  });
});

describe('tendência', () => {
  const casos = [
    ['subiu', 'Subiu desde a última conversa'],
    ['caiu', 'Caiu desde a última conversa'],
    ['estavel', 'Estável desde a última conversa'],
  ];

  for (const [chave, texto] of casos) {
    it(`${chave} tem texto próprio para o leitor de tela`, () => {
      assert.deepEqual(descreverTendencia(chave), { chave, texto });
    });
  }

  it('sem histórico (null) ou valor desconhecido, nada aparece', () => {
    assert.equal(descreverTendencia(null), null);
    assert.equal(descreverTendencia(undefined), null);
    assert.equal(descreverTendencia('disparou'), null);
  });
});

describe('selo', () => {
  it('mostra o rótulo da faixa e o número, não só a cor', () => {
    assert.equal(textoDoSelo({ score: 82, faixa: { rotulo: 'Quente' } }), 'Quente · 82');

    assert.equal(
      descricaoDoSelo({ score: 82, faixa: { rotulo: 'Quente' } }),
      'Pontuação da conversa: 82, faixa Quente',
    );
  });

  it('sem faixa, só o número', () => {
    assert.equal(textoDoSelo({ score: 40, faixa: null }), '40');
    assert.equal(descricaoDoSelo({ score: 40, faixa: null }), 'Pontuação da conversa: 40');
  });

  it('toda cor do contrato vira uma classe de token, sem hexadecimal', () => {
    for (const { valor } of CORES_DA_FAIXA) {
      assert.match(classeDoMarcador(valor), /^bg-[a-z-]+(\/\d+)?$/);
    }

    assert.equal(classeDoMarcador('verde'), 'bg-success');
    assert.equal(classeDoMarcador('desconhecida'), classeDoMarcador('cinza'));
  });
});

describe('explicação', () => {
  it('lista rótulo e pontos com sinal, marcando o que somou', () => {
    assert.deepEqual(
      linhasDaExplicacao([
        { sinal: 'pediuOrcamento', rotulo: 'Pediu orçamento', pontos: 25 },
        { sinal: 'objecao', rotulo: 'Falou de preço alto', pontos: -20 },
      ]),
      [
        { chave: 'pediuOrcamento-0', rotulo: 'Pediu orçamento', pontos: '+25', positivo: true },
        { chave: 'objecao-1', rotulo: 'Falou de preço alto', pontos: '−20', positivo: false },
      ],
    );

    assert.deepEqual(linhasDaExplicacao(undefined), []);
  });

  it('as opções do filtro vêm das faixas da configuração; sem ela, vazio', () => {
    assert.deepEqual(opcoesDeFaixa([{ chave: 'quente', rotulo: 'Quente', minimo: 70 }]), [
      { valor: 'quente', rotulo: 'Quente' },
    ]);

    assert.deepEqual(opcoesDeFaixa(undefined), []);
  });
});
