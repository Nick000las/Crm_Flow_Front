/* Gerado por kit/narracao.py. */
/* global NARRA, gsap */
window.NARRA = {
  falas: {
    f1: {
      i: 0.3,
      f: 6.8,
      legenda: 'Segunda, 8h10. Você senta com o café e ainda não sabe para quem ligar.',
    },
    f2: {
      i: 7.4,
      f: 12.37,
      legenda: 'Tem recado de sexta, tem papel na mesa, tem proposta sem resposta.',
    },
    f3: {
      i: 12.97,
      f: 17.94,
      legenda: 'Abra o Matiz. A primeira tela junta o que pede atenção hoje.',
    },
    f4: {
      i: 18.54,
      f: 22.35,
      legenda: 'Comece pelos negócios que já passaram da data prevista.',
    },
    f5: {
      i: 22.95,
      f: 26.38,
      legenda: 'O contrato da Daniela venceu há 9 dias.',
    },
    f6: {
      i: 26.98,
      f: 31.95,
      legenda: 'Depois, veja quem está esfriando. O César está há dias sem contato.',
    },
    f7: {
      i: 32.55,
      f: 36.75,
      legenda: 'E tem a agenda. Às 14h, reunião com a Fernanda.',
    },
    f8: {
      i: 37.35,
      f: 41.55,
      legenda: 'Clique no nome da Daniela, e a ficha dela abre.',
    },
    f9: {
      i: 42.15,
      f: 46.73,
      legenda: 'Você lê a última anotação e liga sabendo o que perguntar.',
    },
    f10: {
      i: 47.33,
      f: 49.6,
      legenda: 'O café ainda está quente.',
    },
    f11: {
      i: 50.3,
      f: 53.34,
      legenda: 'Conheça o Matiz antes da próxima segunda.',
    },
  },
  total: 55.64,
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
