/**
 * @file Testes da migração (M9.8): a data sugerida e o `diaVencimento`, o corpo e o que a tela diz da
 * assinatura migrada.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { acoesDaAssinatura, descreverEvento, seloDe, textoDoMomento } from './ciclo.js';
import {
  ajudaDaData,
  avisoDaMigracao,
  dataDaMigracao,
  lerFiltroDaMigracao,
  lerMigracao,
  valoresDaMigracao,
} from './migracao.js';

const HOJE = '2027-02-10';
const SUGESTAO = {
  diaVencimento: 31,
  primeiroVencimento: { mensal: '2027-02-28', anual: '2028-01-31' },
};
const PLANO = {
  id: 'p1',
  nome: 'Básico',
  versao: { id: 'v1', numero: 1, mensalCentavos: 10000, anualCentavos: 100000 },
};
const valores = (mudancas) => ({ ...valoresDaMigracao('c1'), planoId: 'p1', ...mudancas });
const ler = (mudancas, sugestao = SUGESTAO) =>
  lerMigracao(valores(mudancas), { planos: [PLANO], linhas: [], sugestao, hoje: HOJE });

describe('a data do primeiro vencimento', () => {
  it('a sugerida acompanha o ciclo e leva o dia do cliente', () => {
    assert.deepEqual(ler().corpo, {
      clienteId: 'c1',
      planoId: 'p1',
      ciclo: 'mensal',
      addons: [],
      cupomId: null,
      primeiroVencimento: '2027-02-28',
      diaVencimento: 31,
    });

    assert.equal(ler({ ciclo: 'anual' }).corpo.primeiroVencimento, '2028-01-31');
  });

  it('a escolhida pela pessoa vai sem o dia e não muda com o ciclo', () => {
    const { corpo } = ler({ data: '2027-03-05' });

    assert.equal(corpo.primeiroVencimento, '2027-03-05');
    assert.equal('diaVencimento' in corpo, false);
    assert.equal(dataDaMigracao({ data: '2027-03-05', ciclo: 'anual' }, SUGESTAO), '2027-03-05');
  });

  it('voltar à sugerida volta a mandar o dia', () => {
    assert.equal(ler({ data: '2027-02-28' }).corpo.diaVencimento, 31);
  });

  it('sem sugestão, a data é obrigatória', () => {
    assert.ok(ler({}, null).erros.primeiroVencimento);

    const { corpo } = ler({ data: '2027-03-05' }, null);

    assert.equal('diaVencimento' in corpo, false);
  });

  it('recusa hoje, o passado e o campo limpo, junto com os outros erros', () => {
    assert.ok(ler({ data: HOJE }).erros.primeiroVencimento);
    assert.ok(ler({ data: '' }).erros.primeiroVencimento);

    assert.deepEqual(Object.keys(ler({ data: '2027-01-01', planoId: '' }).erros), [
      'planoId',
      'primeiroVencimento',
    ]);
  });

  it('a ajuda diz de onde veio a data e o que muda', () => {
    assert.match(ajudaDaData(valores(), SUGESTAO), /continua vencendo no dia 31/);

    assert.equal(
      ajudaDaData(valores({ data: '2027-03-05' }), SUGESTAO),
      'O cliente passa a vencer no dia 5. A sugestão era 28/02/2027.',
    );

    assert.match(ajudaDaData(valores(), null), /Não há pagamento registrado/);
    assert.equal(ajudaDaData(valores({ data: '' }), SUGESTAO), 'A sugestão era 28/02/2027.');
  });
});

describe('a assinatura migrada', () => {
  const migracao = {
    em: '2027-04-10',
    primeiroVencimento: '2027-04-25',
    desfeita: false,
    podeDesfazer: true,
  };
  const assinatura = {
    situacao: 'ativa',
    periodo: { inicio: '2027-03-25', renovaEm: '2027-04-25' },
    pausa: null,
    cancelamento: null,
    canceladaEm: null,
    migracao,
  };

  it('diz até quando foi pago por fora, só enquanto vale', () => {
    assert.deepEqual(avisoDaMigracao(assinatura), {
      texto: 'Pago por fora até 25/04/2027.',
      detalhe: 'Primeira cobrança em 25/04/2027.',
    });

    assert.equal(
      avisoDaMigracao({ ...assinatura, pausa: { em: '2027-04-25', voltaEm: null } }).detalhe,
      null,
    );

    assert.equal(
      avisoDaMigracao({
        ...assinatura,
        periodo: { inicio: '2027-04-25', renovaEm: '2027-05-25' },
        migracao: { ...migracao, podeDesfazer: false },
      }),
      null,
    );

    assert.equal(avisoDaMigracao({ ...assinatura, migracao: null }), null);
    assert.equal(avisoDaMigracao({ ...assinatura, canceladaEm: '2027-04-11' }), null);
  });

  it('desfazer só com podeDesfazer e permissão', () => {
    assert.equal(acoesDaAssinatura(assinatura, true).desfazerMigracao, true);
    assert.equal(acoesDaAssinatura(assinatura, false).desfazerMigracao, false);

    assert.equal(
      acoesDaAssinatura({ ...assinatura, migracao: { ...migracao, podeDesfazer: false } }, true)
        .desfazerMigracao,
      false,
    );
  });

  it('desfeita não aparece como cancelada', () => {
    const desfeita = {
      ...assinatura,
      situacao: 'cancelada',
      canceladaEm: '2027-04-11',
      migracao: { ...migracao, desfeita: true, podeDesfazer: false },
    };

    assert.equal(seloDe(desfeita).rotulo, 'Migração desfeita');
    assert.equal(textoDoMomento(desfeita), 'Desfeita em 11/04/2027');
    assert.equal(seloDe({ situacao: 'cancelada', migracao: null }).rotulo, 'Cancelada');
  });

  it('o histórico descreve os dois tipos', () => {
    assert.deepEqual(
      descreverEvento({
        tipo: 'migrada',
        dados: { plano: 'Pro', ciclo: 'mensal', addons: [], primeiroVencimento: '2027-04-25' },
      }),
      {
        titulo: 'Migrada: já pagava por fora',
        detalhe: 'Pro · mensal · Primeira cobrança em 25/04/2027',
      },
    );

    assert.deepEqual(descreverEvento({ tipo: 'migracao_desfeita', dados: { motivo: 'Engano' } }), {
      titulo: 'Migração desfeita',
      detalhe: 'Motivo: Engano',
    });
  });
});

it('lê a busca e a página da URL', () => {
  assert.deepEqual(lerFiltroDaMigracao(new URLSearchParams('busca=alfa&pagina=2')), {
    busca: 'alfa',
    pagina: 2,
    tamanho: 25,
  });
});
