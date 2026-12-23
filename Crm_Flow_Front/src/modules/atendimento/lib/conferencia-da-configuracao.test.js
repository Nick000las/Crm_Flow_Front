/**
 * @file Testa as regras puras da conferência da configuração (S2-AJ10): estado, bloqueio e
 * aviso, destino de cada item e os textos.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  destinoDoItem,
  ESTADOS_DA_CONFERENCIA as E,
  fraseDoEstado,
  resumoDaConferencia,
  SEVERIDADES,
  TEXTOS_CONFERENCIA as T,
} from './conferencia-da-configuracao.js';

const item = (severidade, tela = 'rotinas', itemNome = 'Agendar visita') => ({
  regra: 'x',
  severidade,
  onde: { tela, itemId: 'a', itemNome },
});

describe('resumoDaConferencia', () => {
  it('sem inconsistência: tudo certo', () => {
    assert.deepEqual(resumoDaConferencia({ inconsistencias: [] }), {
      inconsistencias: [],
      bloqueios: 0,
      avisos: 0,
      estado: E.OK,
    });
  });

  it('só aviso: estado avisa', () => {
    assert.equal(
      resumoDaConferencia({ inconsistencias: [item(SEVERIDADES.AVISA)] }).estado,
      E.AVISA,
    );
  });

  it('um bloqueio manda no estado, mesmo com aviso', () => {
    const resumo = resumoDaConferencia({
      inconsistencias: [item(SEVERIDADES.AVISA), item(SEVERIDADES.BLOQUEIA)],
    });

    assert.equal(resumo.estado, E.BLOQUEIA);
    assert.equal(resumo.bloqueios, 1);
    assert.equal(resumo.avisos, 1);
  });

  it('resposta vazia ou torta não quebra', () => {
    assert.equal(resumoDaConferencia(undefined).estado, E.OK);
    assert.equal(resumoDaConferencia({ inconsistencias: 'x' }).estado, E.OK);
  });
});

describe('destinoDoItem', () => {
  for (const [tela, secao, rotulo] of [
    ['rotinas', 'rotinas', 'Rotinas'],
    ['autonomia', 'autonomia', 'O que o bot pode fazer'],
    ['etapas', 'etapas', 'Etapas do funil'],
    ['politicas', 'instrucoes', 'Sobre a empresa'],
  ]) {
    it(`a tela ${tela} abre a subseção ${secao}`, () => {
      const destino = destinoDoItem(item('avisa', tela, 'Item'));

      assert.equal(destino.caminho, `/atendimento/configuracoes/${secao}`);
      assert.equal(destino.rotulo, rotulo);
      assert.equal(destino.item, 'Item');
    });
  }

  it('tela desconhecida cai nas Rotinas', () => {
    assert.equal(destinoDoItem(item('avisa', 'nova_tela')).rotulo, 'Rotinas');
    assert.equal(destinoDoItem({}).rotulo, 'Rotinas');
  });
});

describe('textos', () => {
  it('a frase diz quantos problemas e avisos, no singular e no plural', () => {
    assert.equal(fraseDoEstado({ bloqueios: 0, avisos: 0, estado: E.OK }), T.tudoCerto);

    assert.match(
      fraseDoEstado({ bloqueios: 1, avisos: 0, estado: E.BLOQUEIA }),
      /1 problema impede/,
    );

    assert.match(
      fraseDoEstado({ bloqueios: 2, avisos: 0, estado: E.BLOQUEIA }),
      /2 problemas impedem/,
    );

    assert.match(fraseDoEstado({ bloqueios: 1, avisos: 2, estado: E.BLOQUEIA }), /há 2 avisos/);
    assert.match(fraseDoEstado({ bloqueios: 0, avisos: 1, estado: E.AVISA }), /1 aviso na/);
  });
});
