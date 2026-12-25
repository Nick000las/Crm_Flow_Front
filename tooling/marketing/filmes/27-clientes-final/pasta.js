/* eslint-disable no-unused-vars -- peças usadas por index.html e capa.html */
const PASSO = 148,
  T0 = 1062;
const icone =
  '<svg width="72" height="84" viewBox="0 0 72 84"><path d="M8 2h40l22 22v52a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6V8a6 6 0 0 1 6-6z" fill="#f4f6fa" stroke="#3b4a63" stroke-width="4"/><path d="M48 2v22h22" fill="none" stroke="#3b4a63" stroke-width="4"/><path d="M16 40h40v28H16zM16 54h40M30 40v28" fill="none" stroke="#3b4a63" stroke-width="4"/></svg>';
const NOMES = [
  ['clientes', 'criada por Bianca'],
  ['clientes_final', 'Rafael, terça'],
  ['clientes_final2', 'Bianca, quarta'],
  ['clientes_final_revisado', 'Camila, quinta'],
  ['clientes_final_AGORA_VAI', 'Rafael, sexta, 18h52'],
  ['clientes_final_usar_este', 'Bianca, segunda'],
  ['clientes_final_usar_este (1)', 'ninguém sabe'],
  ['clientes_nova', 'Camila, terça'],
  ['clientes_nova_final', 'Rafael, terça'],
  ['clientes_sem_duplicado', 'Bianca, quarta'],
  ['clientes_sem_duplicado (2)', 'Bianca, quarta'],
  ['clientes_NAO_APAGAR', 'sem dono'],
  ['clientes_final_final', 'Rafael, quinta'],
  ['clientes_ok', 'Camila, sexta'],
  ['a_certa_é_a_outra', 'agora mesmo'],
];
// As últimas planilhas saem de trás: cada uma mais alta que a anterior.
const TORTO = [0, 8, -10, 6, -14, 12, -4, 24, 44, 36, 62, 58, 84, 80, 72];
const plan = (i) =>
  `<div class="plan" id="p${i}" style="left:${80 + TORTO[i]}px;top:${T0 - i * PASSO}px"><div class="topo">${icone}<div><b>${NOMES[i][0]}</b><small>${NOMES[i][1]}</small></div><i></i></div><div class="grade"></div></div>`;
const pasta = (n) =>
  '<div class="costas"></div>' +
  Array.from({ length: n }, (_, k) => plan(n - 1 - k)).join('') +
  '<div class="frente"><div class="rotulo">Clientes</div></div>';
