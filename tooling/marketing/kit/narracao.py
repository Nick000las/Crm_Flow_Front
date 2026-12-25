"""Liga o filme à narração.

Uso: python -I kit/narracao.py PASTA_DO_FILME ROTEIRO.json [TEMPOS.json]

Escreve assets/narracao.js com o começo e o fim de cada fala e acerta a duração do filme.
Sem TEMPOS.json, estima pelo texto; com ele ({"f1": 3.42, ...}, duração de cada fala gravada),
usa a voz de verdade em assets/voz.wav. O filme lê NARRA e se ajusta sem edição.
"""
import json
import os
import re
import sys

pasta, roteiro = sys.argv[1:3]
tempos = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else {}
falas, t = {}, 0.3
for f in json.load(open(roteiro))["falas"]:
    dura = tempos.get(f["id"]) or round(len(f["texto"].split()) / 2.6 + 0.35, 2)
    falas[f["id"]] = {"i": round(t, 2), "f": round(t + dura, 2), "legenda": f["legenda"]}
    t += dura + f["pausa_depois"]
total = round(t + 1.4, 2)

js = f"/* Gerado por kit/narracao.py. */\n/* global NARRA, gsap */\nwindow.NARRA = {json.dumps({'falas': falas, 'total': total}, ensure_ascii=False, indent=1)};\n" + r"""
/* Instante dentro de uma fala: NARRA.em('f3') começa; NARRA.em('f3', .5) está no meio; NARRA.em('f3', 1, .2) é 0,2 s depois do fim. */
NARRA.em = (id, parte = 0, soma = 0) => {
  const f = NARRA.falas[id];
  if (!f) throw new Error('fala ' + id + ' não existe');
  return f.i + (f.f - f.i) * parte + soma;
};
/* Legenda em blocos curtos, dentro do elemento dado. O texto troca em corte seco, junto da fala. */
NARRA.legendas = (tl, seletor) => {
  const caixa = document.querySelector(seletor);
  Object.values(NARRA.falas).forEach((f) => {
    const blocos = [];
    const liga = /^(a|o|as|os|um|uma|e|ou|de|do|da|dos|das|em|no|na|nos|nas|num|numa|com|sem|por|para|pela|pelo|que|se|seu|sua|cada|já|não|ao|à|é|mais|até|dele|dela)$/i;
    f.legenda.split(/(?<=[.?!,])\s+/).forEach((frase) => {
      const p = frase.split(' ');
      if (frase.length <= 44) return blocos.push({ t: frase, inteira: true });
      // Frase longa: corta perto do meio, sem deixar palavra de ligação no fim da linha.
      let melhor = 1, nota = Infinity;
      for (let i = 1; i < p.length; i++) {
        const antes = p.slice(0, i).join(' ').length;
        const n = Math.abs(antes - frase.length / 2) + (liga.test(p[i - 1]) ? 14 : 0);
        if (n < nota) [melhor, nota] = [i, n];
      }
      blocos.push({ t: p.slice(0, melhor).join(' ') }, { t: p.slice(melhor).join(' ') });
    });
    for (let i = blocos.length - 1; i > 0; i--) {
      const junto = blocos[i - 1].t + ' ' + blocos[i].t;
      // Não junta o fim de uma frase com o começo de outra: "aprove. Ela segue".
      const solta = i > 1 && /[.?!]$/.test(blocos[i - 1].t) && !/[.?!]$/.test(blocos[i - 2].t);
      if (!solta && blocos[i - 1].inteira && blocos[i].inteira && junto.length <= 44) blocos.splice(i - 1, 2, { t: junto, inteira: true });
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
"""
open(os.path.join(pasta, "assets/narracao.js"), "w").write(js)

pagina = os.path.join(pasta, "index.html")
if os.path.exists(pagina):
    s = open(pagina).read()
    s = re.sub(r'(<div\s+id="root"[^>]*data-duration=")[\d.]+', rf"\g<1>{total}", s)
    s = re.sub(r'(<div\s+class="cena clip"[^>]*data-duration=")[\d.]+', rf"\g<1>{total}", s)
    s = re.sub(r'\s*<audio\s+id="voz"[^>]*></audio>', "", s)
    if tempos:
        voz = f'<audio id="voz" class="clip" src="assets/voz.wav" data-start="0" data-duration="{total}" data-track-index="20" data-volume="1"></audio>'
        s = s.replace("</div>\n<script>", f"\n{voz}\n</div>\n<script>", 1) if "</div>\n<script>" in s else re.sub(r"(<audio\s+id=)", voz + r"\n\1", s, count=1)
        if voz not in s:
            sys.exit("não achei onde pôr a voz no index.html")

    def efeito(m):
        # Efeito preso a uma fala: data-fala, data-parte (0 a 1) e data-soma (segundos).
        a = dict(re.findall(r'data-(fala|parte|soma)="([^"]*)"', m[0]))
        f = falas[a["fala"]]
        inicio = max(0, f["i"] + (f["f"] - f["i"]) * float(a.get("parte", 0)) + float(a.get("soma", 0)))
        return re.sub(r'data-start="[^"]*"', f'data-start="{inicio:.2f}"', m[0])

    s = re.sub(r'<audio\s[^>]*data-fala="[^>]*>', efeito, s)
    open(pagina, "w").write(s)
print(f"{os.path.basename(os.path.normpath(pasta))}: {total} s, voz {'gravada' if tempos else 'estimada'}")
