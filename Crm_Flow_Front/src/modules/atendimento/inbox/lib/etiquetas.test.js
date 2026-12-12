/**
 * @file Testa a lógica pura das etiquetas de conversa (S2-A07): paleta, filtro na URL com E/OU,
 * opções e destaque do combobox, validação do nome e papéis.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { PALETA_DE_ETIQUETAS } from '../constants.js';
import {
  alternarEtiqueta,
  cabeMaisEtiqueta,
  cabeNoCatalogo,
  chaveDasEtiquetas,
  classesDaCor,
  coresDaPaleta,
  etiquetasDaLinha,
  etiquetasDaUrl,
  idsForaDoCatalogo,
  modoDaUrl,
  motivoSemOpcoes,
  moverDestaque,
  mudancaDaEtiqueta,
  normalizar,
  opcoesParaEtiquetar,
  parametrosDasEtiquetas,
  podeEtiquetar,
  podeGerenciarEtiquetas,
  validarNomeDaEtiqueta,
} from './etiquetas.js';
import { caminhoDaLista, linkDaConversa } from './filtros.js';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const C = '33333333-3333-4333-8333-333333333333';

const catalogo = [
  { id: A, nome: 'Reclamação', cor: 'vermelho', ativa: true },
  { id: B, nome: 'Dúvida', cor: 'azul', ativa: true },
  { id: C, nome: 'Antiga', cor: 'cinza', ativa: false },
];

describe('paleta', () => {
  it('toda cor da paleta tem classes; cor desconhecida cai no cinza', () => {
    for (const cor of PALETA_DE_ETIQUETAS) {
      assert.ok(classesDaCor(cor).chip.length > 0, cor);
      assert.ok(classesDaCor(cor).ponto.startsWith('bg-'), cor);
    }

    assert.equal(classesDaCor('turquesa'), classesDaCor('cinza'));
    assert.equal(classesDaCor(null), classesDaCor('cinza'));
  });

  it('o seletor lista todas as cores, com nome em português', () => {
    const cores = coresDaPaleta();

    assert.deepEqual(
      cores.map((c) => c.cor),
      [...PALETA_DE_ETIQUETAS],
    );

    assert.equal(cores.find((c) => c.cor === 'amarelo').nome, 'Amarelo');
  });
});

describe('filtro na URL', () => {
  it('lê só ids válidos, sem repetir', () => {
    assert.deepEqual(etiquetasDaUrl(`${A}, ${B},${A},lixo`), [A, B]);
    assert.deepEqual(etiquetasDaUrl(''), []);
    assert.deepEqual(etiquetasDaUrl(null), []);
  });

  it('o modo é ou, salvo pedido explícito de e', () => {
    assert.equal(modoDaUrl('e'), 'e');
    assert.equal(modoDaUrl('ou'), 'ou');
    assert.equal(modoDaUrl('xor'), 'ou');
    assert.equal(modoDaUrl(null), 'ou');
  });

  it('marcar e desmarcar alterna', () => {
    assert.deepEqual(alternarEtiqueta([], A), [A]);
    assert.deepEqual(alternarEtiqueta([A], B), [A, B]);
    assert.deepEqual(alternarEtiqueta([A, B], A), [B]);
  });

  it('os parâmetros do back: nada sem etiqueta, o modo só com duas ou mais', () => {
    assert.deepEqual(parametrosDasEtiquetas({ ids: [], modo: 'e' }), {});
    assert.deepEqual(parametrosDasEtiquetas(null), {});
    assert.deepEqual(parametrosDasEtiquetas({ ids: [A], modo: 'e' }), { etiquetas: A });

    assert.deepEqual(parametrosDasEtiquetas({ ids: [A, B], modo: 'e' }), {
      etiquetas: `${A},${B}`,
      etiquetasModo: 'e',
    });
  });

  it('a chave da query não depende da ordem e só leva o modo com duas ou mais', () => {
    assert.equal(chaveDasEtiquetas(null), null);
    assert.equal(chaveDasEtiquetas({ ids: [], modo: 'ou' }), null);
    assert.equal(chaveDasEtiquetas({ ids: [A], modo: 'e' }), A);

    assert.equal(
      chaveDasEtiquetas({ ids: [B, A], modo: 'e' }),
      chaveDasEtiquetas({ ids: [A, B], modo: 'e' }),
    );

    assert.notEqual(
      chaveDasEtiquetas({ ids: [A, B], modo: 'e' }),
      chaveDasEtiquetas({ ids: [A, B], modo: 'ou' }),
    );
  });

  it('acha os ids que não são mais etiquetas ativas, só com o catálogo carregado', () => {
    assert.deepEqual(idsForaDoCatalogo([A, C, 'x'], catalogo), [C, 'x']);
    assert.deepEqual(idsForaDoCatalogo([A], undefined), []);
  });

  it('o link da conversa e o voltar do celular levam as etiquetas e o modo', () => {
    assert.equal(
      linkDaConversa('c1', null, { ids: [A], modo: 'ou' }),
      `?etiquetas=${A}&conversa=c1`,
    );

    assert.equal(
      linkDaConversa('c1', 'minhas', { ids: [A, B], modo: 'e' }),
      `?filtro=minhas&etiquetas=${encodeURIComponent(`${A},${B}`)}&etiquetasModo=e&conversa=c1`,
    );

    assert.equal(linkDaConversa('c1', null), '?conversa=c1');
    assert.equal(caminhoDaLista('/atendimento/inbox', null, null), '/atendimento/inbox');

    assert.equal(
      caminhoDaLista('/atendimento/inbox', 'minhas', { ids: [A], modo: 'ou' }),
      `/atendimento/inbox?filtro=minhas&etiquetas=${A}`,
    );
  });
});

describe('combobox', () => {
  it('normaliza sem acento e sem caixa', () => {
    assert.equal(normalizar('  RECLAMAÇÃO '), 'reclamacao');
  });

  it('oferece só as ativas que a conversa ainda não tem, e acha sem acento', () => {
    assert.deepEqual(
      opcoesParaEtiquetar(catalogo, [], '').map((e) => e.id),
      [B, A],
    );

    assert.deepEqual(
      opcoesParaEtiquetar(catalogo, [{ id: A }], '').map((e) => e.id),
      [B],
    );

    assert.deepEqual(
      opcoesParaEtiquetar(catalogo, [], 'reclam').map((e) => e.id),
      [A],
    );

    assert.deepEqual(opcoesParaEtiquetar(catalogo, [], 'antiga'), []);
  });

  it('quem começa com a busca vem antes de quem só contém', () => {
    const lista = [
      { id: 'x', nome: 'Pós-venda', ativa: true },
      { id: 'y', nome: 'Venda', ativa: true },
    ];

    assert.deepEqual(
      opcoesParaEtiquetar(lista, [], 'ven').map((e) => e.id),
      ['y', 'x'],
    );
  });

  it('explica por que não há opção', () => {
    assert.equal(motivoSemOpcoes([], [], 0), 'catalogo_vazio');
    assert.equal(motivoSemOpcoes([{ id: C, ativa: false }], [], 0), 'catalogo_vazio');
    assert.equal(motivoSemOpcoes(catalogo, [{ id: A }, { id: B }], 0), 'todas_postas');
    assert.equal(motivoSemOpcoes(catalogo, [], 0), 'sem_resultado');
    assert.equal(motivoSemOpcoes(catalogo, [], 2), null);
  });

  it('o destaque com setas é circular e vazio fica sem destaque', () => {
    assert.equal(moverDestaque(-1, 3, 'baixo'), 0);
    assert.equal(moverDestaque(2, 3, 'baixo'), 0);
    assert.equal(moverDestaque(-1, 3, 'cima'), 2);
    assert.equal(moverDestaque(0, 3, 'cima'), 2);
    assert.equal(moverDestaque(1, 3, 'cima'), 0);
    assert.equal(moverDestaque(0, 0, 'baixo'), -1);
  });
});

describe('nome e catálogo', () => {
  it('recusa vazio, grande demais e repetido (sem diferenciar maiúscula)', () => {
    assert.match(validarNomeDaEtiqueta('   ', catalogo), /Informe o nome/);
    assert.match(validarNomeDaEtiqueta('x'.repeat(31), catalogo), /até 30/);
    assert.match(validarNomeDaEtiqueta('RECLAMAÇÃO', catalogo), /Já existe/);
    assert.equal(validarNomeDaEtiqueta('Elogio', catalogo), null);
    assert.equal(validarNomeDaEtiqueta('x'.repeat(30), catalogo), null);
  });

  it('renomear a própria etiqueta (só a caixa) não é repetido', () => {
    assert.equal(validarNomeDaEtiqueta('reclamação', catalogo, A), null);
    assert.match(validarNomeDaEtiqueta('Dúvida', catalogo, A), /Já existe/);
  });

  it('só manda o que mudou, e nada quando nada mudou', () => {
    const original = { nome: 'Dúvida', cor: 'azul' };

    assert.deepEqual(mudancaDaEtiqueta({ nome: ' Pergunta ', cor: 'azul' }, original), {
      nome: 'Pergunta',
    });

    assert.deepEqual(mudancaDaEtiqueta({ nome: 'Dúvida', cor: 'verde' }, original), {
      cor: 'verde',
    });

    assert.equal(mudancaDaEtiqueta({ nome: 'Dúvida ', cor: 'azul' }, original), null);
  });

  it('respeita os limites da conversa e do catálogo', () => {
    assert.equal(cabeMaisEtiqueta(new Array(9).fill({})), true);
    assert.equal(cabeMaisEtiqueta(new Array(10).fill({})), false);
    assert.equal(cabeNoCatalogo(49), true);
    assert.equal(cabeNoCatalogo(50), false);
  });

  it('a linha da lista mostra algumas e resume o resto', () => {
    assert.deepEqual(etiquetasDaLinha([1, 2, 3, 4, 5], 3), { visiveis: [1, 2, 3], resto: 2 });
    assert.deepEqual(etiquetasDaLinha([1], 3), { visiveis: [1], resto: 0 });
  });
});

describe('papéis', () => {
  it('DONO e OPERADOR etiquetam; só o DONO gerencia o catálogo', () => {
    assert.equal(podeEtiquetar('DONO'), true);
    assert.equal(podeEtiquetar('OPERADOR'), true);
    assert.equal(podeEtiquetar('MASTER'), false);
    assert.equal(podeEtiquetar(undefined), false);
    assert.equal(podeGerenciarEtiquetas('DONO'), true);
    assert.equal(podeGerenciarEtiquetas('OPERADOR'), false);
    assert.equal(podeGerenciarEtiquetas('MASTER'), false);
  });
});
