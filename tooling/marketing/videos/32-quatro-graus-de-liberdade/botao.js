/** @file O botão giratório: coroa com dentes, visor claro e a trilha do bot desenhada no visor. */
export const RAIO = 470;
export const VISOR = 350;

const TINTA = '#0f1b33';
const AZUL = '#2d5bff';

/** Desenho com a origem no centro do botão. */
export function desenharBotao(pai, criar, { x, y }) {
  const el = criar(pai, { classe: 'abs', left: x, top: y, width: 0, height: 0 });
  const dentes = Array.from(
    { length: 60 },
    (_, i) =>
      `<rect x="-7" y="${-RAIO + 10}" width="14" height="70" rx="7" fill="#0f1b33" transform="rotate(${i * 6})"/>`,
  ).join('');
  const pessoas = [-104, 0, 104]
    .map(
      (px) =>
        `<g fill="${TINTA}"><circle cx="${px}" cy="-152" r="25"/><path d="M ${px - 42} -72 C ${px - 42} -134 ${px + 42} -134 ${px + 42} -72 Z"/></g>`,
    )
    .join('');

  el.innerHTML = `<svg width="10" height="10" style="overflow:visible;position:absolute;left:0;top:0">
    <circle r="${RAIO + 46}" fill="none" stroke="#24324f" stroke-width="10"/>
    <g class="coroa"><circle r="${RAIO}" fill="#e3e8f2"/>${dentes}<rect x="-15" y="${-RAIO + 8}" width="30" height="82" rx="15" fill="#2d5bff"/></g>
    <circle r="${VISOR + 14}" fill="#c3ccdc"/>
    <circle class="visor-claro" r="${VISOR}" fill="#ffffff"/>
    <g transform="scale(1.32)"><g class="trilha" stroke-linecap="round" fill="none">
      <path class="linha" d="M -190 0 H 190" stroke="#d5dbe6" stroke-width="16"/>
      <path class="subida" d="M -190 60 H -60 C 0 60 0 40 0 -30" stroke="#d5dbe6" stroke-width="16"/>
      <circle class="alvo" cx="190" cy="0" r="40" fill="#fff" stroke="${TINTA}" stroke-width="12"/>
      <g class="equipe" stroke="none">${pessoas}</g>
      <rect class="porta" x="-9" y="-80" width="18" height="160" rx="9" fill="${TINTA}" stroke="none"/>
      <g class="aprovar" stroke="none">
        <rect x="-120" y="112" width="240" height="84" rx="26" fill="${AZUL}"/>
        <text x="0" y="169" text-anchor="middle" font-family="Inter" font-weight="600" font-size="46" fill="#fff">Aprovar</text>
      </g>
      <circle class="vazio" r="66" stroke="#b6c0d2" stroke-width="12" stroke-dasharray="26 26"/>
      <circle class="bot" r="34" fill="${AZUL}" stroke="none"/>
    </g></g>
  </svg>`;

  return { el, pega: (nome) => el.querySelector(`.${nome}`) };
}
