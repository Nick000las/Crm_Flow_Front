/**
 * @file Testa as regras puras de equipes e presença (S3-C01 a S3-C03): quem configura, o limite
 * digitado, os membros da fila, a presença que vale agora e o rótulo do destino da transferência.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  alternarMembro,
  destinoNoLimite,
  estadoDaPresenca,
  ESTADOS_DA_PRESENCA,
  limiteDoTexto,
  podeConfigurarEquipes,
  rotuloDoDestino,
  textoDoAvisoDeLimite,
  textoDoLimite,
} from './equipes.js';
import { TEXTOS_EQUIPES, TEXTOS_PRESENCA } from './equipes-textos.js';

const LIMITES = { limiteMinimo: 1, limiteMaximo: 200 };
const TEXTOS = { ausente: 'ausente', carga: TEXTOS_EQUIPES.carga };

describe('equipes e presença (S3-C01 a S3-C03)', () => {
  it('só o DONO configura', () => {
    assert.equal(podeConfigurarEquipes('DONO'), true);

    for (const papel of ['MASTER', 'OPERADOR', 'BOT', undefined]) {
      assert.equal(podeConfigurarEquipes(papel), false);
    }
  });

  it('limite digitado: vazio é sem limite; inteiro na faixa vale; o resto é inválido', () => {
    assert.equal(limiteDoTexto('', LIMITES), null);
    assert.equal(limiteDoTexto('   ', LIMITES), null);
    assert.equal(limiteDoTexto(' 5 ', LIMITES), 5);
    assert.equal(limiteDoTexto('200', LIMITES), 200);

    for (const texto of ['0', '201', '2.5', '-1', 'abc', '1e2']) {
      assert.equal(limiteDoTexto(texto, LIMITES), undefined, texto);
    }

    assert.equal(textoDoLimite(null), '');
    assert.equal(textoDoLimite(3), '3');
  });

  it('marcar e desmarcar pessoas da fila', () => {
    assert.deepEqual(alternarMembro(['a', 'b'], 'c'), ['a', 'b', 'c']);
    assert.deepEqual(alternarMembro(['a', 'b', 'c'], 'b'), ['a', 'c']);
  });

  it('a presença que vale: fora do horário vence a marca', () => {
    assert.equal(
      estadoDaPresenca({ disponivel: true, disponivelAgora: true, dentroDoHorario: true }),
      ESTADOS_DA_PRESENCA.DISPONIVEL,
    );

    assert.equal(
      estadoDaPresenca({ disponivel: false, disponivelAgora: false, dentroDoHorario: true }),
      ESTADOS_DA_PRESENCA.AUSENTE,
    );

    assert.equal(
      estadoDaPresenca({ disponivel: true, disponivelAgora: false, dentroDoHorario: false }),
      ESTADOS_DA_PRESENCA.FORA_DO_HORARIO,
    );
  });

  it('destino no limite: só com limite numérico', () => {
    assert.equal(destinoNoLimite({ abertas: 3, limite: 3 }), true);
    assert.equal(destinoNoLimite({ abertas: 4, limite: 3 }), true);
    assert.equal(destinoNoLimite({ abertas: 2, limite: 3 }), false);
    assert.equal(destinoNoLimite({ abertas: 9, limite: null }), false);
    assert.equal(destinoNoLimite({ nome: 'Ana' }), false);
    assert.equal(destinoNoLimite(null), false);
  });

  it('rótulo do destino: só o nome sem o roteamento; com ele, presença e carga', () => {
    const ana = { nome: 'Ana', disponivelAgora: false, abertas: 3, limite: 5 };

    assert.equal(rotuloDoDestino(ana, false, TEXTOS), 'Ana');
    assert.equal(rotuloDoDestino({ nome: 'Ana' }, true, TEXTOS), 'Ana');
    assert.equal(rotuloDoDestino(ana, true, TEXTOS), 'Ana · ausente · 3 de 5');

    assert.equal(
      rotuloDoDestino(
        { nome: 'Bia', disponivelAgora: true, abertas: 2, limite: null },
        true,
        TEXTOS,
      ),
      'Bia · 2',
    );
  });

  it('textos da carga da presença', () => {
    assert.equal(TEXTOS_PRESENCA.carga(1, null), '1 conversa aberta');
    assert.equal(TEXTOS_PRESENCA.carga(4, null), '4 conversas abertas');
    assert.equal(TEXTOS_PRESENCA.carga(4, 5), '4 de 5 conversas');
  });
});

it('o aviso de limite só aparece com o código do back', () => {
  assert.match(
    textoDoAvisoDeLimite({ codigo: 'acima_do_limite', abertas: 4, limite: 3 }),
    /4 conversas abertas, acima do seu limite de 3/,
  );

  assert.equal(textoDoAvisoDeLimite(undefined), '');
  assert.equal(textoDoAvisoDeLimite({ codigo: 'outro' }), '');
});
