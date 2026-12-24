/**
 * @file Carrossel "O funil tem R$ 120 mil. O mês, não.": o bloco de Tinta é o dinheiro em aberto e
 * desce um degrau a cada conta. A altura é proporcional ao valor e continua de uma lâmina na outra.
 */
import { bloco, COR, corpo, desenho, titulo } from '../texto.js';

/** Altura do topo do bloco para um valor em milhares: 120 mil ocupam 800 px. */
const topo = (mil) => 1350 - (mil * 800) / 120;
const DEGRAU = 300;

function degrau(palco, antes, depois) {
  bloco(palco, 0, topo(antes), DEGRAU, 1350 - topo(antes), COR.tinta);
  bloco(palco, DEGRAU - 1, topo(depois), 1081 - DEGRAU, 1350 - topo(depois), COR.tinta);
  bloco(palco, DEGRAU, topo(antes), 1080 - DEGRAU, topo(depois) - topo(antes), COR.ambar);

  titulo(palco, `− R$ ${antes - depois} mil`, {
    left: DEGRAU + 40,
    top: (topo(antes) + topo(depois)) / 2 - 50,
    width: 700,
    fontSize: 88,
  });
}

function saldo(palco, mil, estilo = {}) {
  titulo(palco, `R$ ${mil} mil`, {
    top: 1190,
    fontSize: 104,
    lineHeight: 1,
    color: '#fff',
    ...estilo,
  });
}

export const laminas = [
  ({ palco }) => {
    titulo(palco, 'O funil tem R$ 120 mil.|O mês, não.', { fontSize: 124, lineHeight: 1.06 });
    bloco(palco, 0, topo(120), 1080, 800, COR.tinta);
    titulo(palco, '120 mil', { top: 640, fontSize: 236, color: COR.ambar });

    corpo(palco, 'Quatro contas simples até uma previsão honesta.', {
      top: 1010,
      width: 860,
      fontSize: 50,
      color: '#fff',
    });

    corpo(palco, 'Exemplo fictício de uma agência.', { top: 1206, fontSize: 40, color: COR.claro });
  },
  ({ palco }) => {
    titulo(palco, 'Tire o que não tem data.', { fontSize: 120 });
    degrau(palco, 120, 90);

    corpo(palco, 'Duas das seis propostas estão sem previsão. Elas ficam no funil e saem do mês.', {
      top: 850,
      width: 880,
      fontSize: 50,
      color: '#fff',
    });

    saldo(palco, 90);
  },
  ({ palco }) => {
    titulo(palco, 'Tire o que já passou da data.', { fontSize: 120 });

    corpo(palco, 'Era para novembro e continua aberto? Ligue antes de contar outra vez.', {
      top: 400,
      width: 860,
      fontSize: 50,
    });

    degrau(palco, 90, 70);
    saldo(palco, 70);
  },
  ({ palco }) => {
    titulo(palco, 'Dê peso ao que ficou.', { fontSize: 120 });

    corpo(
      palco,
      'R$ 40 mil com proposta enviada, chance de 50%: <b>20 mil</b>.<br><br>R$ 30 mil em negociação, chance de 80%: <b>24 mil</b>.',
      { top: 400, width: 880, fontSize: 50 },
    );

    degrau(palco, 70, 44);
    saldo(palco, 44);
  },
  ({ palco }) => {
    titulo(palco, 'Leve dois números para a reunião.', { fontSize: 120 });

    corpo(palco, 'O mês se planeja pelo provável. O outro mostra o que ainda dá para buscar.', {
      top: 520,
      width: 880,
      fontSize: 50,
    });

    bloco(palco, 0, topo(44), 1080, 1350 - topo(44), COR.tinta);

    desenho(
      palco,
      `<path d="M0 ${topo(70)} H1080" stroke="${COR.tinta}" stroke-width="6" stroke-dasharray="4 18" stroke-linecap="round"/>`,
    );

    corpo(palco, 'Se tudo fechar: <b>R$ 70 mil</b>', {
      top: topo(70) + 48,
      fontSize: 56,
      color: COR.tinta,
    });

    corpo(palco, 'Provável', { top: 1110, fontSize: 44, color: COR.claro });
    saldo(palco, 44, { top: 1176, color: COR.ambar });
  },
  ({ palco, pecas }) => {
    titulo(palco, 'No Matiz, essa conta fica à vista.', { fontSize: 104 });
    bloco(palco, 0, topo(44), 1080, 1350 - topo(44), COR.tinta);

    corpo(palco, 'O valor provável e o “se tudo fechar”, junto do que já foi vendido.', {
      top: 336,
      width: 880,
      fontSize: 46,
    });

    pecas.foto(palco, 'e8-previsao', {
      largura: 912,
      altura: 622,
      left: 84,
      top: 510,
      recorte: { x: 34, y: 894, w: 1337 },
    });

    corpo(palco, 'Tela do Matiz com dados fictícios.', {
      top: 1190,
      fontSize: 40,
      color: '#fff',
    });
  },
  ({ palco, pecas }) => {
    titulo(palco, 'No último dia, compare.', { fontSize: 132 });

    corpo(
      palco,
      'Errou por muito? Procure a etapa em que a chance estava alta demais e corrija ali.',
      {
        top: 430,
        width: 880,
        fontSize: 50,
      },
    );

    corpo(palco, 'Salve para o primeiro dia do mês.', {
      top: 740,
      width: 800,
      fontSize: 64,
      fontWeight: 600,
      lineHeight: 1.2,
      color: COR.tinta,
    });

    bloco(palco, 0, topo(44), 1080, 1350 - topo(44), COR.tinta);

    pecas.criar(palco, {
      classe: 'abs',
      left: 84,
      top: 1160,
      html: pecas.logotipo({ altura: 92, escuro: true, ponto: COR.ambar }),
    });
  },
];
