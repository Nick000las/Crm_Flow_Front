/* Gerado por kit/narracao.py. */
/* global NARRA, gsap */
window.NARRA = {
  falas: {
    f1: {
      i: 0.3,
      f: 6.42,
      legenda: 'O Rafael está de férias. E a conversa com o cliente ficou no celular dele.',
    },
    f2: {
      i: 7.02,
      f: 11.99,
      legenda: 'O cliente escreve de novo, e ninguém sabe o que foi combinado.',
    },
    f3: {
      i: 12.59,
      f: 17.56,
      legenda: 'No Matiz, as mensagens dos números da empresa ficam numa lista só.',
    },
    f4: {
      i: 18.16,
      f: 20.82,
      legenda: 'Cada conversa pode ter um responsável.',
    },
    f5: {
      i: 21.42,
      f: 26.39,
      legenda: 'Para pergunta de todo dia, digite uma barra e escolha a resposta.',
    },
    f6: {
      i: 26.99,
      f: 32.34,
      legenda: 'Se precisar de um colega, deixe uma nota interna. O cliente não vê.',
    },
    f7: {
      i: 32.94,
      f: 37.91,
      legenda: 'Na hora de passar a conversa, deixe um recado para quem assume.',
    },
    f8: {
      i: 38.51,
      f: 41.55,
      legenda: 'Quem chega lê tudo antes de responder.',
    },
    f9: {
      i: 42.25,
      f: 47.22,
      legenda: 'Essa parte ainda está em fase de teste. A gente prefere avisar.',
    },
    f10: {
      i: 47.82,
      f: 52.79,
      legenda: 'Se a sua equipe vive essa cena, mande uma mensagem para a gente.',
    },
  },
  total: 55.09,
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
