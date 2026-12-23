/**
 * @file Testes das regras puras da anamnese pela conversa (S2-E02).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  dataCurta,
  formularioPadrao,
  motivoParaNaoEnviar,
  situacaoDoEnvio,
} from './formularios.js';

const PAPEIS = ['DONO', 'OPERADOR'];
const base = {
  papel: 'OPERADOR',
  papeisQuePodem: PAPEIS,
  janelaAberta: true,
  temPessoa: true,
  temFormularios: true,
};

describe('dataCurta', () => {
  it('dd/mm/aaaa no fuso de São Paulo', () => {
    assert.equal(dataCurta('2026-12-20T02:30:00Z'), '19/12/2026');
  });

  it('data inválida ou ausente vira vazio', () => {
    assert.equal(dataCurta(null), '');
    assert.equal(dataCurta('nao-e-data'), '');
  });
});

describe('formularioPadrao', () => {
  it('marca o que tem anamnese ou ficha no nome, sem diferenciar maiúscula', () => {
    assert.equal(
      formularioPadrao([
        { id: 'a', nome: 'Pesquisa de satisfação' },
        { id: 'b', nome: 'FICHA do paciente' },
      ]),
      'b',
    );

    assert.equal(formularioPadrao([{ id: 'c', nome: 'Anamnese' }]), 'c');
  });

  it('sem nome parecido, o primeiro da lista; sem lista, nulo', () => {
    assert.equal(
      formularioPadrao([
        { id: 'x', nome: 'Contrato' },
        { id: 'y', nome: 'Outro' },
      ]),
      'x',
    );

    assert.equal(formularioPadrao([]), null);
    assert.equal(formularioPadrao(undefined), null);
  });
});

describe('motivoParaNaoEnviar', () => {
  it('sem bloqueio quando tudo está certo', () => {
    assert.equal(motivoParaNaoEnviar(base), null);
  });

  it('MASTER e papel vazio não enviam', () => {
    assert.match(motivoParaNaoEnviar({ ...base, papel: 'MASTER' }), /dono e os operadores/);
    assert.match(motivoParaNaoEnviar({ ...base, papel: undefined }), /dono e os operadores/);
  });

  it('sem pessoa do CRM, a explicação pede para vincular', () => {
    assert.match(motivoParaNaoEnviar({ ...base, temPessoa: false }), /Vincule a pessoa/);
  });

  it('janela de 24 h fechada explica o que o cliente precisa fazer', () => {
    assert.match(motivoParaNaoEnviar({ ...base, janelaAberta: false }), /24 horas/);
  });

  it('sem formulário ativo, manda configurar no CRM', () => {
    assert.match(motivoParaNaoEnviar({ ...base, temFormularios: false }), /Configurações do CRM/);
  });

  it('a ordem prioriza o papel, depois a pessoa, a janela e os formulários', () => {
    assert.match(
      motivoParaNaoEnviar({ ...base, papel: 'MASTER', temPessoa: false, janelaAberta: false }),
      /dono e os operadores/,
    );

    assert.match(
      motivoParaNaoEnviar({ ...base, temPessoa: false, janelaAberta: false }),
      /Vincule a pessoa/,
    );
  });
});

describe('situacaoDoEnvio', () => {
  it('enviada com a data do envio', () => {
    assert.deepEqual(situacaoDoEnvio({ situacao: 'enviada', enviadaEm: '2026-12-10T12:00:00Z' }), {
      rotulo: 'Anamnese enviada em 10/12/2026',
      tom: 'neutro',
    });
  });

  it('preenchida com a data que o CRM devolveu', () => {
    assert.deepEqual(
      situacaoDoEnvio({
        situacao: 'preenchida',
        enviadaEm: '2026-12-01T12:00:00Z',
        preenchidaEm: '2026-12-10T12:00:00Z',
      }),
      { rotulo: 'Anamnese preenchida em 10/12/2026', tom: 'ok' },
    );
  });

  it('expirada em linguagem simples', () => {
    const situacao = situacaoDoEnvio({ situacao: 'expirada', enviadaEm: '2026-12-01T12:00:00Z' });

    assert.equal(situacao.tom, 'alerta');
    assert.match(situacao.rotulo, /expirou ou foi cancelado/);
  });

  it('sem situação do CRM, diz que está indisponível', () => {
    assert.equal(situacaoDoEnvio({ situacao: null }).tom, 'indisponivel');
  });
});
