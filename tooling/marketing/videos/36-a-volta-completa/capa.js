/** @file Capa do Reel "A volta completa": o anel com as seis paradas e a volta quase fechada. */
import { PARADAS } from './paradas.js';

const CENTRO = { x: 540, y: 960 };
const RAIO = 400;

export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#e9edf5';

    pecas.criar(palco, {
      classe: 'camada',
      html: `<svg width="1080" height="1920" fill="none" stroke-width="22" stroke-linecap="round">
        <circle cx="${CENTRO.x}" cy="${CENTRO.y}" r="${RAIO}" stroke="#cdd6e6"/>
        <circle cx="${CENTRO.x}" cy="${CENTRO.y}" r="${RAIO}" stroke="#2d5bff" pathLength="360"
          stroke-dasharray="300 360" transform="rotate(-90 ${CENTRO.x} ${CENTRO.y})"/>
      </svg>`,
    });

    pecas.frase(palco, 'Uma venda.|Uma *volta.*', {
      ...{ left: 190, top: 846, width: 700, fontSize: 118, lineHeight: 0.98 },
      ...{ textAlign: 'center', '--destaque': '#2d5bff' },
    });

    PARADAS.forEach(({ nome }, i) => {
      const giro = ((-90 + i * 60) * Math.PI) / 180;
      const caixa = pecas.criar(palco, {
        ...{ classe: 'abs txt', html: nome, whiteSpace: 'nowrap', padding: '20px 32px' },
        ...{ left: CENTRO.x + Math.cos(giro) * RAIO * 0.86, top: CENTRO.y + Math.sin(giro) * RAIO },
        ...{ transform: 'translate(-50%, -50%)', borderRadius: 60 },
        ...{ background: i === 5 ? '#2d5bff' : '#0f1b33', color: '#fff' },
        font: "600 46px 'Plus Jakarta Sans'",
      });

      caixa.style.letterSpacing = '-0.02em';
    });
  },
];
