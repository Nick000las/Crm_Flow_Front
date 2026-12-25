window.PLANILHA = () => {
  const g = [
    ['Aline Prates', '(11) 90000-0141', 'novo'],
    ['Bruno Sales', '(11) 90000-0142', 'proposta'],
    ['Célia Ramos', '(11) 90000-0143', 'novo'],
    ['Davi Lemos', '(11) 90000-0144', 'negociação'],
    ['Elisa Porto', '(11) 90000-0145', 'novo'],
    ['Fábio Rosa', '(11) 90000-0146', 'proposta'],
    ['Gilda Nery', '(11) 90000-0147', 'novo'],
    ['Hugo Paes', '(11) 90000-0148', 'novo'],
  ];
  const l = (n, c, k = '') =>
    `<div class="l ${k}"><b style="font-weight:500">${n}</b>${c.map((x) => `<span>${x}</span>`).join('')}</div>`;

  return `<div class="nome">clientes.xlsx</div>${l('', ['A', 'B', 'C'], 'letras')}${l(1, ['Nome', 'contato 2', 'Status'], 'cab')}${g.map((c, i) => l(i + 2, c, 'd')).join('')}`;
};
