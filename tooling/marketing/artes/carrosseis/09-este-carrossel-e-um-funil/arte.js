/**
 * @file Carrossel "Este carrossel é um funil": o quadro real do Matiz, uma coluna por lâmina. Cada
 * foto foi tirada com o negócio já na etapa seguinte, então passar o dedo é andar com o cartão.
 */
import { bloco, COR, corpo, desenho, titulo } from '../texto.js';

// Medidas do quadro na foto, em px da imagem (3,2 por px de tela).
const DPR = 3.2;
const INICIO = 272 * DPR;
const PASSO = 336 * DPR;
const TOPO = 144 * DPR;
const FAIXA = 372;
/** Cor do menu lateral do sistema. */
const BARRA = '#09111f';
const ESCALA = 1080 / PASSO;

function etapa(n, frase) {
  return ({ palco, pecas }) => {
    palco.style.background = COR.branco;

    pecas.foto(palco, `e8-etapa-${n}`, {
      largura: 1080,
      altura: 1350 - FAIXA,
      left: 0,
      top: FAIXA,
      borderRadius: 0,
      boxShadow: 'none',
      recorte: { x: INICIO + PASSO * (n - 1), y: TOPO, w: PASSO },
    }).firstChild.style.borderRadius = 0;

    bloco(palco, 0, 0, 1080, FAIXA, COR.tinta);
    titulo(palco, frase, { top: 62, fontSize: 88, lineHeight: 1.06, color: '#fff' });

    // Contorno do cartão: o único destaque da lâmina, sempre no mesmo lugar.
    const px = (valor) => valor * DPR * ESCALA;

    bloco(palco, px(23) - 8, FAIXA + px(92) - 8, px(288) + 16, px(202) + 16, 'transparent', {
      border: `9px solid ${COR.azul}`,
      borderRadius: 50,
    });
  };
}

export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = COR.tinta;
    // A barra lateral do sistema segue até a borda esquerda da lâmina.
    bloco(palco, 0, 690, 1080, 660, BARRA);

    pecas.foto(palco, 'e8-etapa-1', {
      largura: 1080,
      altura: 1350 - 690,
      left: 0,
      top: 690,
      borderRadius: 0,
      boxShadow: 'none',
      recorte: { x: 256 * DPR - PASSO, y: 186 * DPR, w: PASSO },
    }).firstChild.style.cssText += 'border-radius:0;background:transparent';

    titulo(palco, 'Este carrossel|é um funil.', { fontSize: 140, color: '#fff' });

    corpo(palco, 'Cada lâmina é uma etapa. Passe o dedo e leve o Thiago até o pedido.', {
      top: 440,
      width: 860,
      fontSize: 50,
      color: COR.claro,
    });
  },
  etapa(1, 'Thiago precisa de EPIs para uma obra.'),
  etapa(2, 'Camila pergunta quantas pessoas e quando começa.'),
  etapa(3, 'A proposta sai com data para o próximo contato.'),
  etapa(4, 'Ele quer rever o prazo de pagamento.'),
  etapa(5, 'Condição aceita. Falta o pedido assinado.'),
  ({ palco, pecas }) => {
    palco.style.background = COR.tinta;
    titulo(palco, 'Em qual delas a sua venda mais demora?', { fontSize: 132, color: '#fff' });

    corpo(palco, 'Escreva nos comentários o nome que a sua equipe dá para essa etapa.', {
      top: 700,
      width: 860,
      fontSize: 52,
      color: COR.claro,
    });

    desenho(
      palco,
      `<path d="M0 960 H996" stroke="${COR.azul}" stroke-width="9"/><circle cx="996" cy="960" r="22" fill="${COR.azul}"/>`,
    );

    pecas.criar(palco, {
      classe: 'abs',
      left: 84,
      top: 1070,
      html: pecas.logotipo({ altura: 92, escuro: true }),
    });

    corpo(palco, 'Quadro de negócios com dados fictícios.', {
      top: 1218,
      fontSize: 40,
      color: COR.claro,
    });
  },
];
