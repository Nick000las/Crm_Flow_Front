import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { TIQUES } from '../constants.js';
import {
  agruparPorDia,
  conversasEmOrdem,
  estadoDaJanela,
  janelaDoErro,
  mensagensEmOrdem,
  nomeDaConversa,
  quandoNaLista,
  resumoDaUltima,
  rotuloDaJanela,
  rotuloDoDia,
  tiqueDaMensagem,
} from './inbox.js';

// Datas locais: o teste não depende do fuso da máquina.
const AGORA = new Date(2026, 11, 6, 15, 0);
const local = (dia, hora, minuto = 0, mes = 11, ano = 2026) =>
  new Date(ano, mes, dia, hora, minuto).toISOString();

describe('mensagensEmOrdem', () => {
  it('junta as páginas (da mais nova para a mais antiga) em ordem crescente, sem repetir', () => {
    const paginas = [
      {
        itens: [
          { id: 'c', criadaEm: local(6, 10) },
          { id: 'b', criadaEm: local(6, 9) },
        ],
      },
      {
        itens: [
          { id: 'b', criadaEm: local(6, 9) },
          { id: 'a', criadaEm: local(5, 9) },
        ],
      },
    ];

    assert.deepEqual(
      mensagensEmOrdem(paginas).map((m) => m.id),
      ['a', 'b', 'c'],
    );
  });

  it('desempata pelo id quando a hora é a mesma', () => {
    const mesma = local(6, 9);

    assert.deepEqual(
      mensagensEmOrdem([
        {
          itens: [
            { id: 'y', criadaEm: mesma },
            { id: 'x', criadaEm: mesma },
          ],
        },
      ]).map((m) => m.id),
      ['x', 'y'],
    );
  });

  it('sem páginas, lista vazia', () => {
    assert.deepEqual(mensagensEmOrdem(undefined), []);
  });
});

describe('conversasEmOrdem', () => {
  it('mantém a ordem da API e descarta a repetida entre páginas', () => {
    const lista = conversasEmOrdem([
      { itens: [{ id: '1' }, { id: '2' }] },
      { itens: [{ id: '2' }, { id: '3' }] },
    ]);

    assert.deepEqual(
      lista.map((c) => c.id),
      ['1', '2', '3'],
    );
  });
});

describe('agruparPorDia', () => {
  it('separa por dia local com Hoje, Ontem e a data por extenso', () => {
    const grupos = agruparPorDia(
      [
        { id: '1', criadaEm: local(1, 9) },
        { id: '2', criadaEm: local(5, 23, 59) },
        { id: '3', criadaEm: local(6, 0, 1) },
        { id: '4', criadaEm: local(6, 14) },
      ],
      AGORA,
    );

    assert.deepEqual(
      grupos.map((g) => [g.rotulo, g.mensagens.map((m) => m.id)]),
      [
        ['1 de dezembro', ['1']],
        ['Ontem', ['2']],
        ['Hoje', ['3', '4']],
      ],
    );
  });

  it('põe o ano em data de outro ano e ignora data inválida', () => {
    const grupos = agruparPorDia(
      [
        { id: '1', criadaEm: local(30, 9, 0, 11, 2025) },
        { id: '2', criadaEm: 'não é data' },
      ],
      AGORA,
    );

    assert.equal(grupos.length, 1);
    assert.equal(grupos[0].rotulo, '30 de dezembro de 2025');
  });

  it('rotuloDoDia: hoje e ontem atravessando a virada do mês', () => {
    const primeiroDeJaneiro = new Date(2027, 0, 1, 8);

    assert.equal(rotuloDoDia(new Date(2027, 0, 1, 0, 0), primeiroDeJaneiro), 'Hoje');
    assert.equal(rotuloDoDia(new Date(2026, 11, 31, 23, 0), primeiroDeJaneiro), 'Ontem');
  });
});

