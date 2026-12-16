import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ATALHOS_DO_INBOX } from './atalhos.js';
import {
  blocosDoCrm,
  caminhoDoNegocio,
  extrasDoResumo,
  linhaDoOrcamento,
  painelAbertoPorPadrao,
  podeEditarPessoa,
  telefoneDoPainel,
  ultimoEnvioDeAnamnese,
  valorDoNegocio,
} from './painel-da-conversa.js';

const COM_CRM = Object.freeze({ role: 'DONO', modulosAtivos: ['atendimento', 'crm'] });

describe('blocos do painel', () => {
  it('os blocos do CRM pedem pessoa ligada e o módulo contratado', () => {
    assert.equal(blocosDoCrm({ pessoa: { id: 'p1' } }, COM_CRM), true);
    assert.equal(blocosDoCrm({ pessoa: null }, COM_CRM), false);

    assert.equal(
      blocosDoCrm({ pessoa: { id: 'p1' } }, { ...COM_CRM, modulosAtivos: ['atendimento'] }),
      false,
    );
  });
});

describe('dados do painel', () => {
  it('telefone com a máscara do CRM; sem telefone, nulo', () => {
    assert.equal(telefoneDoPainel('11999990000'), '(11) 99999-0000');
    assert.equal(telefoneDoPainel('+5511999990000'), '+55 (11) 99999-0000');
    assert.equal(telefoneDoPainel(null), null);
    assert.equal(telefoneDoPainel(''), null);
  });

  it('valor em reais; sem valor, nulo', () => {
    assert.match(valorDoNegocio({ valor: 1500 }), /1\.500,00/);
    assert.equal(valorDoNegocio({ valor: null }), null);
    assert.equal(valorDoNegocio(undefined), null);
  });

  it('linha do orçamento mais recente com número, situação e total', () => {
    assert.match(
      linhaDoOrcamento({ numero: 2, situacao: 'enviado', totalCentavos: 5000 }),
      /^#2 · Enviado · R\$\s50,00$/,
    );

    assert.match(
      linhaDoOrcamento({ numero: 1, situacao: 'expirado', totalCentavos: 100 }),
      /Expirado/,
    );

    assert.equal(linhaDoOrcamento(null), null);
  });

  it('o link do negócio escapa o id', () => {
    assert.equal(caminhoDoNegocio('o 1'), '/crm/negocios/oportunidades/o%201');
  });

  it('conta as oportunidades que ficaram só na ficha', () => {
    assert.equal(extrasDoResumo({ total: 3, oportunidades: [1, 2, 3] }), 0);
    assert.equal(extrasDoResumo({ total: 12, oportunidades: new Array(10).fill(0) }), 7);
    assert.equal(extrasDoResumo({ total: 0, oportunidades: [] }), 0);
  });
});

describe('abertura do painel', () => {
  it('abre por padrão nas telas largas; só a preferência explícita fecha', () => {
    assert.equal(painelAbertoPorPadrao(null), true);
    assert.equal(painelAbertoPorPadrao(true), true);
    assert.equal(painelAbertoPorPadrao(false), false);
  });

  it('a tecla P está na lista de atalhos do inbox', () => {
    const ids = ATALHOS_DO_INBOX.flatMap((grupo) => grupo.itens.map((item) => item.id));

    assert.ok(ids.includes('painel'));
  });
});

describe('edição pelo painel e anamnese', () => {
  const conversa = { pessoa: { id: 'p1' } };

  it('DONO e OPERADOR editam; o MASTER só lê; sem pessoa ou sem CRM, ninguém', () => {
    assert.equal(podeEditarPessoa(conversa, COM_CRM), true);
    assert.equal(podeEditarPessoa(conversa, { ...COM_CRM, role: 'OPERADOR' }), true);
    assert.equal(podeEditarPessoa(conversa, { ...COM_CRM, role: 'MASTER' }), false);
    assert.equal(podeEditarPessoa({ pessoa: null }, COM_CRM), false);
    assert.equal(podeEditarPessoa(conversa, { ...COM_CRM, modulosAtivos: ['atendimento'] }), false);
  });

  it('o último envio de anamnese é o de data mais nova', () => {
    const velho = { id: 'a', enviadaEm: '2026-01-01T10:00:00Z' };
    const novo = { id: 'b', enviadaEm: '2026-02-01T10:00:00Z' };

    assert.equal(ultimoEnvioDeAnamnese([velho, novo]).id, 'b');
    assert.equal(ultimoEnvioDeAnamnese([novo, velho]).id, 'b');
    assert.equal(ultimoEnvioDeAnamnese([]), null);
    assert.equal(ultimoEnvioDeAnamnese(undefined), null);
  });
});
