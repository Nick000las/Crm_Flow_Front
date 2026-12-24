/**
 * @file Os desenhos em volta do ponto, um por tipo de negócio. Só traço: a única cor em cena é a do
 * ponto. Cada função recebe onde ele está e devolve os traços para desenhar e as partes que se movem.
 */
const TINTA = '#0f1b33';

function folha(pai, criar, miolo) {
  const el = criar(pai, { classe: 'camada' });

  el.innerHTML = `<svg width="1080" height="1920" fill="none" stroke="${TINTA}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" style="overflow:visible">${miolo}</svg>`;

  return { el, tracos: [...el.querySelectorAll('.t')], pega: (nome) => el.querySelector(nome) };
}

const t = (d, extra = '') =>
  `<path class="t" d="${d}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" ${extra}/>`;

/** Distribuidora: o ponto é a roda do caminhão. */
export function caminhao(pai, criar, { x, y, r }) {
  const chao = y + r + 18;
  const linhas = Array.from(
    { length: 9 },
    (_, i) => `<path d="M ${i * 260 - 300} ${chao + 46} h 130"/>`,
  ).join('');

  return folha(
    pai,
    criar,
    `<g class="corpo">
      ${t(`M ${x - 120} ${y} H ${x - 330} V ${y - 400} H ${x + 90} V ${y} H ${x + 118}`)}
      ${t(`M ${x + 90} ${y - 290} H ${x + 250} L ${x + 350} ${y - 130} V ${y} H ${x + 330}`)}
      ${t(`M ${x + 150} ${y - 230} H ${x + 226} L ${x + 284} ${y - 130} H ${x + 150} Z`)}
      ${t(`M ${x - 255} ${y - 300} h 140 M ${x - 255} ${y - 240} h 80`)}
    </g>
    <circle class="roda" cx="${x + 224}" cy="${y}" r="${r}" fill="${TINTA}" stroke="none"/>
    <g class="estrada" stroke="#a9b4c8">${linhas}</g>`,
  );
}

/** Agência: rascunhos em volta do ponto até a forma ficar certa. */
export function rascunho(pai, criar, { x, y }, sorteio) {
  const sorte = sorteio(9);
  /** Uma volta de lápis: círculo que respira, fora de centro, e passa um pouco do começo. */
  const volta = (raio) => {
    const [fase, giro, dx, dy] = [sorte() * 6, sorte() * 6, sorte() * 50 - 25, sorte() * 50 - 25];
    const pontos = Array.from({ length: 80 }, (_, i) => {
      const a = giro + (i / 80) * Math.PI * 2.25;
      const d = raio * (1 + 0.09 * Math.sin(a * 2 + fase) + 0.03 * Math.sin(a * 3 + fase * 2));

      return `${(x + dx + Math.cos(a) * d).toFixed(1)} ${(y + dy + Math.sin(a) * d * 0.96).toFixed(1)}`;
    });

    return `M ${pontos.join(' L ')}`;
  };

  return folha(
    pai,
    criar,
    `<g class="tortos" stroke="#8a97ad" stroke-width="7">${[215, 250, 285, 320].map((raio) => t(volta(raio))).join('')}</g>
     ${t(`M ${x} ${y - 300} A 300 300 0 1 1 ${x - 0.1} ${y - 300}`, 'class="t certo"')}`,
  );
}

/** Assistência técnica: o ponto é a campainha. */
export function campainha(pai, criar, { x, y }) {
  const ondas = [180, 245, 310]
    .map(
      (r) =>
        `<path class="onda" d="M ${x + 150 + (r - 180) * 0.8} ${y - r * 0.55} Q ${x + 150 + r * 0.62} ${y} ${x + 150 + (r - 180) * 0.8} ${y + r * 0.55}"/><path class="onda" d="M ${x - 150 - (r - 180) * 0.8} ${y - r * 0.55} Q ${x - 150 - r * 0.62} ${y} ${x - 150 - (r - 180) * 0.8} ${y + r * 0.55}"/>`,
    )
    .join('');

  return folha(
    pai,
    criar,
    `${t(`M ${x - 80} ${y - 270} H ${x + 80} Q ${x + 130} ${y - 270} ${x + 130} ${y - 220} V ${y + 220} Q ${x + 130} ${y + 270} ${x + 80} ${y + 270} H ${x - 80} Q ${x - 130} ${y + 270} ${x - 130} ${y + 220} V ${y - 220} Q ${x - 130} ${y - 270} ${x - 80} ${y - 270} Z`)}
     ${t(`M ${x} ${y - 98} A 98 98 0 1 1 ${x - 0.1} ${y - 98}`)}
     ${t(`M ${x - 40} ${y + 190} h 80`)}${t(`M ${x - 40} ${y - 200} h 80`)}
     <g class="ondas">${ondas}</g>`,
  );
}

/** Software: o ponto é o botão da chave; quem anda é o trilho. */
export function chave(pai, criar, { x, y }) {
  return folha(
    pai,
    criar,
    `<g class="trilho">${t(`M ${x} ${y - 125} H ${x + 250} A 125 125 0 0 1 ${x + 250} ${y + 125} H ${x} A 125 125 0 0 1 ${x} ${y - 125} Z`)}</g>`,
  );
}
