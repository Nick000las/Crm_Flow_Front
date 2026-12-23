import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  corpoDaRejeicao,
  leituraDaTaxa,
  metricaDaAcao,
  motivoMaisComum,
  MOTIVOS_DA_REJEICAO,
  nomeDaSugestao,
  porcentagem,
  rotuloDoMotivo,
  SUGESTOES_PARA_DECIDIR,
  sugestoesPendentes,
  TEXTO_DO_MOTIVO_MAXIMO,
  validarRejeicao,
} from './aprovacoes.js';

describe('motivos da rejeição', () => {
  it('são a lista fechada do back, sem repetição e com rótulo em português', () => {
    assert.deepEqual(
      MOTIVOS_DA_REJEICAO.map((item) => item.valor).sort(),
      [
        'cliente_nao_pediu',
        'dados_incorretos',
        'nao_era_para_fazer',
        'outro',
        'resposta_errada',
        'tom_inadequado',
      ].sort(),
    );

    assert.ok(MOTIVOS_DA_REJEICAO.every((item) => item.rotulo.length > 5));
  });

  it('rotuloDoMotivo cai em "Sem motivo informado" para código desconhecido ou vazio', () => {
    assert.equal(rotuloDoMotivo('dados_incorretos'), 'Os dados estão incorretos');
    assert.equal(rotuloDoMotivo('sem_motivo'), 'Sem motivo informado');
    assert.equal(rotuloDoMotivo(null), 'Sem motivo informado');
  });
});

describe('validarRejeicao e corpoDaRejeicao', () => {
  it('exige um motivo da lista', () => {
    assert.ok(validarRejeicao({}).motivo);
    assert.ok(validarRejeicao({ motivo: 'qualquer' }).motivo);
    assert.deepEqual(validarRejeicao({ motivo: 'outro' }), {});
  });

  it('o texto é opcional e tem limite', () => {
    assert.deepEqual(
      validarRejeicao({ motivo: 'outro', texto: 'a'.repeat(TEXTO_DO_MOTIVO_MAXIMO) }),
      {},
    );

    assert.ok(
      validarRejeicao({ motivo: 'outro', texto: 'a'.repeat(TEXTO_DO_MOTIVO_MAXIMO + 1) }).texto,
    );
  });

  it('o corpo aparado leva só o que foi preenchido', () => {
    assert.deepEqual(corpoDaRejeicao({ motivo: 'outro', texto: '   ' }), { motivo: 'outro' });

    assert.deepEqual(corpoDaRejeicao({ motivo: 'outro', texto: ' Cliente desistiu ' }), {
      motivo: 'outro',
      texto: 'Cliente desistiu',
    });
  });
});

describe('sugestões da conversa', () => {
  it('só as pendentes, da mais antiga para a mais nova', () => {
    const itens = [
      { id: 'b', situacao: 'sugerida', criadaEm: '2026-12-11T10:00:00Z' },
      { id: 'x', situacao: 'executada', criadaEm: '2026-12-11T09:00:00Z' },
      { id: 'a', situacao: 'sugerida', criadaEm: '2026-12-11T08:00:00Z' },
    ];

    assert.deepEqual(
      sugestoesPendentes(itens).map((item) => item.id),
      ['a', 'b'],
    );

    assert.deepEqual(sugestoesPendentes(undefined), []);
  });

  it('nomeDaSugestao usa o resumo ou o nome da ação por extenso', () => {
    assert.equal(
      nomeDaSugestao({ ferramenta: 'mover_etapa', resumo: 'Mover para Proposta' }),
      'Mover para Proposta',
    );

    assert.equal(nomeDaSugestao({ ferramenta: 'mover_etapa', resumo: null }), 'Mover etapa');
  });
});

describe('taxa de aprovação sem edição', () => {
  const metrica = (sugeridas, aprovadasSemEdicao) => ({
    sugeridas,
    aprovadasSemEdicao,
    taxaAprovacaoSemEdicao: sugeridas ? aprovadasSemEdicao / sugeridas : null,
  });

  it('formata em porcentagem', () => {
    assert.equal(porcentagem(2 / 3), '67%');
    assert.equal(porcentagem(1), '100%');
  });

  it('poucas sugestões não concluem nada, mesmo com 100%', () => {
    assert.equal(leituraDaTaxa(metrica(SUGESTOES_PARA_DECIDIR - 1, 9)).tom, 'poucos');
    assert.equal(leituraDaTaxa(metrica(0, 0)).tom, 'poucos');
  });

  it('com sugestões suficientes separa boa, média e baixa', () => {
    assert.equal(leituraDaTaxa(metrica(10, 10)).tom, 'boa');
    assert.equal(leituraDaTaxa(metrica(10, 9)).tom, 'boa');
    assert.equal(leituraDaTaxa(metrica(10, 7)).tom, 'media');
    assert.equal(leituraDaTaxa(metrica(10, 5)).tom, 'baixa');
  });

  it('metricaDaAcao tolera resposta vazia ou fora do formato', () => {
    assert.equal(metricaDaAcao([], 'x'), null);
    assert.equal(metricaDaAcao(null, 'x'), null);
    assert.equal(metricaDaAcao({ itens: [{ ferramenta: 'x', sugeridas: 1 }] }, 'x').sugeridas, 1);
  });

  it('motivoMaisComum desempata pelo nome e devolve null sem rejeições', () => {
    assert.equal(motivoMaisComum({}), null);
    assert.equal(motivoMaisComum(undefined), null);

    assert.deepEqual(motivoMaisComum({ outro: 2, dados_incorretos: 3, sem_motivo: 1 }), {
      valor: 'dados_incorretos',
      total: 3,
      rotulo: 'Os dados estão incorretos',
    });

    assert.equal(motivoMaisComum({ outro: 2, dados_incorretos: 2 }).valor, 'dados_incorretos');
  });
});
