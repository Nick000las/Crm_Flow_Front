import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  adicionarNo,
  atualizarDados,
  conectar,
  grafoSalvo,
  itensPorNo,
  lerErroDoFluxo,
  LIMITES_DO_FLUXO,
  parametrosDaAcao,
  paraXyflow,
  removerNo,
  saidasDoNo,
  trocarTipoDaResposta,
} from './fluxo-da-rotina.js';

const grafo = () => ({
  esquema: 1,
  nos: [
    { id: 'inicio', tipo: 'trigger', posicao: { x: 0, y: 0 }, dados: { quandoUsar: 'x' } },
    {
      id: 'p',
      tipo: 'question',
      posicao: { x: 0, y: 100 },
      dados: {
        texto: 'Qual?',
        resposta: { tipo: 'botoes', opcoes: [{ id: 'op_1', titulo: 'Sim' }] },
      },
    },
  ],
  arestas: [{ id: 'a_1', de: 'p', saida: 'op_1', para: 'inicio' }],
});

describe('fluxo da rotina', () => {
  it('calcula as saídas por tipo', () => {
    const [inicio, pergunta] = grafo().nos;

    assert.deepEqual(
      saidasDoNo(inicio).map((s) => s.id),
      ['padrao'],
    );

    assert.deepEqual(
      saidasDoNo(pergunta).map((s) => s.id),
      ['op_1', 'padrao'],
    );

    assert.deepEqual(saidasDoNo({ tipo: 'human_handoff' }), []);
  });

  it('mantém uma ligação por saída e desliga sem destino', () => {
    let g = conectar(grafo(), 'inicio', 'padrao', 'p');

    g = conectar(g, 'inicio', 'padrao', 'p');

    assert.equal(g.arestas.filter((a) => a.de === 'inicio').length, 1);
    assert.equal(conectar(g, 'inicio', 'padrao', '').arestas.length, 1);
    assert.equal(new Set(g.arestas.map((a) => a.id)).size, g.arestas.length);
  });

  it('apaga ligações de opções removidas e de passos removidos', () => {
    const semOpcao = atualizarDados(grafo(), 'p', { resposta: { tipo: 'livre', opcoes: [] } });

    assert.equal(semOpcao.arestas.length, 0);
    assert.equal(removerNo(grafo(), 'p').arestas.length, 0);
    assert.equal(removerNo(grafo(), 'inicio').nos.length, 2);
  });

  it('adiciona passos com id livre e respeita o limite', () => {
    const { grafo: g, id } = adicionarNo(grafo(), 'human_handoff');

    assert.equal(id, 'passo_1');
    assert.equal(g.nos.length, 3);

    const cheio = { nos: Array.from({ length: LIMITES_DO_FLUXO.nos }), arestas: [] };

    assert.equal(adicionarNo(cheio, 'question').id, null);
  });

  it('converte para o xyflow e agrupa erros por passo', () => {
    const itens = [
      { noId: 'p', mensagem: 'a' },
      { noId: null, arestaId: 'a_1', mensagem: 'b' },
      { noId: null, mensagem: 'c' },
    ];
    const { porNo, gerais } = itensPorNo(grafo(), itens);
    const { nodes, edges } = paraXyflow(grafo(), { erros: porNo, selecionado: 'p' });

    assert.equal(porNo.p.length, 2);
    assert.equal(gerais.length, 1);
    assert.equal(nodes[1].data.erros, 2);
    assert.equal(nodes[1].selected, true);
    assert.deepEqual(edges[0], { id: 'a_1', source: 'p', sourceHandle: 'op_1', target: 'inicio' });
  });

  it('lê os erros 400 e 409', () => {
    const erro = lerErroDoFluxo({
      details: { codigo: 'FLUXO_INCOMPLETO', pendencias: [{ noId: 'p' }] },
    });

    assert.equal(erro.itens.length, 1);

    assert.equal(
      lerErroDoFluxo({ details: { codigo: 'RASCUNHO_DESATUALIZADO' } }).recarregar,
      true,
    );

    assert.equal(lerErroDoFluxo({ message: 'caiu' }).mensagem, 'caiu');
  });

  it('lê a conferência: `avisos` é a contagem, o texto vem das inconsistências', () => {
    const erro = lerErroDoFluxo({
      details: {
        codigo: 'AVISOS_NAO_CONFIRMADOS',
        bloqueios: 0,
        avisos: 1,
        inconsistencias: [{ regra: 'r1', severidade: 'avisa', oQue: 'Duas rotinas iguais.' }],
      },
    });

    assert.deepEqual(erro.avisos, [{ codigo: 'r1', mensagem: 'Duas rotinas iguais.' }]);
    assert.deepEqual(erro.bloqueios, []);
  });

  it('rascunho só em texto não mostra o desenho publicado', () => {
    const publicado = { grafo: grafo() };

    assert.deepEqual(grafoSalvo({ publicado, rascunho: null }), grafo());
    assert.equal(grafoSalvo({ publicado, rascunho: { grafo: null } }), null);
  });

  it('usa os parâmetros do catálogo e limpa a descrição ao virar botões', () => {
    assert.deepEqual(parametrosDaAcao([{ nome: 'a', parametros: ['etapa'] }], 'a'), ['etapa']);
    assert.deepEqual(parametrosDaAcao([], 'a'), []);

    const lista = { tipo: 'lista', opcoes: [{ id: 'op_1', titulo: 'Sim', descricao: 'x' }] };

    assert.equal(trocarTipoDaResposta(lista, 'botoes').opcoes[0].descricao, null);
    assert.deepEqual(trocarTipoDaResposta(lista, 'livre').opcoes, []);
    assert.equal(trocarTipoDaResposta({ opcoes: [] }, 'lista').opcoes.length, 1);
  });
});
