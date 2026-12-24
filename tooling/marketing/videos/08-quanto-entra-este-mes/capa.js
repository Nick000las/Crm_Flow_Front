/** @file Capa do Reel "Quanto entra este mês": só tipografia, com o cifrão engolindo a pergunta. */
export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#2d5bff';

    pecas.criar(palco, {
      ...{ classe: 'abs titulo', html: 'R$', left: -40, top: 250, color: '#1f49e6' },
      ...{ fontSize: 1150, lineHeight: 1, fontWeight: 700, letterSpacing: '-0.08em' },
    });

    pecas.frase(palco, 'Quanto|entra|este mês?', {
      ...{ left: 70, top: 600, width: 960, fontSize: 224, color: '#fff', fontWeight: 700 },
      ...{ lineHeight: 1.02, letterSpacing: '-0.05em' },
    });
  },
];
