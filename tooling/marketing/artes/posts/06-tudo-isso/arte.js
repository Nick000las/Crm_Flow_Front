/** @file Post 06: a parede de campos vazios que ninguém preenche. */
const CAMPOS = [
  ...['Razão social', 'Nome fantasia', 'Inscrição estadual', 'CNAE', 'Fax', 'Ramal'],
  ...['Segundo e-mail', 'Data de fundação', 'Porte', 'Faturamento', 'Capital social', 'Região'],
  ...['Subregião', 'Classe', 'Subclasse', 'Bairro', 'Complemento', 'Caixa postal'],
  ...['Cargo 2', 'Aniversário', 'Matrícula', 'Código interno', 'Código antigo', 'Rota'],
  ...['Observação 1', 'Observação 2', 'Observação 3', 'Outros', 'Outros 2', 'Motivo'],
];

export const laminas = [
  ({ palco, pecas }) => {
    palco.style.background = '#fff';

    const parede = pecas.criar(palco, {
      classe: 'abs',
      left: -70,
      top: -60,
      width: 1240,
      display: 'grid',
      gridTemplateColumns: 'repeat(3, 1fr)',
      gap: '20px 24px',
      transform: 'rotate(-5deg)',
    });

    CAMPOS.slice(0, 27).forEach((campo) => {
      pecas.criar(parede, {
        html: `<div style="font:500 30px 'Inter';color:#3b4a63;margin-bottom:4px">${campo} <span style="color:#2d5bff">*</span></div>
          <div style="height:50px;border:3px solid #b9c3d3;border-radius:14px"></div>`,
      });
    });

    pecas.criar(palco, {
      classe: 'abs',
      left: 0,
      top: 690,
      width: 1080,
      height: 660,
      background: '#2d5bff',
    });

    pecas.frase(palco, 'Tudo isso|para anotar|uma ligação?', {
      left: 90,
      top: 744,
      width: 900,
      fontSize: 128,
      color: '#fff',
    });

    pecas.criar(palco, {
      classe: 'abs txt',
      html: 'No Matiz, você escolhe o que a ficha pede.',
      left: 90,
      top: 1216,
      color: '#fff',
      font: "500 43px/1.3 'Inter'",
      letterSpacing: '-0.02em',
      whiteSpace: 'nowrap',
    });
  },
];
