import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { inboxKeys } from '../query-keys.js';
import { avisoDosDados, chaveDoResumo, inicioDoTransbordo, textoDoMotivo } from './resumo.js';
import { TEXTOS_RESUMO as T } from './resumo-textos.js';

const DESDE = '2026-12-07T12:00:00.000Z';

describe('inicioDoTransbordo', () => {
  it('só vale com transbordo e conversa não resolvida', () => {
    const transbordo = { desde: DESDE };

    assert.equal(inicioDoTransbordo({ status: 'aberta', transbordo }), DESDE);
    assert.equal(inicioDoTransbordo({ status: 'resolvida', transbordo }), null);
    assert.equal(inicioDoTransbordo({ status: 'aberta', transbordo: null }), null);
    assert.equal(inicioDoTransbordo(undefined), null);
  });
});

describe('chaveDoResumo', () => {
  it('fica sob a chave da conversa e muda a cada transbordo', () => {
    const chave = chaveDoResumo('c1', DESDE);
    const daConversa = inboxKeys.conversa('c1');

    assert.deepEqual(chave.slice(0, daConversa.length), daConversa);
    assert.notDeepEqual(chave, chaveDoResumo('c1', 'outro'));
  });
});

describe('textoDoMotivo', () => {
  it('usa o motivo, com o termo; desconhecido cai no gatilho', () => {
    assert.equal(
      textoDoMotivo({ gatilho: 'palavra_de_risco', motivo: 'palavra_de_risco', termo: 'procon' }),
      'Palavra de risco na mensagem (termo "procon")',
    );

    assert.equal(
      textoDoMotivo({ gatilho: 'etapa', motivo: 'etapa_parar_bot', termo: 'Proposta' }),
      'O card entrou na etapa "Proposta", que para o bot',
    );

    assert.equal(
      textoDoMotivo({ gatilho: 'etapa', motivo: 'etapa_parar_bot', termo: null }),
      'O card entrou numa etapa que para o bot',
    );

    assert.equal(
      textoDoMotivo({ gatilho: 'regra', motivo: 'motivo_novo', termo: null }),
      T.gatilhos.regra,
    );
  });
});

describe('avisoDosDados', () => {
  it('explica por que não há dados', () => {
    assert.equal(avisoDosDados({ situacao: 'sem_pessoa', itens: [] }), T.semPessoa);
    assert.equal(avisoDosDados({ situacao: 'sem_acesso', itens: [] }), T.semAcesso);
    assert.equal(avisoDosDados({ situacao: 'ok', itens: [] }), T.semDados);
    assert.equal(avisoDosDados({ situacao: 'ok', itens: [{ chave: 'cidade' }] }), null);
  });
});
