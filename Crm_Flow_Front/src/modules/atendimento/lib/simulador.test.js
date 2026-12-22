/**
 * @file Testa as regras puras do simulador: leitura da rodada, histórico, catálogo e espera do 429.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  catalogoDoTeste,
  corpoDaSimulacao,
  esperaDoSimulador,
  historicoDoTeste,
  lerRodada,
  linhaDaFonte,
  linhasDasFerramentas,
  textoDaEspera,
  voltarAoTurno,
} from './simulador.js';

const turno = (texto, textoDoBot) => ({ id: 1, texto, rodada: { textoDoBot } });

describe('lerRodada', () => {
  it('resposta do autopilot: mostra o que sairia', () => {
    const rodada = lerRodada({
      decisao: 'responder',
      entrega: 'envio',
      resposta: 'Custa R$ 50,00.',
      envioSimulado: { tipo: 'texto', texto: 'Sou um assistente virtual. Custa R$ 50,00.' },
    });

    assert.equal(rodada.situacao, 'respondeu');
    assert.equal(rodada.textoDoBot, 'Sou um assistente virtual. Custa R$ 50,00.');
  });

  it('sombra: o texto é um rascunho', () => {
    const rodada = lerRodada({ decisao: 'perguntar', entrega: 'rascunho', resposta: 'Qual dia?' });

    assert.equal(rodada.situacao, 'rascunho');
    assert.equal(rodada.textoDoBot, 'Qual dia?');
  });

  it('transbordo sem envio: o texto do modelo fica retido', () => {
    const rodada = lerRodada({
      decisao: 'transbordar',
      entrega: 'nenhuma',
      motivo: 'preco_fora_do_catalogo',
      resposta: 'Custa R$ 10,00.',
      envioSimulado: null,
    });

    assert.equal(rodada.situacao, 'transbordo');
    assert.equal(rodada.textoDoBot, null);
    assert.equal(rodada.textoRetido, 'Custa R$ 10,00.');
  });

  it('rodada ignorada e anotações de vendas', () => {
    assert.equal(lerRodada({ resultado: 'ignorada', decisao: null }).situacao, 'ignorada');

    const rodada = lerRodada({
      decisao: 'responder',
      resposta: 'Ok',
      vendas: { dados: { gravaria: { nome: 'Ana' }, paraRevisar: [] }, leadQuente: {} },
    });

    assert.equal(rodada.anotariaDados, true);
    assert.equal(rodada.leadQuente, true);
    assert.deepEqual(rodada.tags, []);
  });

  it('tags que o bot aplicaria', () => {
    const rodada = lerRodada({
      decisao: 'responder',
      resposta: 'Ok',
      vendas: { tags: { resultado: 'simuladas', aplicaria: ['vip'] } },
    });

    assert.deepEqual(rodada.tags, ['vip']);
  });
});

describe('corpo do pedido', () => {
  it('intercala cliente e bot e termina no cliente', () => {
    assert.deepEqual(historicoDoTeste([turno('Oi', 'Olá!'), turno('?', null)], 'Preço?'), [
      { direcao: 'entrada', texto: 'Oi' },
      { direcao: 'saida', texto: 'Olá!' },
      { direcao: 'entrada', texto: '?' },
      { direcao: 'entrada', texto: 'Preço?' },
    ]);
  });

  it('manda só as 20 últimas', () => {
    const turnos = Array.from({ length: 15 }, (_, i) => turno(`c${i}`, `b${i}`));
    const historico = historicoDoTeste(turnos, 'fim');

    assert.equal(historico.length, 20);
    assert.deepEqual(historico.at(-1), { direcao: 'entrada', texto: 'fim' });
  });

  it('corta o catálogo nos limites e tira campos que o back recusa', () => {
    const [item] = catalogoDoTeste([
      {
        id: 'i1',
        ativo: true,
        nome: 'Corte',
        descricao: 'x'.repeat(600),
        preco: { centavos: 5000, aPartirDe: false },
      },
    ]);

    assert.deepEqual(Object.keys(item), ['nome', 'descricao', 'preco']);
    assert.equal(item.descricao.length, 500);
  });

  it('sem itens, não manda a chave catalogo', () => {
    const corpo = corpoDaSimulacao({ turnos: [], texto: 'Oi', modoIa: 'autopilot', itens: [] });

    assert.equal('catalogo' in corpo, false);
  });
});

describe('espera do 429', () => {
  it('usa o Retry-After inteiro, mesmo acima de 15 minutos', () => {
    assert.equal(esperaDoSimulador({ status: 429, retryAfter: 18000 }), 18000);
    assert.equal(esperaDoSimulador({ status: 429 }), 60);
    assert.equal(esperaDoSimulador({ status: 500 }), null);
  });

  it('escreve a espera em s, min ou h', () => {
    assert.equal(textoDaEspera(42), '42 s');
    assert.equal(textoDaEspera(61), '2 min');
    assert.equal(textoDaEspera(18000), '5 h');
  });
});

describe('S2-AJ06: fonte, ferramentas e voltar a um turno', () => {
  it('lerRodada guarda a fonte e as ferramentas da rodada simulada', () => {
    const fonte = { documentos: [] };
    const rodada = lerRodada({
      decisao: 'responder',
      entrega: 'envio',
      resposta: 'Ok',
      fonte,
      ferramentas: [{ nome: 'criar_negocio', situacao: 'sugerida' }],
    });

    assert.equal(rodada.fonte, fonte);
    assert.deepEqual(rodada.ferramentas, [{ nome: 'criar_negocio', situacao: 'sugerida' }]);
    assert.equal(lerRodada({ decisao: 'responder', resposta: 'Ok' }).fonte, null);
  });

  it('ferramentas aparecem como "o bot pediria", sem executar', () => {
    const [linha] = linhasDasFerramentas([{ nome: 'criar_negocio', situacao: 'executaria' }]);

    assert.match(linha, /^O bot pediria: criar_negocio \(faria sozinho\)\./u);
    assert.match(linha, /Nada foi executado/u);
    assert.deepEqual(linhasDasFerramentas(null), []);

    const [retencao] = linhasDasFerramentas([
      { nome: 'cancelar_agendamento', situacao: 'recusada', codigo: 'retencao_oferecida' },
    ]);

    assert.match(retencao, /ofereceria remarcar/u);
    assert.doesNotMatch(retencao, /retencao_oferecida|regras/u);
  });

  it('voltarAoTurno devolve os turnos anteriores e a mensagem do turno no campo', () => {
    const turnos = [
      { id: 1, texto: 'Oi', rodada: { textoDoBot: 'Olá' } },
      { id: 2, texto: 'Preço?', rodada: { textoDoBot: 'R$ 50' } },
      { id: 3, texto: 'Desconto?', rodada: null },
    ];

    assert.deepEqual(voltarAoTurno(turnos, 1), { turnos: [turnos[0]], texto: 'Preço?' });
    assert.deepEqual(voltarAoTurno(turnos, 0), { turnos: [], texto: 'Oi' });
    assert.deepEqual(voltarAoTurno(turnos, 9), { turnos, texto: '' });
    assert.equal(turnos.length, 3);
  });
});

describe('S2-AJ06: o que o bot usou na resposta', () => {
  it('linhaDaFonte nomeia rotina, regras e documentos, e some sem fonte', () => {
    const linha = linhaDaFonte({
      documentos: [{ id: 'd1', titulo: 'Tabela', paginas: [2] }],
      rotina: { id: 'r1', titulo: 'Orçamento', situacao: 'ativa' },
      regrasDoDono: { instrucoes: 'Seja breve' },
    });

    assert.match(linha, /^Usou: /u);
    assert.match(linha, /Rotina: Orçamento/u);
    assert.match(linha, /Regras do dono/u);
    assert.match(linha, /Documentos da base/u);
    assert.equal(linhaDaFonte(null), null);
    assert.equal(linhaDaFonte({}), null);
  });
});

describe('lerRodada: comportamento do bot (S2-G09)', () => {
  it('resposta dividida: as partes e o texto inteiro para o histórico', () => {
    const rodada = lerRodada({
      decisao: 'responder',
      entrega: 'envio',
      resposta: 'Primeira. Segunda.',
      envioSimulado: { tipo: 'texto', texto: 'Primeira.', partes: ['Primeira.', 'Segunda.'] },
    });

    assert.deepEqual(rodada.partes, ['Primeira.', 'Segunda.']);
    assert.equal(rodada.textoDoBot, 'Primeira.\n\nSegunda.');
  });

  it('uma parte só ou sem partes: sai inteira', () => {
    const rodada = lerRodada({
      decisao: 'responder',
      entrega: 'envio',
      envioSimulado: { tipo: 'texto', texto: 'Oi.', partes: ['Oi.'] },
    });

    assert.equal(rodada.partes, null);
    assert.equal(rodada.textoDoBot, 'Oi.');
  });

  it('citação e "ainda está aí?" do teste', () => {
    const rodada = lerRodada({
      decisao: 'perguntar',
      entrega: 'envio',
      envioSimulado: { tipo: 'texto', texto: 'Qual dia?', citando: 'Tem horário amanhã?' },
      aindaEstaAi: { depoisDeMinutos: 30, texto: 'Ainda está aí?' },
    });

    assert.equal(rodada.citando, 'Tem horário amanhã?');
    assert.deepEqual(rodada.aindaEstaAi, { depoisDeMinutos: 30, texto: 'Ainda está aí?' });
  });

  it('irritação: transbordo com o motivo, sem texto ao cliente', () => {
    const rodada = lerRodada({
      decisao: 'transbordar',
      motivo: 'irritacao_do_cliente',
      irritacao: { pontos: 2, sinais: ['frase_forte'] },
    });

    assert.equal(rodada.situacao, 'transbordo');
    assert.equal(rodada.motivo, 'irritacao_do_cliente');
    assert.equal(rodada.citando, null);
    assert.equal(rodada.aindaEstaAi, null);
  });
});
