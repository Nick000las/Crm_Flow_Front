import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { TIQUES } from '../constants.js';
import {
  agruparPorDia,
  caminhoDaFicha,
  conversasEmOrdem,
  detalheDoEvento,
  estadoDaJanela,
  janelaDoErro,
  linhaDoTempo,
  mensagensEmOrdem,
  nomeDaConversa,
  nomeDoAutor,
  podeAbrirFicha,
  podeAtribuirAMim,
  podeTransferir,
  quandoNaLista,
  resumoDaUltima,
  rotuloDaJanela,
  rotuloDoDia,
  textoDoEvento,
  tiqueDaMensagem,
} from './inbox.js';

// Datas locais: o teste não depende do fuso da máquina.
const AGORA = new Date(2026, 11, 6, 15, 0);
const local = (dia, hora, minuto = 0, mes = 11, ano = 2026) =>
  new Date(ano, mes, dia, hora, minuto).toISOString();

describe('mensagensEmOrdem', () => {
  it('R-28: no mesmo segundo, a ordem de chegada (`seq`), não a do id', () => {
    const segundo = local(6, 10);
    const paginas = [
      {
        itens: [
          { id: 'a', criadaEm: segundo, seq: '10' },
          { id: 'z', criadaEm: segundo, seq: '9' },
          { id: 'm', criadaEm: segundo, seq: '8' },
        ],
      },
    ];

    assert.deepEqual(
      mensagensEmOrdem(paginas).map((m) => m.id),
      ['m', 'z', 'a'],
    );
  });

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

describe('linhaDoTempo e textoDoEvento (S1-E03)', () => {
  it('intercala eventos e mensagens em ordem de horário', () => {
    const itens = linhaDoTempo(
      [
        { id: 'm1', criadaEm: local(6, 9) },
        { id: 'm2', criadaEm: local(6, 11) },
      ],
      [{ id: 'e1', tipo: 'transferencia', criadoEm: local(6, 10) }],
    );

    assert.deepEqual(
      itens.map((item) => [item.id, item.tipoDoItem]),
      [
        ['m1', 'mensagem'],
        ['e1', 'evento'],
        ['m2', 'mensagem'],
      ],
    );
  });

  it('descreve transferência, atribuição a outro e "pegou"', () => {
    const ana = { id: 'a', nome: 'Ana' };
    const beto = { id: 'b', nome: 'Beto' };

    assert.equal(
      textoDoEvento({ tipo: 'transferencia', autor: ana, para: beto }),
      'Ana transferiu para Beto',
    );

    assert.equal(
      textoDoEvento({ tipo: 'atribuicao', autor: ana, para: beto }),
      'Ana atribuiu a conversa a Beto',
    );

    assert.equal(
      textoDoEvento({ tipo: 'atribuicao', autor: ana, para: ana }),
      'Ana pegou a conversa',
    );
  });

  it('descreve a atribuição do roteamento sem autor, com a nota como detalhe (S3-C02)', () => {
    const roteada = {
      tipo: 'roteamento',
      autor: null,
      para: { id: 'u2', nome: 'Beto' },
      nota: 'Responsável pelo cliente',
    };

    assert.equal(textoDoEvento(roteada), 'Atribuída automaticamente a Beto');
    assert.equal(detalheDoEvento(roteada), 'Responsável pelo cliente');

    assert.equal(
      textoDoEvento({ ...roteada, para: null }),
      'Atribuída automaticamente a um usuário removido',
    );
  });

  it('descreve o transbordo pelo gatilho, sem autor, e mostra o termo como detalhe (S1-D04)', () => {
    const transbordo = (gatilho, termo = null) => ({
      tipo: 'transbordo',
      autor: null,
      para: null,
      nota: null,
      transbordo: gatilho ? { gatilho, motivo: null, termo } : null,
    });

    assert.equal(
      textoDoEvento(transbordo('pedido_do_cliente')),
      'O cliente pediu atendimento humano',
    );

    assert.equal(
      textoDoEvento(transbordo('palavra_de_risco', 'procon')),
      'Palavra de risco levou a conversa para a equipe',
    );

    assert.equal(
      textoDoEvento(transbordo('etapa', 'Proposta')),
      'O card entrou numa etapa que para o bot',
    );

    assert.equal(detalheDoEvento(transbordo('etapa', 'Proposta')), 'Proposta');
    assert.equal(textoDoEvento(transbordo('regra')), 'O bot passou a conversa para a equipe');
    // Gatilho novo ou ausente nunca deixa o item em branco.
    assert.equal(textoDoEvento(transbordo('outro')), 'O bot passou a conversa para a equipe');
    assert.equal(textoDoEvento(transbordo(null)), 'O bot passou a conversa para a equipe');
    assert.equal(detalheDoEvento(transbordo('palavra_de_risco', 'procon')), 'procon');
    assert.equal(detalheDoEvento(transbordo('regra')), null);

    assert.equal(
      detalheDoEvento({ tipo: 'transferencia', nota: 'proposta anual' }),
      'proposta anual',
    );

    assert.equal(detalheDoEvento({ tipo: 'atribuicao', nota: null }), null);
  });

  it('regras de quem vê os botões', () => {
    const semDono = { responsavel: null };
    const minha = { responsavel: { id: 'u1' } };

    assert.equal(podeAtribuirAMim(semDono, 'OPERADOR'), true);
    assert.equal(podeAtribuirAMim(semDono, 'MASTER'), false);
    assert.equal(podeAtribuirAMim(minha, 'OPERADOR'), false);
    assert.equal(podeTransferir(minha, { id: 'u1', role: 'OPERADOR' }), true);
    assert.equal(podeTransferir(minha, { id: 'u2', role: 'OPERADOR' }), false);
    assert.equal(podeTransferir(semDono, { id: 'u2', role: 'OPERADOR' }), false);
    assert.equal(podeTransferir(minha, { id: 'u2', role: 'DONO' }), true);
    assert.equal(podeTransferir(minha, { id: 'u3', role: 'MASTER' }), false);
  });
});

describe('ficha da pessoa a partir da conversa (S1-E07)', () => {
  const equipe = (role, modulosAtivos = ['atendimento', 'crm']) => ({ role, modulosAtivos });
  const comPessoa = { pessoa: { id: 'p-1', nome: 'Ana', situacao: 'ativo' } };

  it('caminhoDaFicha: rota filha da caixa, com o id codificado', () => {
    assert.equal(caminhoDaFicha('p-1'), '/atendimento/inbox/leads/p-1');
    assert.equal(caminhoDaFicha('a/b'), '/atendimento/inbox/leads/a%2Fb');
  });

  it('podeAbrirFicha: com pessoa, CRM contratado e papel da equipe', () => {
    for (const role of ['MASTER', 'DONO', 'OPERADOR']) {
      assert.equal(podeAbrirFicha(comPessoa, equipe(role)), true, role);
    }
  });

  it('podeAbrirFicha: sem pessoa ligada, não mostra', () => {
    assert.equal(podeAbrirFicha({ pessoa: null }, equipe('DONO')), false);
    assert.equal(podeAbrirFicha({ pessoa: { id: null } }, equipe('DONO')), false);
    assert.equal(podeAbrirFicha(null, equipe('DONO')), false);
  });

  it('podeAbrirFicha: sem o módulo CRM na sessão, não mostra', () => {
    assert.equal(podeAbrirFicha(comPessoa, equipe('DONO', ['atendimento'])), false);
  });

  it('podeAbrirFicha: papel fora da equipe do inbox (BOT), não mostra', () => {
    assert.equal(podeAbrirFicha(comPessoa, equipe('BOT')), false);
  });
});

describe('nomeDoAutor', () => {
  it('bot: o nome do assistente na conversa (S1-G04); sem nome, o rótulo genérico', () => {
    assert.equal(nomeDoAutor({ tipo: 'bot', usuarioId: null, nome: 'Luna' }, 'eu'), 'Luna');
    assert.equal(nomeDoAutor({ tipo: 'bot', usuarioId: null, nome: null }, 'eu'), 'Assistente');
  });

  it('atendente, sistema e cliente seguem como antes', () => {
    assert.equal(nomeDoAutor({ tipo: 'atendente', usuarioId: 'eu', nome: 'Bia' }, 'eu'), 'Você');

    assert.equal(
      nomeDoAutor({ tipo: 'atendente', usuarioId: 'outro', nome: 'Caio' }, 'eu'),
      'Caio',
    );

    assert.equal(nomeDoAutor({ tipo: 'sistema', usuarioId: null, nome: null }, 'eu'), 'Automação');
    assert.equal(nomeDoAutor({ tipo: 'cliente', usuarioId: null, nome: null }, 'eu'), null);
  });
});
