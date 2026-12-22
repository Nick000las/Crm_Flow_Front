import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  comRespostaDaBase,
  podeConsultar,
  podeMelhorar,
  podeSugerir,
  podeUsarCopiloto,
  textoDoMotivo,
} from './copiloto.js';
import { TEXTOS_COPILOTO as T } from './copiloto-textos.js';

describe('podeUsarCopiloto', () => {
  it('DONO e OPERADOR sim; MASTER e sem papel não', () => {
    assert.equal(podeUsarCopiloto('DONO'), true);
    assert.equal(podeUsarCopiloto('OPERADOR'), true);
    assert.equal(podeUsarCopiloto('MASTER'), false);
    assert.equal(podeUsarCopiloto(undefined), false);
  });
});

describe('sugerir e melhorar', () => {
  it('sugerir só com o campo vazio; melhorar só com texto', () => {
    assert.equal(podeSugerir(''), true);
    assert.equal(podeSugerir('   '), true);
    assert.equal(podeSugerir('oi'), false);
    assert.equal(podeMelhorar(''), false);
    assert.equal(podeMelhorar('  '), false);
    assert.equal(podeMelhorar('oi'), true);
  });
});

describe('textoDoMotivo', () => {
  it('cada motivo do back tem texto; o desconhecido cai no padrão', () => {
    for (const motivo of Object.keys(T.motivos)) {
      assert.equal(textoDoMotivo({ motivo }), T.motivos[motivo]);
    }

    assert.equal(textoDoMotivo({ motivo: 'novo' }), T.motivoPadrao);
    assert.equal(textoDoMotivo(undefined), T.motivoPadrao);
  });

  it('cobre todos os motivos do back', () => {
    const doBack = [
      'sem_ia',
      'falhou',
      'sem_fala_do_cliente',
      'fontes_divergentes',
      'sem_fonte',
      'sem_sugestao',
      'dados_sensiveis',
      'alterou_valores',
      'base_nao_cobre',
      'sem_mensagens',
    ];

    assert.deepEqual(Object.keys(T.motivos).sort(), [...doBack].sort());
  });
});

describe('consulta à base', () => {
  it('pede ao menos 6 caracteres', () => {
    assert.equal(podeConsultar('  frete '), false);
    assert.equal(podeConsultar('garantia'), true);
  });

  it('inserir não apaga o que já estava no campo', () => {
    assert.equal(comRespostaDaBase('  ', 'São 90 dias.'), 'São 90 dias.');
    assert.equal(comRespostaDaBase('Olá! ', 'São 90 dias.'), 'Olá!\nSão 90 dias.');
  });
});
