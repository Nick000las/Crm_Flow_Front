// Uso: node kit/ui-montar.mjs
// Compila ui-fonte/*.js (classe + tw="") em kit/ui.css e kit/ui.js, com os tokens do próprio produto.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const F = new URL('../../../', import.meta.url).pathname.replace(
  /%[0-9A-F]{2}(%[0-9A-F]{2})*/g,
  decodeURIComponent,
);
const K = F + 'tooling/marketing/kit/';
const require = createRequire(F + 'package.json');
const { compile } = await import(pathToFileURL(F + 'node_modules/tailwindcss/dist/lib.mjs').href);
const app = readFileSync(F + 'src/index.css', 'utf8'),
  claro = readFileSync(F + 'src/styles/light-theme.css', 'utf8');
const pega = (s, re) => s.match(re)[1];
const tema = app.match(/@theme inline \{[\s\S]*?\n\}/)[0];
const raiz =
  pega(app, /\n:root \{([\s\S]*?)\n\}/) + pega(claro, /:root:not\(\.dark\) \{([\s\S]*?)\n\}/);
const escuro = pega(app, /\n\.dark \{([\s\S]*?)\n\}/);
const eyebrow = ['eyebrow', 'meta-label', 'surface-panel', 'surface-subtle']
  .map(
    (n) =>
      '@utility ' + n + ' {' + pega(app, new RegExp('\\.' + n + ' \\{([\\s\\S]*?)\\n  \\}')) + '}',
  )
  .join('\n');
const vistas = new Map();
let js = '',
  mods = '';

