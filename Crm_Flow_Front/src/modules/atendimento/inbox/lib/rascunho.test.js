import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { acaoDaTecla, acoesDoRascunho, conflitoDoRascunho, envioIncerto } from './rascunho.js';

describe('conflitoDoRascunho', () => {
  it('lê o código do 409 e ignora o resto', () => {
    for (const codigo of ['rascunho_ja_decidido', 'rascunho_obsoleto', 'rascunho_sem_texto']) {
      assert.equal(conflitoDoRascunho({ status: 409, details: { codigo } }), codigo);
    }

    assert.equal(conflitoDoRascunho({ status: 409, details: { codigo: 'outro' } }), null);
    assert.equal(conflitoDoRascunho({ status: 422, details: { codigo: 'fora_da_janela' } }), null);
    assert.equal(conflitoDoRascunho(null), null);
  });
});

describe('envioIncerto', () => {
  it('rede e 5xx: não se sabe se saiu; 4xx: não saiu', () => {
    assert.equal(envioIncerto({ status: null }), true);
    assert.equal(envioIncerto({ status: 503 }), true);
    assert.equal(envioIncerto({ status: 422 }), false);
  });
});

describe('acoesDoRascunho', () => {
  const base = { papel: 'OPERADOR', texto: 'Oi', janelaFechada: false };

  it('DONO e OPERADOR aprovam, editam e assumem', () => {
    for (const papel of ['DONO', 'OPERADOR']) {
      assert.deepEqual(acoesDoRascunho({ ...base, papel }), {
        decide: true,
        aprovar: true,
        editar: true,
        assumir: true,
      });
    }
  });

  it('MASTER só lê', () => {
    assert.deepEqual(acoesDoRascunho({ ...base, papel: 'MASTER' }), {
      decide: false,
      aprovar: false,
      editar: false,
      assumir: false,
    });
  });

  it('janela fechada: só assumir', () => {
    const acoes = acoesDoRascunho({ ...base, janelaFechada: true });

    assert.equal(acoes.aprovar, false);
    assert.equal(acoes.editar, false);
    assert.equal(acoes.assumir, true);
  });

  it('sem texto: não aprova, mas edita', () => {
    const acoes = acoesDoRascunho({ ...base, texto: null });

    assert.equal(acoes.aprovar, false);
    assert.equal(acoes.editar, true);
  });
});

describe('acaoDaTecla', () => {
  it('A aprova, E edita, U assume; o resto não é do rascunho', () => {
    assert.equal(acaoDaTecla('a'), 'aprovar');
    assert.equal(acaoDaTecla('e'), 'editar');
    assert.equal(acaoDaTecla('u'), 'assumir');

    for (const tecla of ['j', 'k', 'g', 's', 'd', 'c', '/', 'Enter', undefined]) {
      assert.equal(acaoDaTecla(tecla), null);
    }
  });
});
