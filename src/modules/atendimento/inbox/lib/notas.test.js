/**
 * @file Testa a lógica pura das notas internas e da menção a colega (S2-G03): o "@" em digitação,
 * o filtro dos colegas, a inserção e a leitura de quem foi mencionado no texto final.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { linhaDoTempo } from './inbox.js';
import {
  filtrarColegas,
  inserirMencao,
  mencaoEmDigitacao,
  mencoesDoTexto,
  pedacosDaNota,
  problemaNaNota,
} from './notas.js';

const COLEGAS = [
  { id: 'a', nome: 'Ana', papel: 'OPERADOR' },
  { id: 'as', nome: 'Ana Souza', papel: 'OPERADOR' },
  { id: 'b', nome: 'Beto Álvares', papel: 'OPERADOR' },
  { id: 'd', nome: 'Dona Célia', papel: 'DONO' },
];

describe('mencaoEmDigitacao', () => {
  it('acha o @ aberto antes do cursor', () => {
    assert.deepEqual(mencaoEmDigitacao('Oi @An', 6), { consulta: 'An', inicio: 3 });
    assert.deepEqual(mencaoEmDigitacao('@', 1), { consulta: '', inicio: 0 });
    assert.deepEqual(mencaoEmDigitacao('a\n@b', 4), { consulta: 'b', inicio: 2 });
  });

  it('só vale quando o @ abre a palavra e o cursor está nela', () => {
    assert.equal(mencaoEmDigitacao('mande para ana@loja.com', 23), null);
    assert.equal(mencaoEmDigitacao('Oi @Ana tudo', 12), null);
    assert.equal(mencaoEmDigitacao('sem arroba', 10), null);
  });

  it('usa o texto até o cursor, não o resto', () => {
    assert.deepEqual(mencaoEmDigitacao('Oi @An e mais', 6), { consulta: 'An', inicio: 3 });
  });
});

describe('filtrarColegas', () => {
  it('sem consulta mostra os primeiros', () => {
    assert.equal(filtrarColegas(COLEGAS, '', 2).length, 2);
  });

  it('casa o começo de qualquer parte do nome, sem acento nem caixa', () => {
    assert.deepEqual(
      filtrarColegas(COLEGAS, 'alv').map((c) => c.id),
      ['b'],
    );

    assert.deepEqual(
      filtrarColegas(COLEGAS, 'ANA').map((c) => c.id),
      ['a', 'as'],
    );

    assert.deepEqual(
      filtrarColegas(COLEGAS, 'celia').map((c) => c.id),
      ['d'],
    );
  });

  it('o começo do nome vem antes do meio', () => {
    const lista = [
      { id: 'x', nome: 'Joana', papel: 'OPERADOR' },
      { id: 'y', nome: 'Ana', papel: 'OPERADOR' },
    ];

    assert.deepEqual(
      filtrarColegas(lista, 'ana').map((c) => c.id),
      ['y', 'x'],
    );
  });

  it('nada casa: lista vazia', () => {
    assert.deepEqual(filtrarColegas(COLEGAS, 'zzz'), []);
  });
});

describe('inserirMencao', () => {
  it('troca o @consulta por @Nome e põe o cursor depois', () => {
    const texto = 'Oi @An, veja';
    const mencao = mencaoEmDigitacao(texto, 6);
    const resultado = inserirMencao(texto, mencao, 6, { nome: 'Ana Souza' });

    assert.equal(resultado.texto, 'Oi @Ana Souza , veja');
    assert.equal(resultado.cursor, 'Oi @Ana Souza '.length);
  });
});

describe('mencoesDoTexto', () => {
  it('acha quem foi mencionado, uma vez cada', () => {
    assert.deepEqual(
      mencoesDoTexto('@Beto Álvares confere? @Dona Célia, olhe. @Beto Álvares!', COLEGAS).sort(),
      ['b', 'd'],
    );
  });

  it('"@Ana Souza" não conta também para a "Ana"', () => {
    assert.deepEqual(mencoesDoTexto('Oi @Ana Souza, tudo bem?', COLEGAS), ['as']);
    assert.deepEqual(mencoesDoTexto('Oi @Ana e @Ana Souza', COLEGAS).sort(), ['a', 'as']);
  });

  it('nome apagado ou cortado não conta', () => {
    assert.deepEqual(mencoesDoTexto('Oi @Anabela', COLEGAS), []);
    assert.deepEqual(mencoesDoTexto('Oi Ana sem arroba', COLEGAS), []);
    assert.deepEqual(mencoesDoTexto('a@Ana colada', COLEGAS), []);
  });

  it('nome com caractere especial de regex não quebra', () => {
    assert.deepEqual(mencoesDoTexto('Oi @J. (Zé)', [{ id: 'z', nome: 'J. (Zé)', papel: 'DONO' }]), [
      'z',
    ]);
  });
});

describe('pedacosDaNota', () => {
  it('separa a menção do resto', () => {
    assert.deepEqual(pedacosDaNota('Beto, veja @Ana Souza agora', ['Ana Souza']), [
      { texto: 'Beto, veja ', mencao: false },
      { texto: '@Ana Souza', mencao: true },
      { texto: ' agora', mencao: false },
    ]);
  });

  it('sem mencionados devolve o texto inteiro', () => {
    assert.deepEqual(pedacosDaNota('Só texto', []), [{ texto: 'Só texto', mencao: false }]);
  });
});

describe('problemaNaNota', () => {
  it('recusa vazia e grande', () => {
    assert.match(problemaNaNota('   '), /Escreva/);
    assert.match(problemaNaNota('a'.repeat(2001)), /até 2000/);
    assert.equal(problemaNaNota('Ok'), null);
  });
});

describe('linhaDoTempo com notas', () => {
  it('põe a nota no instante dela, entre as mensagens', () => {
    const itens = linhaDoTempo(
      [
        { id: 'm1', criadaEm: '2026-12-16T10:00:00.000Z' },
        { id: 'm2', criadaEm: '2026-12-16T10:10:00.000Z' },
      ],
      [],
      [{ id: 'n1', criadaEm: '2026-12-16T10:05:00.000Z', texto: 'Oi' }],
    );

    assert.deepEqual(
      itens.map((item) => [item.id, item.tipoDoItem]),
      [
        ['m1', 'mensagem'],
        ['n1', 'nota'],
        ['m2', 'mensagem'],
      ],
    );
  });

  it('sem notas, a linha continua a mesma', () => {
    assert.equal(linhaDoTempo([{ id: 'm', criadaEm: '2026-12-16T10:00:00.000Z' }], []).length, 1);
  });
});
