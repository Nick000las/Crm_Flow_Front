/* eslint-disable no-unused-vars -- peças usadas por index.html e capa.html */
/* Monta as folhas do bloco. As faixas seguem a régua: 9h a 18h, 640 px. */
const H = 640 / 9,
  topo = (h) => (h - 9) * H;
const FAIXAS = [
  [9, 10.5, 'Procurar o telefone do cliente'],
  [10.5, 12, 'Perguntar no grupo quem atendeu'],
  [12, 13.5, 'Achar o último orçamento'],
  [13.5, 15, 'Perguntar no grupo de novo'],
  [15, 17, 'Reunião: por que ninguém ligou para o cliente?'],
];
const faixa = (id, f) =>
  `<div class="faixa adesivo" id="${id}" style="top:${topo(f[0]) + 4}px;height:${(f[1] - f[0]) * H - 8}px">${f[2]}</div>`;
const folha = (id, dia, num, faixas) =>
  `<div class="folha" id="${id}"><div class="titulo dia">${dia}</div><div class="titulo num">${num}</div><div class="regua">${[9, 10, 11, 12, 13, 14, 15, 16, 17].map((h) => `<div class="hora" style="top:${topo(h)}px"><b>${h}h</b></div>`).join('')}<div class="faixa plano"><p>Ligar para clientes</p><small>o dia todo</small></div>${faixas.map((f, i) => faixa(id + i, f)).join('')}</div><div class="feitas">Ligações feitas<span>0</span><div>${'<i></i>'.repeat(10)}</div></div></div>`;
const pilha =
  '<div class="pilha" style="background:#aebaca"></div><div class="pilha" style="bottom:11px;background:#c9d2df"></div><div class="pilha" style="bottom:22px;background:#e3e8f0"></div>';
const lombada =
  '<div class="picote"></div><div class="lombada"><i style="left:210px"></i><i style="right:210px"></i></div>';
