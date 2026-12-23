import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  estadoDoPedido,
  podeExportarOTitular,
  resumoDasContagens,
} from './exportacao-do-titular.js';

describe('exportação do titular (S2-G11): regras da tela', () => {
  it('só DONO com a caixa de entrada vê a ação', () => {
    const inbox = 'atendimento.inbox';

    assert.equal(podeExportarOTitular({ role: 'DONO', featuresAtivas: [inbox] }), true);
    assert.equal(podeExportarOTitular({ role: 'OPERADOR', featuresAtivas: [inbox] }), false);
    assert.equal(podeExportarOTitular({ role: 'MASTER', featuresAtivas: [inbox] }), false);
    assert.equal(podeExportarOTitular({ role: 'DONO', featuresAtivas: [] }), false);
    assert.equal(podeExportarOTitular(null), false);
  });

  it('pedido pendente mostra o preparo; pronto mostra o resumo; falho mostra a mensagem do código', () => {
    assert.equal(estadoDoPedido({ status: 'pendente' }).estado, 'preparando');

    assert.equal(
      estadoDoPedido({ status: 'pronta', contagens: { conversas: 2, mensagens: 1 } }).texto,
      'Arquivo pronto para download. 2 conversas e 1 mensagem.',
    );

    assert.match(
      estadoDoPedido({ status: 'falhou', erroCodigo: 'INTERROMPIDA' }).texto,
      /interrompida/,
    );

    assert.match(
      estadoDoPedido({ status: 'falhou', erroCodigo: 'CODIGO_NOVO' }).texto,
      /Não foi possível gerar/,
    );

    assert.equal(estadoDoPedido(null).estado, 'nenhum');
  });

  it('contagens: singular e plural', () => {
    assert.equal(
      resumoDasContagens({ conversas: 1, mensagens: 0 }),
      'Arquivo pronto para download. 1 conversa e 0 mensagens.',
    );
  });
});
