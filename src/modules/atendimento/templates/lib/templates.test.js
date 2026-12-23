/**
 * @file Testes das regras puras do editor de templates.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  corpoDeCriacao,
  corpoDeEdicao,
  errosDaApi,
  inserirVariavel,
  normalizarNome,
  podeEditar,
  podeExcluir,
  proximoNumero,
  textoDaPrevia,
  validarRascunho,
  valoresDoTemplate,
} from './templates.js';

const CAMPOS = [{ chave: 'primeiroNome', rotulo: 'Primeiro nome' }];

describe('editor de templates', () => {
  it('o {{1}} ligado a um campo volta a aparecer pelo nome', () => {
    const valores = valoresDoTemplate({
      corpo: 'Oi {{1}}, pedido {{2}}.',
      variaveis: [
        { posicao: 1, campo: 'primeiroNome', exemplo: 'Ana' },
        { posicao: 2, exemplo: '123' },
      ],
      botoes: [{ tipo: 'resposta_rapida', texto: 'Ok', indice: 0, subType: 'quick_reply' }],
    });

    assert.equal(valores.corpo, 'Oi {{primeiroNome}}, pedido {{2}}.');
    assert.deepEqual(valores.exemplos, { primeiroNome: 'Ana', 2: '123' });

    assert.deepEqual(corpoDeCriacao(valores).variaveis, [
      { campo: 'primeiroNome', exemplo: 'Ana' },
      { posicao: 2, exemplo: '123' },
    ]);

    // Só os campos do contrato: `indice` e `subType` não voltam.
    assert.deepEqual(corpoDeCriacao(valores).botoes, [{ tipo: 'resposta_rapida', texto: 'Ok' }]);
  });

  it('edição não manda o canal; textos vazios viram nulo', () => {
    const corpo = corpoDeEdicao({ ...valoresDoTemplate(null, { canalId: 'c1' }), corpo: 'Olá' });

    assert.equal('canalId' in corpo, false);
    assert.equal(corpo.cabecalho, null);
    assert.equal(corpo.rodape, null);
  });

  it('nome é normalizado e o rascunho exige canal, nome e texto', () => {
    assert.equal(normalizarNome('Pedido Confirmado-Já!'), 'pedido_confirmado_ja');

    assert.deepEqual(Object.keys(validarRascunho(valoresDoTemplate(null))), [
      'canalId',
      'nome',
      'corpo',
    ]);
  });

  it('prévia usa o exemplo, o rótulo do campo ou o marcador', () => {
    assert.equal(
      textoDaPrevia('{{primeiroNome}} {{1}} {{2}}', { 1: 'x' }, CAMPOS),
      'Primeiro nome x {{2}}',
    );
  });

  it('insere a variável no cursor e numera a próxima manual', () => {
    assert.deepEqual(inserirVariavel('Oi !', 'nome', 3), { texto: 'Oi {{nome}}!', cursor: 11 });
    assert.equal(proximoNumero('{{1}} {{nome}} {{3}}'), 4);
  });

  it('ações por estado e erros por campo', () => {
    assert.equal(podeEditar({ estado: 'rejeitado' }), true);
    assert.equal(podeEditar({ estado: 'aprovado' }), false);
    assert.equal(podeExcluir({ estado: 'rascunho', metaTemplateId: null }), true);
    assert.equal(podeExcluir({ estado: 'rascunho', metaTemplateId: '1' }), false);
    assert.deepEqual(errosDaApi({ fields: { corpo: ['a', 'b'] } }).porCampo, { corpo: 'a b' });
  });
});
