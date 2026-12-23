/**
 * @file Testa o estado da chave "entender imagens" e a nota "lido por IA" da bolha.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { estadoDaChave, notaDaLeitura } from './entender-imagens.js';
import { TEXTOS_ENTENDER_IMAGENS as T } from './entender-imagens-textos.js';

describe('estadoDaChave', () => {
  it('desligado é o padrão', () => {
    assert.deepEqual(estadoDaChave({ ligado: false, disponivel: true }), {
      estado: 'desligado',
      texto: T.estadoDesligado,
    });
  });

  it('ligado com o provedor no ambiente', () => {
    assert.equal(estadoDaChave({ ligado: true, disponivel: true }).estado, 'ligado');
  });

  it('ligado sem o provedor avisa que nada será lido', () => {
    assert.deepEqual(estadoDaChave({ ligado: true, disponivel: false }), {
      estado: 'indisponivel',
      texto: T.indisponivel,
    });
  });

  it('desligado sem provedor continua só desligado', () => {
    assert.equal(estadoDaChave({ ligado: false, disponivel: false }).estado, 'desligado');
  });
});

describe('notaDaLeitura', () => {
  it('leva o texto do back e o selo "Lido por IA, confira"', () => {
    const nota = notaDaLeitura({
      tipo: 'comprovante_de_pagamento',
      nota: 'Comprovante de pagamento detectado: R$ 150,00 em 11/12',
    });

    assert.deepEqual(nota, {
      texto: 'Comprovante de pagamento detectado: R$ 150,00 em 11/12',
      selo: 'Lido por IA, confira',
      rotulo: 'Leitura da imagem',
      documento: false,
      comprovante: true,
    });
  });

  it('PDF tem o selo dele: o texto não passou por IA', () => {
    const nota = notaDaLeitura({
      tipo: 'documento',
      origem: 'documento',
      nota: 'PDF de 1 página: x',
    });

    assert.equal(nota.selo, 'Texto do PDF, confira');
    assert.equal(nota.documento, true);
  });

  it('print de tela não é comprovante', () => {
    assert.equal(
      notaDaLeitura({ tipo: 'print_de_tela', nota: 'Print de tela: erro' }).comprovante,
      false,
    );
  });

  it('sem leitura ou com nota em branco: nada aparece', () => {
    for (const leitura of [null, undefined, {}, { nota: '' }, { nota: '   ' }, { nota: 3 }]) {
      assert.equal(notaDaLeitura(leitura), null);
    }
  });
});
