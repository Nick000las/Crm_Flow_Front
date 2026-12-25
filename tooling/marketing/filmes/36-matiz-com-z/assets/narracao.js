/* Gerado por kit/narracao.py. */
/* global NARRA, gsap */
window.NARRA = {
  falas: {
    f1: {
      i: 0.3,
      f: 4.88,
      legenda: 'Se você leu "matriz", leia de novo. É Matiz, com z.',
    },
    f2: {
      i: 5.48,
      f: 8.91,
      legenda: 'Matiz é a variação de uma mesma cor.',
    },
    f3: {
      i: 9.51,
      f: 12.94,
      legenda: 'Cada empresa tem o seu jeito de vender.',
    },
    f4: {
      i: 13.54,
      f: 17.74,
      legenda: 'Por isso, as etapas têm os nomes que você usa.',
    },
    f5: {
      i: 18.34,
      f: 21.77,
      legenda: 'Até o pingo do i muda de cor.',
    },
    f6: {
      i: 22.37,
      f: 23.87,
      legenda: 'Conheça o Matiz.',
    },
  },
  total: 26.17,
};

/* Instante dentro de uma fala: NARRA.em('f3') começa; NARRA.em('f3', .5) está no meio; NARRA.em('f3', 1, .2) é 0,2 s depois do fim. */
NARRA.em = (id, parte = 0, soma = 0) => {
  const f = NARRA.falas[id];

  if (!f) {
    throw new Error('fala ' + id + ' não existe');
  }

  return f.i + (f.f - f.i) * parte + soma;
};

/* Legenda em blocos curtos, dentro do elemento dado. O texto troca em corte seco, junto da fala. */
NARRA.legendas = (tl, seletor) => {
  const caixa = document.querySelector(seletor);

  Object.values(NARRA.falas).forEach((f) => {
    const blocos = [];
    const liga =
      /^(a|o|as|os|um|uma|e|ou|de|do|da|dos|das|em|no|na|nos|nas|num|numa|com|sem|por|para|pela|pelo|que|se|seu|sua|cada|já|não|ao|à|é|mais|até|dele|dela)$/i;

    f.legenda.split(/(?<=[.?!,])\s+/).forEach((frase) => {
      const p = frase.split(' ');

      if (frase.length <= 44) {
        return blocos.push({ t: frase, inteira: true });
      }

      // Frase longa: corta perto do meio, sem deixar palavra de ligação no fim da linha.
      let melhor = 1,
        nota = Infinity;

      for (let i = 1; i < p.length; i++) {
        const antes = p.slice(0, i).join(' ').length;
        const n = Math.abs(antes - frase.length / 2) + (liga.test(p[i - 1]) ? 14 : 0);

        if (n < nota) {
          [melhor, nota] = [i, n];
        }
      }

      blocos.push({ t: p.slice(0, melhor).join(' ') }, { t: p.slice(melhor).join(' ') });
    });

    for (let i = blocos.length - 1; i > 0; i--) {
      const junto = blocos[i - 1].t + ' ' + blocos[i].t;
      // Não junta o fim de uma frase com o começo de outra: "aprove. Ela segue".
      const solta = i > 1 && /[.?!]$/.test(blocos[i - 1].t) && !/[.?!]$/.test(blocos[i - 2].t);

      if (!solta && blocos[i - 1].inteira && blocos[i].inteira && junto.length <= 44) {
        blocos.splice(i - 1, 2, { t: junto, inteira: true });
      }
    }

    const letras = blocos.map((b) => b.t).join('').length;
    let t = f.i;

    blocos.forEach(({ t: b }) => {
      const el = document.createElement('span');

      el.textContent = b;
      el.style.textWrap = 'balance';
      caixa.appendChild(el);

      const d = ((f.f - f.i) * b.length) / letras;

      gsap.set(el, { autoAlpha: 0 });
      tl.set(el, { autoAlpha: 1 }, t).set(el, { autoAlpha: 0 }, t + d - 0.01);
      t += d;
    });
  });
};
