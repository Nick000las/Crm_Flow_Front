/**
 * @file Testes das regras puras da lista de espera na tela (S3-B02): o pedido em uma linha, quem
 * configura e o formulário da configuração dos avisos.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  corpoDaConfiguracao,
  descricaoDoPedido,
  diasDoPedido,
  podeConfigurarAvisos,
  validarConfiguracao,
  valoresDaConfiguracao,
} from './lista-de-espera.js';

const OPCOES = {
  lote: { minimo: 1, maximo: 5 },
  janelaRespostaMinutos: { minimo: 15, maximo: 1440 },
  validadeDias: { minimo: 1, maximo: 90 },
  variaveis: ['nome', 'data', 'hora', 'servico', 'profissional'],
};

const CONFIG = {
  avisosAtivos: true,
  lote: 1,
  janelaRespostaMinutos: 60,
  validadeDias: 30,
  template: null,
};

describe('pedido', () => {
  it('descreve serviço, profissional, unidade, dias e período', () => {
    assert.equal(diasDoPedido({ dataDe: '2030-03-05', dataAte: '2030-03-05' }), '05/03');

    assert.equal(
      descricaoDoPedido({
        servicoNome: 'Consulta',
        recursoNome: 'Dra. Ana',
        unidadeNome: 'Centro',
        dataDe: '2030-03-05',
        dataAte: '2030-03-07',
        periodo: 'tarde',
      }),
      'Consulta com Dra. Ana na unidade Centro · 05/03 a 07/03 · à tarde',
    );

    assert.equal(
      descricaoDoPedido({
        servicoNome: null,
        recursoNome: null,
        unidadeNome: null,
        dataDe: '2030-03-05',
        dataAte: '2030-03-05',
        periodo: 'qualquer',
      }),
      'Qualquer serviço com qualquer profissional · 05/03 · qualquer horário',
    );
  });

  it('só o DONO com a caixa de entrada configura os avisos', () => {
    const dono = {
      role: 'DONO',
      featuresAtivas: ['atendimento.inbox'],
      modulosAtivos: ['atendimento'],
    };

    assert.equal(podeConfigurarAvisos(dono), true);
    assert.equal(podeConfigurarAvisos({ ...dono, role: 'OPERADOR' }), false);
    assert.equal(podeConfigurarAvisos({ ...dono, featuresAtivas: [] }), false);
  });
});

describe('configuração', () => {
  it('ida e volta sem template', () => {
    const valores = valoresDaConfiguracao(CONFIG);

    assert.deepEqual(validarConfiguracao(valores, OPCOES), {});
    assert.deepEqual(corpoDaConfiguracao(valores), CONFIG);
  });

  it('com template, as variáveis na ordem', () => {
    const valores = {
      ...valoresDaConfiguracao(CONFIG),
      templateNome: 'vaga_na_lista_de_espera',
      templateVariaveis: 'nome, servico,data , hora',
    };

    assert.deepEqual(corpoDaConfiguracao(valores).template, {
      nome: 'vaga_na_lista_de_espera',
      idioma: 'pt_BR',
      variaveis: ['nome', 'servico', 'data', 'hora'],
    });
  });

  it('recusa número fora da faixa, nome e variável inválidos', () => {
    const erros = validarConfiguracao(
      {
        ...valoresDaConfiguracao(CONFIG),
        lote: '9',
        janelaRespostaMinutos: '1,5',
        templateNome: 'Vaga Livre',
        templateVariaveis: 'nome, telefone',
      },
      OPCOES,
    );

    assert.deepEqual(Object.keys(erros).sort(), [
      'janelaRespostaMinutos',
      'lote',
      'templateNome',
      'templateVariaveis',
    ]);
  });
});
