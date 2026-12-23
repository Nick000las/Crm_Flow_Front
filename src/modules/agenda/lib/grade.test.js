import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  bateEmOutraReserva,
  blocosDaColuna,
  bloqueiosDoDia,
  colunasDaVisao,
  dividirColunas,
  expedienteDoDia,
  faixaDaGrade,
  inicioDoSolto,
  instanteDoMinuto,
  intervalosLivres,
  minutosNoDia,
  minutoSobOPonteiro,
  posicaoNaFaixa,
  proximoBloco,
} from './grade.js';

// 2026-03-10 é terça (2); o dia local começa às 03:00 UTC (São Paulo, UTC-3).
const DIA = Object.freeze({
  data: '2026-03-10',
  diaSemana: 2,
  inicio: '2026-03-10T03:00:00.000Z',
  fim: '2026-03-11T03:00:00.000Z',
});
const hora = (h, m = 0) => new Date(Date.parse(DIA.inicio) + (h * 60 + m) * 60_000).toISOString();
const reserva = (id, de, ate, extra = {}) => ({
  id,
  recursoId: 'r1',
  inicio: hora(...de),
  fim: hora(...ate),
  estado: 'confirmada',
  ...extra,
});
const RECURSO = {
  id: 'r1',
  expediente: [
    { diaSemana: 2, inicio: '08:00', fim: '12:00' },
    { diaSemana: 2, inicio: '14:00', fim: '18:00' },
    { diaSemana: 3, inicio: '09:00', fim: '10:00' },
  ],
  bloqueios: [],
};

describe('minutos e instantes do dia', () => {
  it('converte nos dois sentidos pelo início do dia que o back mandou', () => {
    assert.equal(minutosNoDia(hora(9, 30), DIA), 570);
    assert.equal(instanteDoMinuto(DIA, 570), hora(9, 30));
    assert.equal(minutosNoDia('2026-03-10T02:00:00.000Z', DIA), -60);
  });
});

describe('expediente e bloqueios do dia', () => {
  it('pega só os turnos do dia da semana, em minutos e em ordem', () => {
    assert.deepEqual(expedienteDoDia(RECURSO, DIA), [
      { inicio: 480, fim: 720 },
      { inicio: 840, fim: 1080 },
    ]);
  });

  it('recorta o bloqueio ao dia', () => {
    const bloqueios = bloqueiosDoDia(
      {
        bloqueios: [
          {
            id: 'b1',
            tipo: 'ferias',
            motivo: null,
            escopo: 'recurso',
            inicio: '2026-03-09T03:00:00.000Z',
            fim: hora(10),
          },
          {
            id: 'b2',
            tipo: 'pontual',
            inicio: '2026-03-12T03:00:00.000Z',
            fim: '2026-03-13T03:00:00.000Z',
          },
        ],
      },
      DIA,
    );

    assert.equal(bloqueios.length, 1);
    assert.deepEqual([bloqueios[0].inicioMin, bloqueios[0].fimMin], [0, 600]);
  });
});

describe('faixa da grade', () => {
  it('cobre expediente e reservas fora dele, em horas cheias', () => {
    const faixa = faixaDaGrade({
      dias: [DIA],
      recursos: [RECURSO],
      reservas: [reserva('a', [6, 30], [7, 15])],
    });

    assert.deepEqual(faixa, { inicio: 360, fim: 1080 });
  });

  it('sem expediente nem reserva usa 7 h às 19 h', () => {
    assert.deepEqual(faixaDaGrade({ dias: [DIA], recursos: [{ id: 'x' }], reservas: [] }), {
      inicio: 420,
      fim: 1140,
    });
  });
});

describe('posição na faixa', () => {
  it('é a porcentagem da faixa', () => {
    const { topo, altura } = posicaoNaFaixa({ inicio: 540, fim: 600 }, { inicio: 480, fim: 720 });

    assert.equal(topo, 25);
    assert.equal(altura, 25);
  });

  it('reserva curta ganha altura mínima para dar para clicar', () => {
    const { altura } = posicaoNaFaixa({ inicio: 540, fim: 545 }, { inicio: 480, fim: 720 });

    assert.ok(altura > (5 / 240) * 100);
  });
});

