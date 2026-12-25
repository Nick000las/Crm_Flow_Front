/* eslint-disable no-unused-vars -- peças usadas por index.html e capa.html */
const FALAS = [
  ['“Vou ver com<br>meu sócio.”', 'Marque retorno<br>para quinta'],
  ['“Me manda<br>por e-mail.”', 'Mande hoje.<br>Ligue amanhã'],
  ['“Qualquer coisa<br>eu te chamo.”', 'Ligue você.<br>Na terça'],
  ['“Depois do feriado<br>a gente vê.”', 'Pergunte<br>qual feriado'],
];
const tira = (i, extra = '') =>
  `<div class="tira" id="t${i}" data-layout-allow-occlusion style="${extra}"><span>${FALAS[i][1]}<i class="mz-ponto"></i></span></div>`;
const maquina = (visor) =>
  `<div class="maquina"><div class="nome">Tradutor do comercial</div><div class="led"></div><div class="visor">${visor}</div><div class="chave"><div><span>de</span>cliente</div><div><span>para</span>agenda</div></div><div class="som"></div><div class="botao"><i></i></div><div class="fenda"></div></div>`;
