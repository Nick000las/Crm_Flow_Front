/* Gerado por kit/narracao.py. */
/* global NARRA, gsap */
window.NARRA = {
  falas: {
    f1: {
      i: 0.3,
      f: 4.5,
      legenda: 'Dia 10, seu sócio pergunta quanto vai entrar este mês.',
    },
    f2: {
      i: 5.0,
      f: 8.43,
      legenda: 'Você abre a planilha e arrisca um número.',
    },
    f3: {
      i: 9.03,
      f: 12.07,
      legenda: 'No Matiz, abra a previsão de vendas.',
    },
    f4: {
      i: 12.67,
      f: 18.02,
      legenda: 'Ela mostra o que já foi vendido e o valor provável do resto.',
    },
    f5: {
      i: 18.52,
      f: 23.1,
      legenda: 'O provável leva em conta a chance de cada negócio fechar.',
    },
    f6: {
      i: 23.7,
      f: 28.67,
      legenda: 'Antes de o mês começar, procure negócio sem data e sem valor.',
    },
    f7: {
      i: 29.27,
      f: 33.85,
      legenda: 'Durante o mês, veja os atrasados. Dá para corrigir vários juntos.',
    },
    f8: {
      i: 34.45,
      f: 38.65,
      legenda: 'Quando o mês fecha, compare o previsto com o vendido.',
    },
    f9: {
      i: 39.25,
      f: 44.22,
      legenda: 'O previsto é a foto da primeira segunda-feira. Ele não muda depois.',
    },
    f10: {
      i: 44.92,
      f: 50.27,
      legenda: 'Com o sócio, a conversa começa por um número que dá para conferir.',
    },
    f11: {
      i: 50.87,
      f: 55.07,
      legenda: 'Se quiser ver essa tela, mande uma mensagem para a gente.',
    },
  },
  total: 57.37,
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
