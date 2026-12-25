/* global AP, gsap */
/* Apoio dos três filmes: letras prontas antes de medir, digitação, troca de valores, cursor e câmera. */
window.AP = {
  q: (s, r = document) => r.querySelector(s),
  qq: (s, r = document) => [...r.querySelectorAll(s)],
  letras: () =>
    Promise.all(
      [
        '600 100px "Plus Jakarta Sans"',
        '500 40px "Inter Matiz"',
        '400 14px "Geist Matiz"',
        '500 14px "Geist Matiz"',
        '600 14px "Geist Matiz"',
      ].map((f) => document.fonts.load(f, 'Aãç0123')),
    ),
  criar(tl) {
    const raiz = AP.q('#root');
    const caixa = (el, t) => {
      if (t !== undefined) {
        tl.time(t, true);
      }

      const b = raiz.getBoundingClientRect(),
        r = el.getBoundingClientRect(),
        z = b.width / 1080;

      return { x: (r.left - b.left) / z, y: (r.top - b.top) / z, w: r.width / z, h: r.height / z };
    };
    /** Cada letra aparece no seu instante; a barra de texto acompanha. Devolve o instante final. */
    const digita = (campo, texto, t, passo, { ja = 0 } = {}) => {
      const v = AP.q('.ui-campo__valor', campo),
        dica = AP.q('.ui-campo__dica', campo);

      v.innerHTML = [...texto]
        .map((c, i) => `<span class="tc" style="display:${i < ja ? 'inline' : 'none'}">${c}</span>`)
        .join('');

      const l = AP.qq('.tc', v).slice(ja);

      if (dica) {
        tl.set(dica, { display: 'none' }, t);
      }

      l.forEach((s, i) => tl.set(s, { display: 'inline' }, t + i * passo));

      return t + l.length * passo;
    };
    /** Liga e desliga foco e barra de texto de um campo. */
    const foco = (campo, t, t2) => {
      const c = campo.getAttribute('class'),
        barra = AP.q('.ui-cursor-texto', campo);

      if (barra) {
        gsap.set(barra, { opacity: 0 });
      }

      tl.set(campo, { attr: { class: c + ' ui-campo--foco' } }, t);

      if (barra) {
        tl.set(barra, { opacity: 1 }, t);
      }

      if (t2) {
        tl.set(campo, { attr: { class: c } }, t2);

        if (barra) {
          tl.set(barra, { opacity: 0 }, t2);
        }
      }
    };
    /** Valores que se sucedem no mesmo lugar, subindo dentro de uma janela. */
    const estados = (el, valores, tempos, lado = 'end') => {
      el.innerHTML = `<span style="display:inline-grid;justify-items:${lado};overflow:hidden;vertical-align:bottom">${valores.map((v) => `<span class="es" style="grid-area:1/1;white-space:nowrap">${v}</span>`).join('')}</span>`;

      const s = AP.qq('.es', el);

      gsap.set(s.slice(1), { yPercent: 105, opacity: 0 });

      tempos.forEach((t, i) => {
        tl.fromTo(
          s[i],
          { yPercent: 0, opacity: 1 },
          { yPercent: -105, opacity: 0, duration: 0.2, ease: 'power2.in', immediateRender: false },
          t,
        );

        tl.fromTo(
          s[i + 1],
          { yPercent: 105, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.34, ease: 'power4.out', immediateRender: false },
          t + 0.12,
        );
      });
    };
    const c = AP.q('#cursor');
    let onde = null;
    const cursor = {
      em(x, y) {
        onde = { x, y };
        gsap.set(c, onde);
      },
      /** Vai até o elemento, medido no instante da chegada. */
      vai(el, t, dur, fx = 0.5, fy = 0.6) {
        const r = el.w === undefined ? caixa(el, t + dur) : el;
        const para = { x: r.x + r.w * fx, y: r.y + r.h * fy };

        tl.fromTo(
          c,
          { ...onde },
          { ...para, duration: dur, ease: 'power3.inOut', immediateRender: false },
          t,
        );

        onde = para;
      },
      sai(x, y, t, dur) {
        tl.fromTo(
          c,
          { ...onde },
          { x, y, duration: dur, ease: 'power3.in', immediateRender: false },
          t,
        );

        onde = { x, y };
      },
      clica(t, botao) {
        tl.fromTo(
          c,
          { scale: 1 },
          {
            scale: 0.84,
            transformOrigin: '0 0',
            duration: 0.08,
            ease: 'power2.out',
            immediateRender: false,
          },
          t - 0.08,
        ).to(c, { scale: 1, duration: 0.16, ease: 'power2.out' }, t);

        if (botao) {
          tl.to(botao, { scale: 0.96, duration: 0.08, ease: 'power2.out' }, t - 0.08).to(
            botao,
            { scale: 1, duration: 0.18, ease: 'power2.out' },
            t,
          );
        }
      },
    };
    const surge = (el, t, dur = 0.16, passo = 0.07) =>
      tl.fromTo(
        el,
        { opacity: 0, filter: 'blur(8px)' },
        { opacity: 1, filter: 'blur(0px)', duration: dur, stagger: passo, immediateRender: true },
        t,
      );
    const some = (el, t, dur = 0.2) =>
      tl.to(el, { opacity: 0, filter: 'blur(8px)', duration: dur, ease: 'power2.in' }, t);

    return { caixa, digita, foco, estados, cursor, surge, some };
  },
};
