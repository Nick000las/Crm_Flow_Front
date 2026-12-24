/**
 * @file Carrossel "Seu funil já existe": cinco vendas embaraçadas viram uma linha só, com estações.
 * A linha atravessa todos os cortes, sempre na mesma altura.
 */
import { COR, corpo, desenho, titulo } from '../texto.js';

const TRILHOS = [760, 850, 940, 1030, 1120];
const FINO = `stroke="${COR.tinta}" stroke-width="7" stroke-linecap="round"`;
const GROSSO = `stroke="${COR.tinta}" stroke-width="26" stroke-linecap="butt" stroke-linejoin="round"`;
const estacao = (x, y, raio = 26, dentro = COR.branco) =>
  `<circle cx="${x}" cy="${y}" r="${raio}" fill="${dentro}" stroke="${COR.tinta}" stroke-width="12"/>`;

export const laminas = [
  ({ palco }) => {
    palco.style.background = COR.tinta;

    titulo(palco, 'Seu funil|já existe. Falta|*escrever.*', {
      fontSize: 132,
      color: '#fff',
      '--destaque': '#8ba6ff',
    });

    corpo(palco, 'Como achar as etapas certas dentro das vendas que você já fez.', {
      top: 540,
      width: 760,
      color: COR.claro,
    });

    const nos = [
      'M-20 1010 C 220 700, 300 1280, 520 1050 S 700 760, 1080 760',
      'M-20 900 C 180 1180, 420 720, 560 960 S 860 1010, 1080 850',
      'M-20 1140 C 260 1240, 260 800, 470 850 S 760 1240, 1080 940',
      'M-20 820 C 240 760, 380 1200, 610 1160 S 820 840, 1080 1030',
      'M-20 1230 C 300 1000, 420 900, 640 880 S 860 1160, 1080 1120',
    ];

    desenho(
      palco,
      nos
        .map(
          (d) =>
            `<path d="${d}" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 20"/>`,
        )
        .join(''),
    );
  },

  ({ palco }) => {
    titulo(palco, 'Separe as cinco últimas vendas ganhas.', { fontSize: 100 });

    corpo(
      palco,
      'As últimas, não as maiores. Elas mostram como a sua empresa vende hoje, sem a exceção que virou lenda.',
      { top: 450 },
    );

    desenho(
      palco,
      TRILHOS.map(
        (y, i) =>
          `<path d="M0 ${y} H1080" ${FINO}/><circle cx="${150 + i * 175}" cy="${y}" r="40" fill="${COR.tinta}"/>
           <text x="${150 + i * 175}" y="${y + 15}" text-anchor="middle" font-family="Plus Jakarta Sans" font-weight="600" font-size="42" fill="#fff">${i + 1}</text>`,
      ).join(''),
    );
  },

  ({ palco }) => {
    titulo(palco, 'Anote o que o cliente fez em cada uma.', { fontSize: 100 });

    corpo(palco, 'O que <b>ele</b> fez. “Enviei e-mail” é tarefa sua e não conta aqui.', {
      top: 450,
    });

    const passos = [
      ['pediu amostra', 110],
      ['testou na produção', 330],
      ['levou ao sócio', 130],
      ['aprovou o preço', 470],
      ['fez o pedido', 640],
    ];

    desenho(
      palco,
      TRILHOS.map((y) => `<path d="M0 ${y} H1080" ${FINO}/>`).join('') +
        passos
          .map(
            ([texto, x], i) =>
              `<circle cx="${x}" cy="${TRILHOS[i]}" r="17" fill="${COR.azul}"/>
               <text x="${x + 34}" y="${TRILHOS[i] - 18}" font-family="Inter" font-weight="600" font-size="42" letter-spacing="-.6" fill="${COR.tinta}">${texto}</text>`,
          )
          .join(''),
    );
  },

  ({ palco }) => {
    titulo(palco, 'O que se repete vira etapa.', { fontSize: 100 });

    desenho(
      palco,
      TRILHOS.map((y) => `<path d="M-10 ${y} H120 C 480 ${y}, 420 430, 760 430" ${FINO}/>`).join(
        '',
      ) +
        `<path d="M750 430 H1080" ${GROSSO}/><circle cx="760" cy="430" r="44" fill="${COR.azul}"/>`,
    );

    corpo(
      palco,
      'Apareceu em quatro das cinco vendas? É etapa.<br><br>Apareceu em uma? É exceção. Vira anotação no negócio.',
      { left: 500, top: 760, width: 496 },
    );
  },

  ({ palco }) => {
    titulo(palco, 'Uma distribuidora chegou nestas cinco:', { fontSize: 88 });

    const nomes = [
      'Pediu amostra',
      'Testou na produção',
      'Aprovou o preço',
      'Cadastro liberado',
      'Primeiro pedido',
    ];

    desenho(
      palco,
      `<path d="M0 430 H90 Q150 430 150 490 V1170 Q150 1230 210 1230 H1080" ${GROSSO}/>` +
        nomes.map((_, i) => estacao(150, 530 + i * 140, 30)).join(''),
    );

    nomes.forEach((nome, i) =>
      titulo(palco, nome, { left: 230, top: 494 + i * 140, width: 780, fontSize: 64 }),
    );
  },

  ({ palco }) => {
    titulo(palco, 'Teste cada etapa com duas perguntas.', { fontSize: 100 });

    corpo(palco, 'Qual é a próxima ação?', {
      top: 480,
      fontSize: 58,
      fontWeight: 600,
      color: COR.azul,
    });

    corpo(palco, 'Como eu sei que ela terminou?', {
      top: 580,
      fontSize: 58,
      fontWeight: 600,
      color: COR.azul,
    });

    corpo(palco, 'Duas etapas com as mesmas respostas são uma só. Junte.', {
      top: 730,
      width: 800,
    });

    desenho(
      palco,
      `<path d="M0 1230 H1080" ${GROSSO}/>
       <path d="M330 1230 C 420 1230, 440 1030, 540 1030 S 660 1230, 750 1230" stroke="${COR.tinta}" stroke-width="7" stroke-dasharray="2 20" stroke-linecap="round"/>
       ${estacao(330, 1230, 30)}${estacao(750, 1230, 30)}
       <circle cx="540" cy="1030" r="24" fill="${COR.nevoa}" stroke="${COR.tinta}" stroke-width="7" stroke-dasharray="1 15" stroke-linecap="round"/>`,
    );
  },

  ({ palco, pecas }) => {
    palco.style.background = COR.tinta;
    titulo(palco, 'Quantas|etapas|sobraram aí?', { fontSize: 144, color: '#fff' });

    corpo(palco, 'Escreva nos comentários, na ordem e com as palavras que a sua equipe usa.', {
      top: 640,
      width: 800,
      color: COR.claro,
      fontSize: 48,
    });

    desenho(
      palco,
      `<path d="M0 1230 H470" stroke="#fff" stroke-width="26"/><circle cx="500" cy="1230" r="46" fill="${COR.azul}"/>`,
    );

    pecas.criar(palco, {
      classe: 'abs',
      left: 700,
      top: 1185,
      html: pecas.logotipo({ altura: 90, escuro: true }),
    });
  },
];