describe('colisão de blocos', () => {
  it('blocos separados ficam com a largura toda', () => {
    const mapa = dividirColunas([
      { id: 'a', inicio: 0, fim: 60 },
      { id: 'b', inicio: 60, fim: 120 },
    ]);

    assert.deepEqual(mapa.get('a'), { coluna: 0, colunas: 1 });
    assert.deepEqual(mapa.get('b'), { coluna: 0, colunas: 1 });
  });

  it('sobrepostos dividem a largura; o terceiro reaproveita a coluna livre', () => {
    const mapa = dividirColunas([
      { id: 'a', inicio: 0, fim: 60 },
      { id: 'b', inicio: 30, fim: 90 },
      { id: 'c', inicio: 60, fim: 120 },
    ]);

    assert.deepEqual(mapa.get('a'), { coluna: 0, colunas: 2 });
    assert.deepEqual(mapa.get('b'), { coluna: 1, colunas: 2 });
    assert.deepEqual(mapa.get('c'), { coluna: 0, colunas: 2 });
  });

  it('é estável: a ordem de entrada não muda o resultado', () => {
    const lista = [
      { id: 'b', inicio: 0, fim: 60 },
      { id: 'a', inicio: 0, fim: 60 },
    ];

    assert.deepEqual(dividirColunas(lista).get('a'), dividirColunas([...lista].reverse()).get('a'));
  });

  it('as canceladas só entram com a opção ligada', () => {
    const lista = [reserva('a', [9], [10]), reserva('b', [9], [10], { estado: 'cancelada' })];
    const faixa = { inicio: 480, fim: 720 };

    assert.equal(blocosDaColuna(lista, DIA, faixa).length, 1);

    const todas = blocosDaColuna(lista, DIA, faixa, { comCanceladas: true });

    assert.equal(todas.length, 2);
    assert.ok(todas.every((bloco) => bloco.colunas === 2));
  });

  it('reserva que atravessa a meia-noite é recortada ao dia', () => {
    const blocos = blocosDaColuna(
      [{ id: 'n', recursoId: 'r1', estado: 'confirmada', inicio: hora(23), fim: hora(25) }],
      DIA,
      { inicio: 0, fim: 1440 },
    );

    assert.deepEqual([blocos[0].inicio, blocos[0].fim], [1380, 1440]);
  });
});

describe('horários livres', () => {
  it('é o expediente menos reservas ativas e bloqueios', () => {
    const livres = intervalosLivres(
      {
        ...RECURSO,
        bloqueios: [
          { id: 'b', escopo: 'recurso', tipo: 'pontual', inicio: hora(16), fim: hora(17) },
        ],
      },
      [reserva('a', [9], [10]), reserva('x', [10], [11], { estado: 'cancelada' })],
      DIA,
    );

    assert.deepEqual(livres, [
      { inicio: 480, fim: 540 },
      { inicio: 600, fim: 720 },
      { inicio: 840, fim: 960 },
      { inicio: 1020, fim: 1080 },
    ]);
  });

  it('descarta trechos menores que o mínimo e dia sem expediente é sem livres', () => {
    assert.deepEqual(intervalosLivres(RECURSO, [reserva('a', [8, 5], [12])], DIA, 15).length, 1);
    assert.deepEqual(intervalosLivres({ expediente: [] }, [], DIA), []);
  });
});

