/**
 * @file Testes das regras puras dos gatilhos de etapa (S2-A09).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  chaveDaLinha,
  corpoDosGatilhos,
  ehConflito,
  errosPorLinha,
  etapasParaGravar,
  houveMudanca,
  opcoesDeRotina,
  seloDaCategoria,
  temResiduo,
  valoresDosGatilhos,
} from './gatilhos-de-etapa.js';

const etapa = (chave, extra = {}) => ({
  chave,
  nome: chave,
  categoria: 'aberto',
  pararBot: false,
  rotinaId: null,
  rotinaIndisponivel: false,
  ...extra,
});

const dados = (extra = {}) => ({
  funis: [
    {
      id: 'p1',
      nome: 'Vendas',
      tipo: 'vendas',
      etapas: [
        etapa('novo'),
        etapa('proposta', { pararBot: true, rotinaId: 'r1' }),
        etapa('ganho', { categoria: 'ganho', rotinaId: 'r9', rotinaIndisponivel: true }),
      ],
    },
    { id: 'p2', nome: 'Pós-venda', tipo: 'pos_venda', etapas: [etapa('novo')] },
  ],
  rotinas: [{ id: 'r1', titulo: 'Proposta' }],
  ignorados: 0,
  versao: 4,
  atualizadoEm: null,
  atualizadoPor: null,
  ...extra,
});

describe('gatilhos de etapa', () => {
  it('monta o estado por funil + etapa e zera a rotina indisponível', () => {
    const valores = valoresDosGatilhos(dados());

    assert.deepEqual(valores[chaveDaLinha('p1', 'proposta')], { pararBot: true, rotinaId: 'r1' });
    assert.deepEqual(valores[chaveDaLinha('p1', 'ganho')], { pararBot: false, rotinaId: null });
    assert.deepEqual(valores[chaveDaLinha('p2', 'novo')], { pararBot: false, rotinaId: null });
    assert.deepEqual(valoresDosGatilhos(null), {});
  });

  it('detecta mudança e volta a "sem mudança" ao desfazer', () => {
    const d = dados();
    const valores = valoresDosGatilhos(d);

    assert.equal(houveMudanca(d, valores), false);

    const editado = {
      ...valores,
      [chaveDaLinha('p2', 'novo')]: { pararBot: true, rotinaId: null },
    };

    assert.equal(houveMudanca(d, editado), true);
    assert.equal(houveMudanca(d, valores), false);
  });

  it('avisa quando há resíduo a limpar', () => {
    assert.equal(temResiduo(dados()), true);

    assert.equal(
      temResiduo(
        dados({
          funis: [{ id: 'p', nome: 'x', tipo: 'x', etapas: [etapa('a')] }],
        }),
      ),
      false,
    );

    assert.equal(temResiduo({ funis: [], ignorados: 2 }), true);
  });

  it('monta o PUT só com etapas que param o bot ou têm rotina, com a versão lida', () => {
    const d = dados();
    const valores = {
      ...valoresDosGatilhos(d),
      [chaveDaLinha('p2', 'novo')]: { pararBot: false, rotinaId: 'r1' },
    };

    assert.deepEqual(corpoDosGatilhos(d, valores), {
      etapas: [
        { pipelineId: 'p1', etapa: 'proposta', pararBot: true, rotinaId: 'r1' },
        { pipelineId: 'p2', etapa: 'novo', pararBot: false, rotinaId: 'r1' },
      ],
      versaoAtual: 4,
    });
  });

  it('rotina indisponível vai como null e a linha vazia some', () => {
    const d = dados();
    const valores = valoresDosGatilhos(d);

    assert.equal(
      etapasParaGravar(d, valores).some((item) => item.etapa === 'ganho'),
      false,
    );

    const comParar = {
      ...valores,
      [chaveDaLinha('p1', 'ganho')]: { pararBot: true, rotinaId: null },
    };

    assert.deepEqual(etapasParaGravar(d, comParar).at(-1), {
      pipelineId: 'p1',
      etapa: 'ganho',
      pararBot: true,
      rotinaId: null,
    });
  });

  it('leva os erros de campo para a linha certa', () => {
    const enviados = [
      { pipelineId: 'p1', etapa: 'proposta', pararBot: true, rotinaId: 'r1' },
      { pipelineId: 'p2', etapa: 'novo', pararBot: true, rotinaId: null },
    ];
    const { porLinha, geral } = errosPorLinha(
      {
        'etapas.1.rotinaId': ['Escolha uma rotina ativa desta conta'],
        'etapas.0.etapa': ['Esta etapa não existe mais neste funil'],
        etapas: ['Há etapas repetidas'],
        'etapas.7.pipelineId': ['Funil inválido'],
      },
      enviados,
    );

    assert.deepEqual(porLinha, {
      'p2:novo': 'Escolha uma rotina ativa desta conta',
      'p1:proposta': 'Esta etapa não existe mais neste funil',
    });

    assert.deepEqual(geral, ['Há etapas repetidas', 'Funil inválido']);
    assert.deepEqual(errosPorLinha(undefined, []), { porLinha: {}, geral: [] });
  });

  it('reconhece conflito, selos e opções de rotina', () => {
    assert.equal(ehConflito({ status: 409 }), true);
    assert.equal(ehConflito({ status: 400 }), false);
    assert.equal(seloDaCategoria('ganho').rotulo, 'Ganho');
    assert.equal(seloDaCategoria('perdido').rotulo, 'Perdido');
    assert.equal(seloDaCategoria('aberto'), null);

    assert.deepEqual(opcoesDeRotina([{ id: 'r1', titulo: 'Proposta' }]), [
      { valor: 'r1', rotulo: 'Proposta' },
    ]);

    assert.deepEqual(opcoesDeRotina(undefined), []);
  });
});
