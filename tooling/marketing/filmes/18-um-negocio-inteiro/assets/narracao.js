/* Gerado por kit/narracao.py. */
/* global NARRA, gsap */
window.NARRA = {
  falas: {
    f1: {
      i: 0.3,
      f: 4.5,
      legenda: 'Na terça, a Helena pediu preço de cadeiras para a recepção.',
    },
    f2: {
      i: 4.9,
      f: 8.71,
      legenda: 'Na sexta, ninguém achava quem tinha falado com ela.',
    },
    f3: {
      i: 9.31,
      f: 14.66,
      legenda: 'Esse é o Matiz. Aqui, o pedido dela vira um cartão no funil.',
    },
    f4: {
      i: 15.26,
      f: 19.07,
      legenda: 'Você vê a etapa, o valor e quem cuida.',
    },
    f5: {
      i: 19.57,
      f: 24.15,
      legenda: 'O orçamento sai dali mesmo, com os itens do seu catálogo.',
    },
    f6: {
      i: 24.75,
      f: 29.72,
      legenda: 'Aí passam uns dias sem contato. O cartão avisa que está esfriando.',
    },
    f7: {
      i: 30.32,
      f: 33.36,
      legenda: 'Quantos dias, você define em cada etapa.',
    },
    f8: {
      i: 33.86,
      f: 38.06,
      legenda: 'A Camila liga, tira a dúvida e a Helena fecha.',
    },
    f9: {
      i: 38.56,
      f: 41.22,
      legenda: 'O cartão vai para a faixa Ganhou.',
    },
    f10: {
      i: 41.92,
      f: 46.5,
      legenda: 'Com a automação ligada, o pós-venda já abre no outro funil.',
    },
    f11: {
      i: 47.2,
      f: 52.17,
      legenda: 'Quem for entregar abre a ficha e lê o que veio antes.',
    },
    f12: {
      i: 52.77,
      f: 54.27,
      legenda: 'Conheça o Matiz.',
    },
  },
  total: 56.57,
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
