/**
 * @file Testa as regras puras do cartão Google Calendar: estado da tela, aviso de retorno,
 * recursos vinculáveis e linhas recurso → calendário.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  avisoDoRetorno,
  dataDaConexao,
  estadoDaTela,
  ESTADOS_DA_TELA,
  leituraIndisponivel,
  linhasDeRecursos,
  motivoDoErro,
  naoConfigurado,
  opcoesDeCalendario,
  precisaReautorizar,
  recursosVinculaveis,
  semParametrosDeRetorno,
  textoDaUltimaSincronizacao,
  textoDeSincronizacao,
  totaisDeSincronizacao,
  ultimaLeituraDoGoogle,
} from './google-calendar.js';

const recursos = [
  { id: 'r1', tipo: 'profissional', nome: 'Ana', usuarioId: 'u1' },
  { id: 'r2', tipo: 'profissional', nome: 'Bia', usuarioId: 'u2' },
  { id: 'r3', tipo: 'sala', nome: 'Sala 1', usuarioId: null },
];

describe('estadoDaTela', () => {
  it('deriva o estado da API', () => {
    assert.equal(estadoDaTela(null), ESTADOS_DA_TELA.NAO_CONFIGURADO);
    assert.equal(estadoDaTela({ configurado: false }), ESTADOS_DA_TELA.NAO_CONFIGURADO);
    assert.equal(estadoDaTela({ configurado: true, conexao: null }), ESTADOS_DA_TELA.DESCONECTADO);

    assert.equal(
      estadoDaTela({ configurado: true, conexao: { estado: 'conectada' } }),
      ESTADOS_DA_TELA.CONECTADO,
    );

    assert.equal(
      estadoDaTela({ configurado: true, conexao: { estado: 'reautorizar' } }),
      ESTADOS_DA_TELA.REAUTORIZAR,
    );
  });
});

describe('avisoDoRetorno', () => {
  it('conectado vira sucesso', () => {
    const aviso = avisoDoRetorno(new URLSearchParams('google=conectado'));

    assert.equal(aviso.tipo, 'sucesso');
  });

  it('cada motivo tem texto próprio e o desconhecido cai no genérico', () => {
    const textos = [
      'negado',
      'estado_invalido',
      'estado_expirado',
      'falha_google',
      'nao_configurado',
    ].map((motivo) => avisoDoRetorno(new URLSearchParams(`google=erro&motivo=${motivo}`)).texto);

    assert.equal(new Set(textos).size, 5);
    assert.match(textos[0], /não autorizou/);

    const generico = avisoDoRetorno(new URLSearchParams('google=erro&motivo=xyz'));

    assert.equal(generico.tipo, 'erro');
    assert.match(generico.texto, /Não foi possível conectar/);
  });

  it('sem parâmetro não há aviso, e a limpeza preserva os outros', () => {
    assert.equal(avisoDoRetorno(new URLSearchParams('')), null);
    assert.equal(avisoDoRetorno(null), null);

    assert.equal(
      semParametrosDeRetorno(new URLSearchParams('google=erro&motivo=negado&x=1')).toString(),
      'x=1',
    );
  });
});

describe('recursosVinculaveis', () => {
  it('DONO e MASTER veem todos', () => {
    assert.equal(recursosVinculaveis(recursos, { role: 'DONO', id: 'x' }).length, 3);
    assert.equal(recursosVinculaveis(recursos, { role: 'MASTER', id: 'x' }).length, 3);
  });

  it('OPERADOR só o profissional dele', () => {
    assert.deepEqual(
      recursosVinculaveis(recursos, { role: 'OPERADOR', id: 'u2' }).map((r) => r.id),
      ['r2'],
    );

    assert.deepEqual(recursosVinculaveis(recursos, { role: 'OPERADOR', id: 'u9' }), []);
  });

  it('sem usuário ou sem lista devolve vazio', () => {
    assert.deepEqual(recursosVinculaveis(recursos, null), []);
    assert.deepEqual(recursosVinculaveis(undefined, { role: 'DONO' }), []);
  });
});

describe('linhasDeRecursos', () => {
  it('monta recurso → calendário atual', () => {
    const vinculos = [
      {
        recursoId: 'r1',
        calendarioId: 'c1',
        calendarioNome: 'Agenda da Ana',
        sincronizacao: { pendentes: 2, falhas: 1 },
      },
    ];
    const linhas = linhasDeRecursos(recursos, vinculos, { role: 'DONO', id: 'x' });

    assert.equal(linhas[0].calendarioId, 'c1');
    assert.equal(linhas[0].vinculado, true);
    assert.equal(linhas[0].falhas, 1);
    assert.equal(linhas[1].calendarioId, '');
    assert.equal(linhas[1].vinculado, false);
  });
});

describe('sincronização', () => {
  it('soma e descreve', () => {
    const total = totaisDeSincronizacao([
      { sincronizacao: { pendentes: 1, falhas: 0 } },
      { sincronizacao: { pendentes: 2, falhas: 3 } },
    ]);

    assert.deepEqual(total, { pendentes: 3, falhas: 3 });
    assert.equal(textoDeSincronizacao({ pendentes: 0, falhas: 0 }), '');

    assert.match(
      textoDeSincronizacao({ pendentes: 1, falhas: 1 }),
      /1 agendamento aguardando.*1 falha /,
    );
  });
});

describe('erros e opções', () => {
  it('lê o motivo do erro', () => {
    assert.equal(motivoDoErro({ details: { motivo: 'reautorizar' } }), 'reautorizar');
    assert.equal(precisaReautorizar({ details: { motivo: 'reautorizar' } }), true);
    assert.equal(naoConfigurado({ details: { motivo: 'nao_configurado' } }), true);
    assert.equal(motivoDoErro(null), null);
  });

  it('marca o calendário principal', () => {
    assert.deepEqual(
      opcoesDeCalendario([
        { id: 'a', nome: 'Pessoal', principal: true },
        { id: 'b', nome: 'Trabalho', principal: false },
      ]),
      [
        { valor: 'a', rotulo: 'Pessoal (principal)' },
        { valor: 'b', rotulo: 'Trabalho' },
      ],
    );
  });

  it('formata a data e tolera lixo', () => {
    assert.equal(dataDaConexao('2026-12-01T15:00:00.000Z'), '01/12/2026');
    assert.equal(dataDaConexao('lixo'), '');
    assert.equal(dataDaConexao(null), '');
  });
});

describe('textoDaUltimaSincronizacao', () => {
  it('mostra dia e hora no fuso de São Paulo', () => {
    assert.equal(
      textoDaUltimaSincronizacao('2026-12-01T15:05:00.000Z'),
      'Última sincronização em 01/12/2026 às 12:05.',
    );
  });

  it('campo ausente, nulo ou inválido diz que ainda não sincronizou', () => {
    for (const valor of [undefined, null, '', 'lixo']) {
      assert.equal(
        textoDaUltimaSincronizacao(valor),
        'Ainda não houve sincronização com o Google.',
      );
    }
  });
});

describe('ultimaLeituraDoGoogle e leituraIndisponivel', () => {
  it('pega o lidoEm mais recente e ignora nulos e inválidos', () => {
    const vinculos = [
      { lidoEm: '2026-12-01T10:00:00.000Z', leitura: 'ok' },
      { lidoEm: null, leitura: null },
      { lidoEm: 'lixo', leitura: 'ok' },
      { lidoEm: '2026-12-02T08:30:00.000Z', leitura: 'ok' },
    ];

    assert.equal(ultimaLeituraDoGoogle(vinculos), '2026-12-02T08:30:00.000Z');
    assert.equal(ultimaLeituraDoGoogle([{ lidoEm: null }]), null);
    assert.equal(ultimaLeituraDoGoogle(undefined), null);
  });

  it('avisa só quando algum vínculo está com leitura google_indisponivel', () => {
    assert.equal(leituraIndisponivel([{ leitura: 'ok' }, { leitura: null }]), false);

    assert.equal(
      leituraIndisponivel([{ leitura: 'ok' }, { leitura: 'google_indisponivel' }]),
      true,
    );

    assert.equal(leituraIndisponivel(null), false);
  });
});