describe('tiqueDaMensagem', () => {
  const saida = (statusEntrega, envioEstado) => ({ direcao: 'saida', statusEntrega, envioEstado });

  it('mensagem de entrada não tem tique', () => {
    assert.equal(tiqueDaMensagem({ direcao: 'entrada', statusEntrega: null }), null);
  });

  it('pendente e enviando mostram o relógio, mesmo com o `enviado` padrão do banco', () => {
    assert.equal(tiqueDaMensagem(saida('enviado', 'pendente')), TIQUES.PENDENTE);
    assert.equal(tiqueDaMensagem(saida('enviado', 'enviando')), TIQUES.PENDENTE);
  });

  it('segue o status da Meta: enviado, entregue e lido', () => {
    assert.equal(tiqueDaMensagem(saida('enviado', 'enviado')), TIQUES.ENVIADO);
    assert.equal(tiqueDaMensagem(saida('entregue', 'enviado')), TIQUES.ENTREGUE);
    assert.equal(tiqueDaMensagem(saida('lido', 'enviado')), TIQUES.LIDO);
  });

  it('status confirmado vence o envio ainda marcado como enviando (webhook antes da resposta)', () => {
    assert.equal(tiqueDaMensagem(saida('entregue', 'enviando')), TIQUES.ENTREGUE);
  });

  it('falha do envio ou da entrega vence tudo', () => {
    assert.equal(tiqueDaMensagem(saida('enviado', 'falhou')), TIQUES.FALHOU);
    assert.equal(tiqueDaMensagem(saida('falhou', 'enviado')), TIQUES.FALHOU);
  });

  it('sem estado do envio (mensagem antiga), vale o status', () => {
    assert.equal(tiqueDaMensagem(saida('enviado', null)), TIQUES.ENVIADO);
  });
});

describe('janela de 24 h', () => {
  it('aberta até o fim, com quanto falta para fechar', () => {
    const janela = estadoDaJanela(new Date(AGORA.getTime() + 60_000).toISOString(), AGORA);

    assert.equal(janela.aberta, true);
    assert.equal(janela.nuncaAbriu, false);
    assert.equal(janela.fechaEmMs, 60_000);
  });

  it('fechada quando o fim já passou (ou é agora)', () => {
    assert.equal(estadoDaJanela(AGORA.toISOString(), AGORA).aberta, false);

    const janela = estadoDaJanela(new Date(AGORA.getTime() - 1).toISOString(), AGORA);

    assert.equal(janela.aberta, false);
    assert.equal(janela.nuncaAbriu, false);
    assert.equal(janela.fechaEmMs, null);
  });

  it('`null`: o cliente nunca escreveu, a janela nunca abriu', () => {
    const janela = estadoDaJanela(null, AGORA);

    assert.equal(janela.aberta, false);
    assert.equal(janela.nuncaAbriu, true);
  });

  it('janelaDoErro lê o 422 JANELA_FECHADA e ignora outros erros', () => {
    const fim = local(5, 10);

    assert.equal(janelaDoErro({ code: 'JANELA_FECHADA', details: { janelaAbertaAte: fim } }), fim);
    assert.equal(janelaDoErro({ code: 'JANELA_FECHADA', details: {} }), null);
    assert.equal(janelaDoErro({ code: 'VALIDATION_ERROR' }), undefined);
    assert.equal(janelaDoErro(null), undefined);
  });

  it('rotuloDaJanela diz "amanhã" quando fecha no dia seguinte', () => {
    assert.match(rotuloDaJanela(new Date(2026, 11, 6, 18, 30), AGORA), /até 18:30\.$/);
    assert.match(rotuloDaJanela(new Date(2026, 11, 7, 9, 5), AGORA), /até amanhã, 09:05\.$/);
  });
});

describe('lista de conversas', () => {
  it('quandoNaLista: hora hoje, Ontem, dia/mês no ano e com ano antes', () => {
    assert.equal(quandoNaLista(local(6, 9, 5), AGORA), '09:05');
    assert.equal(quandoNaLista(local(5, 9), AGORA), 'Ontem');
    assert.equal(quandoNaLista(local(2, 9), AGORA), '02/12');
    assert.equal(quandoNaLista(local(2, 9, 0, 11, 2025), AGORA), '02/12/25');
    assert.equal(quandoNaLista(null, AGORA), '');
  });

  it('nomeDaConversa: pessoa, perfil, telefone e, sem nada, texto fixo', () => {
    const contato = { nomePerfil: 'Perfil', telefone: '+5511999990000' };

    assert.equal(nomeDaConversa({ pessoa: { nome: 'Ana' }, contato }), 'Ana');
    assert.equal(nomeDaConversa({ pessoa: { nome: null }, contato }), 'Perfil');

    assert.equal(
      nomeDaConversa({ pessoa: null, contato: { ...contato, nomePerfil: ' ' } }),
      '+5511999990000',
    );

    assert.equal(
      nomeDaConversa({ pessoa: null, contato: { nomePerfil: null, telefone: null } }),
      'Contato sem nome',
    );
  });

  it('resumoDaUltima: o texto ou o tipo da mídia', () => {
    assert.equal(resumoDaUltima({ resumo: 'Oi', tipo: 'texto' }), 'Oi');
    assert.equal(resumoDaUltima({ resumo: null, tipo: 'audio' }), 'Áudio');
    assert.equal(resumoDaUltima(null), 'Sem mensagens');
  });
});
