/** @file Capa do Reel "Planilha e funil": os dois lados da linha, cada um com a sua palavra. */
import { planilha } from './planilha.js';

export const laminas = [
  ({ palco, pecas }) => {
    const { criar, frase } = pecas;

    palco.style.background = '#0f1b33';

    const lado = criar(palco, {
      ...{ classe: 'camada', clipPath: 'polygon(0 0, 100% 0, 100% 44%, 0 56%)' },
    });
    const grade = planilha(pecas, lado);

    grade.fundo.style.transform = 'translateY(-60px)';
    criar(lado, { classe: 'abs', left: 0, top: 0, width: 1080, height: 700, background: '#fff' });

    frase(lado, 'Planilha', {
      ...{ left: 80, top: 440, width: 960, fontSize: 226, fontWeight: 700 },
    });

    frase(palco, 'ou funil?', {
      ...{ left: 80, top: 1130, width: 960, fontSize: 226, fontWeight: 700, color: '#fff' },
    });

    criar(palco, {
      ...{ classe: 'abs', left: -60, top: 952, width: 1200, height: 16, background: '#7a5af8' },
      transform: 'rotate(-12.04deg)',
    });
  },
];
