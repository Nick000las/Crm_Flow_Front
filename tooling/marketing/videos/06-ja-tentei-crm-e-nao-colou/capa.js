/**
 * @file Capa do Reel "Já tentei CRM e não colou": a objeção de um lado, a pergunta do outro.
 */
export const laminas = [
  ({ palco, pecas }) => {
    const { criar, frase } = pecas;

    palco.style.background = '#f4f6fa';

    criar(palco, {
      classe: 'abs',
      left: 0,
      top: 0,
      width: 1080,
      height: 1130,
      background: '#0f1b33',
    });

    criar(palco, {
      classe: 'abs',
      left: 0,
      top: 1122,
      width: 1080,
      height: 16,
      background: '#2d5bff',
    });

    frase(palco, 'Já tentei|CRM.|*Não colou.*', {
      left: 84,
      top: 400,
      width: 940,
      fontSize: 190,
      color: '#fff',
      '--destaque': '#7d9bff',
    });

    frase(palco, 'O que travou?', { left: 84, top: 1240, width: 940, fontSize: 134 });
  },
];
