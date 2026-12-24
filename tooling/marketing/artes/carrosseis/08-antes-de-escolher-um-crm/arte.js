/**
 * @file Carrossel "Seis perguntas antes de assinar um CRM": formulário contínuo, com os furos e as
 * faixas passando de uma lâmina para a outra. O carimbo responde por nós, inclusive quando é não.
 */
import { bloco, COR, corpo, desenho, titulo } from '../texto.js';

const FURO = 90;

function papel(palco) {
  palco.style.background = COR.tinta;
  bloco(palco, 0, 60, 1080, 1230, COR.branco);

  // As faixas claras são o miolo do formulário; os furos continuam no passo de 90 px nos cortes.
  desenho(
    palco,
    [2, 4, 6, 8]
      .map((n) => `<rect y="${150 + (n - 1) * 116.6}" width="1080" height="116.6" fill="#fdf3e0"/>`)
      .join('') +
      [105, 1245]
        .map((y) =>
          Array.from(
            { length: 12 },
            (_, n) => `<circle cx="${45 + n * FURO}" cy="${y}" r="17" fill="${COR.tinta}"/>`,
          ).join(''),
        )
        .join('') +
      [150, 1200]
        .map(
          (y) =>
            `<path d="M0 ${y} H1080" stroke="#b9c4d6" stroke-width="3" stroke-dasharray="14 11"/>`,
        )
        .join('') +
      `<path d="M1079 60 V1290" stroke="#b9c4d6" stroke-width="3" stroke-dasharray="14 11"/>`,
  );
}

function pergunta(n, texto, carimbo, resposta, { foto, fontSize = 104 } = {}) {
  return ({ palco, pecas }) => {
    papel(palco);
    corpo(palco, `Pergunta ${n} de 6`, { top: 186, fontSize: 42, fontWeight: 600 });
    titulo(palco, texto, { top: 262, fontSize });

    pecas.criar(palco, {
      classe: 'abs',
      html: carimbo,
      left: 84,
      top: foto ? 520 : 700,
      padding: '10px 34px 16px',
      borderRadius: 16,
      background: COR.ambar,
      color: COR.tinta,
      font: "600 76px/1.15 'Plus Jakarta Sans'",
      letterSpacing: '-0.03em',
      transform: 'rotate(-4deg)',
      transformOrigin: '0 50%',
    });

    corpo(palco, resposta, {
      top: foto ? 652 : 868,
      width: 900,
      fontSize: foto ? 46 : 54,
      color: COR.tinta,
    });

    if (foto) {
      pecas.foto(palco, foto.nome, { largura: 912, altura: 366, left: 84, top: 812, ...foto });
    }
  };
}

export const laminas = [
  ({ palco }) => {
    papel(palco);
    titulo(palco, 'Seis perguntas antes de assinar um CRM.', { top: 206, fontSize: 132 });
    bloco(palco, 84, 850, 912, 6, COR.tinta);

    corpo(palco, 'Faça a todos. Respondemos primeiro, inclusive onde a resposta é não.', {
      top: 900,
      width: 860,
      fontSize: 56,
      fontWeight: 600,
      lineHeight: 1.28,
      color: COR.tinta,
    });
  },
  pergunta(
    1,
    'As etapas podem ter os nossos nomes?',
    'Sim',
    'Nome, ordem e cor. O padrão são até 5 funis por empresa.',
  ),
  pergunta(
    2,
    'Quem decide o que é obrigatório?',
    'Você',
    'Campo por campo, e só na etapa em que ele faz falta.',
  ),
  pergunta(
    3,
    'A equipe precisa ver tudo?',
    'Não',
    'Em cada campo, você define se o operador edita, só vê ou nem enxerga.',
    {
      foto: { nome: 'e8-permissoes', altura: 356, recorte: { x: 50, y: 1596, w: 1110 } },
      fontSize: 104,
    },
  ),
  pergunta(
    4,
    'E se eu quiser sair, levo os dados?',
    'Sim',
    'O proprietário exporta os leads em planilha, até 10 mil por arquivo.',
    { foto: { nome: 'e8-exportar', recorte: { x: 20, y: 440, w: 1424 } }, fontSize: 100 },
  ),
  pergunta(
    5,
    'Conversa com o meu ERP?',
    'Hoje, não',
    'Não há integração com ERP. Dá para trazer os leads por planilha.',
  ),
  pergunta(
    6,
    'Quem já usa?',
    'Estamos no começo',
    'Não vamos inventar caso de sucesso. Mostramos o sistema com o processo da sua empresa.',
    { fontSize: 132 },
  ),
  ({ palco, pecas }) => {
    papel(palco);
    titulo(palco, 'Falta uma pergunta na lista?', { top: 206, fontSize: 132 });

    corpo(palco, 'Mande por mensagem. Se a resposta for não, dizemos também.', {
      top: 690,
      width: 860,
      fontSize: 56,
      fontWeight: 600,
      lineHeight: 1.28,
      color: COR.tinta,
    });

    pecas.criar(palco, {
      classe: 'abs',
      left: 84,
      top: 1060,
      html: pecas.logotipo({ altura: 92, ponto: COR.ambar }),
    });
  },
];
