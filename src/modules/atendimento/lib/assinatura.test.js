/**
 * @file Testa as regras da assinatura do atendente (S2-G08): opção do seletor, corpo do PUT,
 * papéis e a prévia "*Nome:* texto" espelhando o back.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  LIMITE_DO_NOME_NA_ASSINATURA,
  nomeParaPrevia,
  opcaoDaPreferencia,
  OPCOES_DA_ASSINATURA,
  podeDefinirPadrao,
  podeTerPreferencia,
  preferenciaDaOpcao,
  previaDaAssinatura,
  valeComAOpcao,
} from './assinatura.js';

describe('assinatura do atendente (S2-G08)', () => {
  it('converte a preferência do back em opção e de volta', () => {
    assert.equal(opcaoDaPreferencia(true), OPCOES_DA_ASSINATURA.ATIVA);
    assert.equal(opcaoDaPreferencia(false), OPCOES_DA_ASSINATURA.DESATIVADA);
    assert.equal(opcaoDaPreferencia(null), OPCOES_DA_ASSINATURA.SEGUIR);
    assert.equal(opcaoDaPreferencia(undefined), OPCOES_DA_ASSINATURA.SEGUIR);
    assert.equal(preferenciaDaOpcao('ativa'), true);
    assert.equal(preferenciaDaOpcao('desativada'), false);
    assert.equal(preferenciaDaOpcao('seguir'), null);
  });

  it('só o DONO muda o padrão; DONO e OPERADOR têm preferência; o MASTER só lê', () => {
    assert.equal(podeDefinirPadrao('DONO'), true);
    assert.equal(podeDefinirPadrao('OPERADOR'), false);
    assert.equal(podeTerPreferencia('OPERADOR'), true);
    assert.equal(podeTerPreferencia('MASTER'), false);
  });

  it('limpa o nome como o back faz', () => {
    assert.equal(nomeParaPrevia('  *Ana*  _Souza_ \n'), 'Ana Souza');
    assert.equal(nomeParaPrevia('***'), null);
    assert.equal(nomeParaPrevia(null), null);
    assert.equal(nomeParaPrevia('x'.repeat(100))?.length, LIMITE_DO_NOME_NA_ASSINATURA);
  });

  it('monta a prévia "*Nome:* texto" só quando assina e há nome', () => {
    assert.deepEqual(previaDaAssinatura({ ativa: true, nome: 'Ana', texto: 'Oi' }), {
      assinada: true,
      assinatura: '*Ana:*',
      texto: 'Oi',
    });

    assert.equal(previaDaAssinatura({ ativa: false, nome: 'Ana', texto: 'Oi' }).assinada, false);
    assert.equal(previaDaAssinatura({ ativa: true, nome: '', texto: 'Oi' }).assinada, false);
  });

  it('a opção escolhida ganha do padrão; "seguir" usa o padrão', () => {
    assert.equal(valeComAOpcao('ativa', false), true);
    assert.equal(valeComAOpcao('desativada', true), false);
    assert.equal(valeComAOpcao('seguir', true), true);
    assert.equal(valeComAOpcao('seguir', null), false);
  });
});
