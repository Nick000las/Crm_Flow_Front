import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { secoesDaFonte, textoDasPaginas, TEXTOS_FONTE } from './fonte-da-resposta.js';

const VAZIA = Object.freeze({
  documentos: [],
  rotina: null,
  regrasDoDono: { instrucoes: false },
  faq: [],
  dadosFixos: [],
  catalogo: [],
});

describe('fonte da resposta do bot (S2-C04): regras de tela', () => {
  it('páginas: uma, várias e nenhuma', () => {
    assert.equal(textoDasPaginas([2]), 'página 2');
    assert.equal(textoDasPaginas([1, 3, 5]), 'páginas 1, 3 e 5');
    assert.equal(textoDasPaginas([]), null);
    assert.equal(textoDasPaginas(null), null);
  });

  it('sem fonte nenhuma: nenhuma seção (a tela mostra o texto de "sem fontes")', () => {
    assert.deepEqual(secoesDaFonte(VAZIA), []);
    assert.deepEqual(secoesDaFonte(null), []);
    assert.ok(TEXTOS_FONTE.semFontes.length > 0);
  });

  it('documento com página e trecho curto; trecho apagado vira aviso', () => {
    const [documentos] = secoesDaFonte({
      ...VAZIA,
      documentos: [
        {
          documentoId: 'd1',
          titulo: 'Tabela de prazos',
          disponivel: true,
          paginas: [2],
          trecho: { texto: 'Entregamos em cinco dias.' },
        },
        {
          documentoId: 'd2',
          titulo: null,
          disponivel: false,
          paginas: [],
          trecho: null,
        },
      ],
    });

    assert.equal(documentos.chave, 'documentos');
    assert.equal(documentos.itens[0].titulo, 'Tabela de prazos');
    assert.equal(documentos.itens[0].detalhe, 'página 2');
    assert.equal(documentos.itens[0].trecho, 'Entregamos em cinco dias.');
    assert.equal(documentos.itens[0].aviso, null);
    assert.equal(documentos.itens[1].titulo, 'Documento');
    assert.equal(documentos.itens[1].aviso, TEXTOS_FONTE.documentoRemovido);
  });

  it('rotina com motivo de saída, regras do dono, FAQ, dados fixos e catálogo, nesta ordem', () => {
    const secoes = secoesDaFonte({
      ...VAZIA,
      rotina: { id: 'r1', titulo: 'Qualificação', situacao: 'ativa', motivoDaSaida: null },
      regrasDoDono: { instrucoes: true },
      faq: [{ id: 'f1', titulo: 'Atendem aos sábados?' }],
      dadosFixos: [{ id: 'g1', titulo: 'Endereço' }],
      catalogo: [{ id: 'c1', titulo: 'Plano Básico' }],
    });

    assert.deepEqual(
      secoes.map((secao) => secao.chave),
      ['rotina', 'regras', 'faq', 'dadosFixos', 'catalogo'],
    );

    assert.equal(secoes[0].itens[0].detalhe, 'ativa');
    assert.equal(secoes[4].aviso, TEXTOS_FONTE.precoDoCatalogo);
  });

  it('rotina encerrada pelo motivo mostra por que saiu', () => {
    const [rotina] = secoesDaFonte({
      ...VAZIA,
      rotina: { id: 'r1', titulo: 'Qualificação', situacao: 'encerrada', motivoDaSaida: 'limite' },
    });

    assert.equal(rotina.itens[0].detalhe, `${TEXTOS_FONTE.motivoDaSaida}: limite`);
  });
});

describe('fonte da resposta no simulador (S2-AJ06): escolha de rotina, precedência e trava', () => {
  it('mostra a escolha da rotina, a divergência e a conferência', () => {
    const secoes = secoesDaFonte({
      ...VAZIA,
      selecaoDeRotina: { motivo: 'indicada' },
      precedencia: {
        resultado: 'transbordar',
        divergencias: [
          {
            tipo: 'preco',
            superior: { fonte: 'catalogo', ref: 'Corte' },
            inferior: { fonte: 'documento', ref: 'Tabela' },
            vencedora: null,
          },
        ],
      },
      travaComercial: {
        resultado: 'transbordo',
        violacoes: [{ tipo: 'preco', trecho: 'custa R$ 10', regra: 'sem_fonte' }],
      },
    });
    const chaves = secoes.map((secao) => secao.chave);

    assert.deepEqual(chaves, ['selecaoDeRotina', 'precedencia', 'trava']);
    assert.equal(secoes[0].itens[0].titulo, TEXTOS_FONTE.motivosDaSelecao.indicada);
    assert.match(secoes[1].itens[0].titulo, /^Preço: catálogo × documentos$/u);
    assert.match(secoes[1].aviso, /equipe/u);
    assert.equal(secoes[2].itens[0].trecho, 'custa R$ 10');
    assert.equal(secoes[2].itens[0].titulo, TEXTOS_FONTE.regrasDaTrava.sem_fonte);
  });

  it('trava (S2-AJ09): cada item diz por que foi barrado; regra desconhecida cai no genérico', () => {
    const [secao] = secoesDaFonte({
      ...VAZIA,
      travaComercial: {
        resultado: 'regenerada',
        violacoes: [
          { tipo: 'conta', trecho: 'total R$ 1.200,00', regra: 'total_nao_bate' },
          { tipo: 'valor', trecho: 'R$ 1,00', regra: 'nova' },
        ],
      },
    });

    assert.equal(secao.aviso, TEXTOS_FONTE.resultadosDaTrava.regenerada);
    assert.equal(secao.itens[0].titulo, TEXTOS_FONTE.regrasDaTrava.total_nao_bate);
    assert.equal(secao.itens[0].trecho, 'total R$ 1.200,00');
    assert.equal(secao.itens[1].titulo, TEXTOS_FONTE.violacao);
  });

  it('precedência e trava nulas não criam seção', () => {
    assert.deepEqual(secoesDaFonte({ ...VAZIA, precedencia: null, travaComercial: null }), []);
  });
});
