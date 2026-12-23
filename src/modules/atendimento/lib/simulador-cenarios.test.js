/** @file Testa os cenários prontos do simulador (S2-AJ06). */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { LIMITES_DO_SIMULADOR } from './simulador.js';
import {
  andamentoDoRoteiro,
  cenarioPorId,
  cenariosDoSegmento,
  MAXIMO_DE_MENSAGENS_DO_CENARIO,
  SEGMENTOS_DOS_CENARIOS,
} from './simulador-cenarios.js';

describe('cenariosDoSegmento', () => {
  it('cada segmento tem os seis cenários, com ids únicos', () => {
    for (const segmento of Object.values(SEGMENTOS_DOS_CENARIOS)) {
      const cenarios = cenariosDoSegmento(segmento);

      assert.deepEqual(
        cenarios.map((cenario) => cenario.id),
        ['saudacao', 'preco', 'objecao', 'desconto', 'fora-do-horario', 'humano'],
      );
    }
  });

  it('respeita os limites: poucas mensagens, nenhuma maior que a do cliente no back', () => {
    for (const segmento of Object.values(SEGMENTOS_DOS_CENARIOS)) {
      for (const cenario of cenariosDoSegmento(segmento)) {
        assert.ok(cenario.mensagens.length >= 1);
        assert.ok(cenario.mensagens.length <= MAXIMO_DE_MENSAGENS_DO_CENARIO);
        assert.ok(cenario.titulo && cenario.descricao);

        for (const mensagem of cenario.mensagens) {
          assert.ok(mensagem.trim().length > 0);
          assert.ok(mensagem.length <= LIMITES_DO_SIMULADOR.TEXTO_DO_CLIENTE);
        }
      }
    }
  });

  it('o vocabulário muda por segmento e o segmento desconhecido cai no geral', () => {
    assert.ok(cenarioPorId('varejo', 'preco').mensagens[0].includes('tênis'));
    assert.ok(cenarioPorId('saude', 'preco').mensagens[0].includes('consulta'));
    assert.deepEqual(cenariosDoSegmento('xyz'), cenariosDoSegmento('geral'));
  });
});

describe('cenarioPorId e andamentoDoRoteiro', () => {
  it('id inexistente: null', () => {
    assert.equal(cenarioPorId('geral', 'nao-existe'), null);
  });

  it('mostra a mensagem da vez, "n de total" e termina em null', () => {
    const cenario = cenarioPorId('geral', 'desconto');

    assert.deepEqual(andamentoDoRoteiro({ cenario, indice: 1 }), {
      texto: cenario.mensagens[1],
      posicao: 2,
      total: 3,
    });

    assert.equal(andamentoDoRoteiro({ cenario, indice: 3 }), null);
    assert.equal(andamentoDoRoteiro(null), null);
  });
});