for (const f of readdirSync(K + 'ui-fonte').sort()) {
  let s = readFileSync(K + 'ui-fonte/' + f, 'utf8').replace(/^\/\* eslint-disable.*\n/, '');

  if (f.endsWith('.css')) {
    mods += s;
    continue;
  }

  s = s.replace(/class="([^"]*?)"\s+tw="([^"]*)"/g, (m, c, tw) => {
    const n = c
      .replace(/\$\{[^}]*\}/g, ' ')
      .split(/\s+/)
      .filter((x) => x && x !== 'ui')[0];

    if (vistas.has(n) && vistas.get(n) !== tw) {
      throw new Error(`${n}: duas definições\n ${vistas.get(n)}\n ${tw}`);
    }

    vistas.set(n, tw);

    return `class="${c}"`;
  });

  if (/\btw="/.test(s)) {
    throw new Error(f + ' sobrou tw: ' + s.match(/.{80}\btw=".{40}/s)[0]);
  }

  js += '\n' + s;
}

// ícones
const nomes = new Set([...js.matchAll(/(?:\bI\(|icone: ?|ic: ?)'([a-z0-9-]+)'/g)].map((m) => m[1]));
const ic = {};

for (const n of [...nomes].sort()) {
  const p = F + `node_modules/lucide-react/dist/esm/icons/${n}.mjs`;

  if (!existsSync(p)) {
    throw new Error('ícone ' + n);
  }

  const src = readFileSync(p, 'utf8');
  const no = src.match(/__iconNode = (\[[\s\S]*?\]);\nconst/);
  const arr = no ? Function('return ' + no[1])() : (await import(pathToFileURL(p).href)).__iconNode;

  ic[n] = arr
    .map(
      ([t, a]) =>
        `<${t} ${Object.entries(a)
          .filter(([k]) => k !== 'key')
          .map(([k, v]) => `${k}="${v}"`)
          .join(' ')}/>`,
    )
    .join('');
}

const regras = [...vistas].map(([n, tw]) => (tw.trim() ? `.${n}{@apply ${tw};}` : '')).join('\n');
const entrada = `@import 'tailwindcss/theme' theme(inline);\n@tailwind utilities;\n${tema.replace(/--default-transition[^\n]*\n/g, '')}\n${eyebrow}\n${regras}\n${mods}`;
const c = await compile(entrada, {
  base: F,
  loadStylesheet: async (id) => ({
    path: id,
    base: F,
    content: readFileSync(F + 'node_modules/tailwindcss/theme.css', 'utf8'),
  }),
});
let css = c.build([]);

css = css.replace(/@supports \(color: color-mix\(in lab, red, red\)\) \{\s*([^{}]*)\}/g, '$1');
css = css.replace(/@layer theme \{[\s\S]*?\n\}\n?/, '').replace(/@layer utilities;?/, '');

const toks = [...new Set([...(raiz + escuro).matchAll(/(--[a-z0-9-]+):/g)].map((m) => m[1]))].sort(
  (a, b) => b.length - a.length,
);
const pref = (s) =>
  s.replace(/(?<!\w)--(?!tw-|ui-)([a-z][a-z0-9-]*)/g, (m, n) =>
    toks.includes('--' + n) ? '--ui-' + n : m,
  );
const px = (s) =>
  s
    .replace(/(?<![\w-])(-?\d*\.?\d+)rem\b/g, (m, n) => +(n * 16).toFixed(3) + 'px')
    .replace(/calc\((-?[\d.]+)px \* (-?[\d.]+)\)/g, (m, a, b) => +(a * b).toFixed(3) + 'px')
    .replace(/max\((-?[\d.]+)px, ?([\d.]+)px\)/g, (m, a, b) => Math.max(a, b) + 'px');

css = pref(px(css))
  .replace(/var\(--text-(?:2|3)xs\)/g, '11px')
  .replace(/var\(--text-2xs--line-height\)/g, '16px');

if (/&/.test(css.replace(/\/\*[\s\S]*?\*\//g, ''))) {
  console.log('ATENÇÃO: regra aninhada', css.match(/.{120}&.{60}/s)?.[0]);
}

const b64 = (p) => readFileSync(F + 'node_modules/@fontsource-variable/' + p).toString('base64');
const fonte = `@font-face{font-family:'Geist Matiz';src:url(data:font/woff2;base64,${b64('geist/files/geist-latin-wght-normal.woff2')}) format('woff2');font-weight:100 900}
@font-face{font-family:'Geist Matiz';src:url(data:font/woff2;base64,${b64('geist/files/geist-latin-ext-wght-normal.woff2')}) format('woff2');font-weight:100 900;unicode-range:U+0100-02BA,U+1E00-1E9F,U+20A0-20AB,U+20AD-20C0}
@font-face{font-family:'Geist Mono Matiz';src:url(data:font/woff2;base64,${b64('geist-mono/files/geist-mono-latin-wght-normal.woff2')}) format('woff2');font-weight:100 900}
`;
const usaMono = /font-mono/.test([...vistas.values()].join(' ') + mods);
const resto = [...css.matchAll(/var\((--(?!ui-|tw-)[a-z-]+)/g)].map((m) => m[1]);

css = css
  .replaceAll("'Geist Variable'", "'Geist Matiz'")
  .replaceAll("'Geist Mono Variable'", "'Geist Mono Matiz'");

const base = `/* Kit de interface do Matiz para vídeo. Gerado a partir dos tokens e das classes do produto:
   medidas em px reais, sem transição, sem animação e sem rede. Veja UI.md. */
${usaMono ? fonte : fonte.replace(/@font-face\{font-family:'Geist Mono[^\n]*\n/, '')}
:root{${pref(px(raiz))}}
.ui-escuro{${pref(px(escuro))}color:var(--ui-foreground)}
:where(.ui,.ui *),:where(.ui,.ui *)::before,:where(.ui,.ui *)::after{box-sizing:border-box;margin:0;padding:0;border:0 solid var(--ui-border);list-style:none}
:where(.ui){font-family:'Geist Matiz',sans-serif;font-size:16px;line-height:1.5;font-weight:400;font-style:normal;letter-spacing:normal;text-align:left;text-transform:none;color:var(--ui-foreground);-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;font-feature-settings:normal}
:where(.ui svg){display:block;flex-shrink:0}
:where(.ui h1,.ui h2,.ui h3,.ui h4){font-size:inherit;font-weight:inherit}
`;

// resolve as variáveis internas do Tailwind: o CSS final não depende de @property
css = css
  .replace(/@property[^{]*\{[^}]*\}/g, '')
  .replace(/@layer properties\s*\{[\s\S]*$/, '')
  .replace(/@layer properties;/, '')
  .replace(/:root, :host \{[^}]*\}/, '');

const PADRAO = { '--tw-border-style': 'solid', '--tw-outline-style': 'solid' };

css = css.replace(/\{([^{}]*)\}/g, (m, corpo) => {
  const v = {};
  const saida = [];
  const res = (t) => {
    let a;

    do {
      a = t;

      t = t.replace(
        /var\((--tw-[\w-]+)(?:,\s*((?:[^()]|\((?:[^()]|\([^()]*\))*\))*))?\)/g,
        (x, n, d) =>
          v[n] ?? PADRAO[n] ?? (d !== undefined ? d.trim() : /shadow/.test(n) ? '0 0 #0000' : ''),
      );
    } while (a !== t);

    return t;
  };
  const ds = corpo
    .split(/;\s*(?=[-a-z]|$)/)
    .map((x) => x.trim())
    .filter(Boolean);

  for (const d of ds) {
    const i = d.indexOf(':');

    if (d.startsWith('--tw-')) {
      v[d.slice(0, i)] = d.slice(i + 1).trim();
    }
  }

  for (const d of ds) {
    const i = d.indexOf(':');
    const p = d.slice(0, i);

    if (p.startsWith('--tw-')) {
      continue;
    }

    let x = res(d.slice(i + 1).trim());

    if (p === 'box-shadow') {
      x =
        x
          .split(/,\s*(?![^()]*\))/)
          .filter((y) => !/^0 0 #0000$/.test(y.trim()))
          .join(', ') || 'none';
    }

    const j = saida.findIndex((y) => y.startsWith(p + ':'));

    if (j >= 0) {
      saida.splice(j, 1);
    }

    saida.push(p + ':' + x.replace(/\s+/g, ' '));
  }

  return '{' + saida.join(';') + '}';
});

css = css.replace(/opacity:(\d+)%/g, (m, n) => 'opacity:' + n / 100);
css = css.replace(/\n\s*\n+/g, '\n');

// O exportador só aceita letra que esteja na pasta do filme.
writeFileSync(
  K + 'ui.css',
  (base + css).replace(/ui-monospace, ?SFMono-Regular, ?Menlo, ?monospace/g, 'monospace'),
);

writeFileSync(
  K + 'ui.js',
  `/* Kit de interface do Matiz para vídeo: funções que devolvem HTML. Veja UI.md. Ícones: Lucide (ISC). */
(function () {
  'use strict';
  const ICONES = ${JSON.stringify(ic, null, 0).replace(/","/g, '",\n    "')};
${js}
})();
`,
);

console.log(
  'ok',
  vistas.size,
  'classes',
  nomes.size,
  'ícones',
  (base + css).length,
  'bytes; vars soltas:',
  [...new Set(resto)].join(' '),
);