describe('arrastar', () => {
  it('o minuto sob o ponteiro vai ao passo de 15 minutos e não sai da faixa', () => {
    const faixa = { inicio: 480, fim: 720 };

    assert.equal(minutoSobOPonteiro({ y: 100, topo: 0, altura: 400 }, faixa), 540);
    assert.equal(minutoSobOPonteiro({ y: -50, topo: 0, altura: 400 }, faixa), 480);
    assert.equal(minutoSobOPonteiro({ y: 900, topo: 0, altura: 400 }, faixa), 720);
  });

  it('o solto mantém o fim dentro da faixa', () => {
    const faixa = { inicio: 480, fim: 720 };

    assert.equal(inicioDoSolto({ minuto: 700, duracao: 60 }, faixa), 660);
    assert.equal(inicioDoSolto({ minuto: 300, duracao: 60 }, faixa), 480);
    assert.equal(inicioDoSolto({ minuto: 540, duracao: 60 }, faixa), 540);
  });

  it('avisa quando o destino bate numa reserva ativa (menos a própria)', () => {
    const lista = [reserva('a', [9], [10]), reserva('c', [11], [12], { estado: 'cancelada' })];

    assert.equal(bateEmOutraReserva({ inicio: hora(9, 30), fim: hora(10, 30) }, lista, 'z'), true);
    assert.equal(bateEmOutraReserva({ inicio: hora(9, 30), fim: hora(10, 30) }, lista, 'a'), false);
    assert.equal(bateEmOutraReserva({ inicio: hora(11), fim: hora(12) }, lista, 'z'), false);
  });
});

describe('navegação por setas entre blocos', () => {
  const blocos = [
    { id: 'a', coluna: 0, inicio: 540 },
    { id: 'b', coluna: 0, inicio: 600 },
    { id: 'c', coluna: 1, inicio: 590 },
    { id: 'd', coluna: 2, inicio: 300 },
  ];

  it('cima e baixo andam na coluna e param nas pontas', () => {
    assert.equal(proximoBloco(blocos, 'a', 'ArrowDown'), 'b');
    assert.equal(proximoBloco(blocos, 'b', 'ArrowUp'), 'a');
    assert.equal(proximoBloco(blocos, 'a', 'ArrowUp'), null);
  });

  it('esquerda e direita vão à coluna vizinha, no bloco mais próximo no tempo', () => {
    assert.equal(proximoBloco(blocos, 'b', 'ArrowRight'), 'c');
    assert.equal(proximoBloco(blocos, 'c', 'ArrowLeft'), 'b');
    assert.equal(proximoBloco(blocos, 'd', 'ArrowRight'), null);
  });

  it('sem bloco atual vai ao primeiro', () => {
    assert.equal(proximoBloco(blocos, 'nenhum', 'ArrowDown'), 'a');
    assert.equal(proximoBloco([], 'x', 'ArrowDown'), null);
  });
});

describe('colunas da visão', () => {
  const dias = [DIA, { ...DIA, data: '2026-03-11', diaSemana: 3 }];
  const recursos = [
    { id: 'r1', nome: 'Ana' },
    { id: 'r2', nome: 'Beto' },
  ];

  it('no dia, cada recurso é uma coluna; o filtro deixa um só', () => {
    assert.deepEqual(
      colunasDaVisao({ visao: 'dia', dias: [DIA], recursos }).map((c) => c.recurso.id),
      ['r1', 'r2'],
    );

    assert.deepEqual(
      colunasDaVisao({ visao: 'dia', dias: [DIA], recursos, recursoId: 'r2' }).map(
        (c) => c.recurso.id,
      ),
      ['r2'],
    );
  });

  it('na semana, cada dia é uma coluna de um só recurso (o escolhido ou o primeiro)', () => {
    const padrao = colunasDaVisao({ visao: 'semana', dias, recursos });
    const escolhido = colunasDaVisao({ visao: 'semana', dias, recursos, recursoId: 'r2' });

    assert.deepEqual(
      padrao.map((c) => [c.recurso.id, c.dia.data]),
      [
        ['r1', '2026-03-10'],
        ['r1', '2026-03-11'],
      ],
    );

    assert.equal(escolhido[0].recurso.id, 'r2');
  });

  it('sem recursos ou sem dias não há coluna', () => {
    assert.deepEqual(colunasDaVisao({ visao: 'dia', dias: [DIA], recursos: [] }), []);
    assert.deepEqual(colunasDaVisao({ visao: 'dia', dias: [], recursos }), []);
  });
});
