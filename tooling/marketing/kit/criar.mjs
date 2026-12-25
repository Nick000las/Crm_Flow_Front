/**
 * @file Cria a pasta de um Reel novo já no molde da série: vídeo, capa, plano, ficha, som e, nas
 * séries narradas, o roteiro. O resultado roda e exporta; o que está entre colchetes é para trocar.
 *
 * Uso: node kit/criar.mjs SERIE NN-nome-do-video "Nome do vídeo"
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { format, resolveConfig } from 'prettier';

const KIT = path.dirname(fileURLToPath(import.meta.url));
const OFICINA = path.dirname(KIT);
const SERIES = JSON.parse(readFileSync(path.join(KIT, 'moldes/series.json'), 'utf8'));
const FUNDOS = {
  tinta: ['--tinta', '--branco'],
  nevoa: ['--nevoa', '--tinta'],
  azul: ['--azul', '--branco'],
};
const [chave, pasta, nome] = process.argv.slice(2);
const molde = SERIES[chave];

if (!molde || !/^\d\d-[a-z0-9-]+$/.test(pasta ?? '') || !nome) {
  console.error('Uso: node kit/criar.mjs SERIE NN-nome-do-video "Nome do vídeo"');
  console.error(`Séries: ${Object.keys(SERIES).join(', ')}`);
  process.exit(1);
}

const destino = path.join(OFICINA, 'filmes', pasta);

if (existsSync(destino)) {
  console.error(`Já existe: ${destino}`);
  process.exit(1);
}

const { serie, categoria, cor, narrado, batidas, ideia, exemplares, duracao } = molde;
const COR = new RegExp(`--${cor}: (#[0-9a-f]{6})`).exec(
  readFileSync(path.join(KIT, 'matiz.css'), 'utf8'),
)[1];
const limpo = (texto) => texto.replaceAll(' | ', ' ');
const ler = (arquivo) => readFileSync(path.join(KIT, 'moldes', arquivo), 'utf8');
const preencher = (texto, valores) =>
  texto.replace(/\{\{(\w+)\}\}/g, (_, campo) => valores[campo] ?? '');

// Nas séries narradas, a voz manda no tempo; narracao.py acerta estes números depois.
const comecos = [];
let total = 0;

for (const batida of batidas) {
  comecos.push(Number(total.toFixed(2)));
  total += batida.dura ?? 5;
}

const planos = batidas.map((batida, i) => {
  const [fundo, letra] = FUNDOS[batida.fundo];
  const marcas = ['peca', 'clique', 'mergulho', 'marca'].filter((m) => batida[m]);
  const classe = ['titulo', batida.gigante && 'gigante', batida.marca && 'fecho'];

  return [
    `<!-- ${i + 1}. ${batida.papel} -->`,
    `<section class="plano" id="p${i + 1}" data-fundo="${batida.fundo}" ${marcas.map((m) => `data-${m}`).join(' ')} style="--fundo: var(${fundo}); --letra: var(${letra})">`,
    batida.texto ? `<h1 class="${classe.filter(Boolean).join(' ')}">${batida.texto}</h1>` : '',
    batida.peca ? '<div class="janela"><div class="peca"></div></div>' : '',
    batida.clique ? '<div class="cursor"></div>' : '',
    batida.marca
      ? `<div class="marca" data-logo="${batida.fundo === 'nevoa' ? 'claro' : 'escuro'}" data-altura="118" data-ponto="${COR}"></div>`
      : '',
    '</section>',
  ].join('\n');
});

const sons = batidas.flatMap((batida, i) => {
  if (!batida.clique) {
    return [];
  }

  const preso = narrado ? ` data-fala="f${i + 1}" data-parte="0" data-soma="1.7"` : '';

  return `<audio id="s${i + 1}" class="clip" src="assets/som/clique-mouse-1.wav" data-start="${(comecos[i] + 1.7).toFixed(2)}" data-duration="0.18" data-track-index="8" data-volume="0.5"${preso}></audio>`;
});

const pagina = preencher(ler('index.html'), {
  nome,
  serie,
  cor,
  total: total.toFixed(2),
  planos: planos.join('\n'),
  legenda: narrado ? '<div id="legenda" data-layout-allow-overlap></div>' : '',
  sons: sons.join('\n'),
  scriptNarracao: narrado ? '<script src="assets/narracao.js"></script>' : '',
  tempos: narrado
    ? `[${batidas.map((_, i) => (i ? `NARRA.em('f${i + 1}')` : '0')).join(', ')}]`
    : JSON.stringify(comecos),
  fimDoFilme: narrado ? 'NARRA.total' : total.toFixed(2),
  chamaLegendas: narrado ? "NARRA.legendas(tl, '#legenda');" : '',
});

const ficha = {
  nome,
  serie,
  categoria,
  objetivo: '[o que a pessoa passa a saber ou sentir]',
  publico: '[Marcos, dono ou gestor de PME B2B | Camila, vendedora]',
  jornada: '[Descoberta | Consideração | Decisão | Uso]',
  funcionalidade: '[nome em docs/marketing/funcionalidades.md]',
  roteiro: '[a história em três ou quatro frases]',
  cenas: batidas.map(({ texto, papel }, i) => ({
    tempo: narrado ? `f${i + 1}` : `${comecos[i]} a ${comecos[i + 1] ?? total.toFixed(1)} s`,
    imagem: `[${papel}]`,
    texto: limpo(texto),
    narracao: narrado ? '[fala]' : '',
  })),
  legenda: '[começa pela situação, não repete a tela e termina na chamada]',
  hashtags: ['#MatizCRM', '#CRM', '#VendasB2B', '#FunilDeVendas', '#GestaoComercial'],
  cta: '[uma chamada só]',
  formato_referencia: '[formato de mercado que inspirou]',
  ...(narrado && {
    aviso_ia:
      'Narração feita com voz sintética. Ao publicar, marque o rótulo de conteúdo com IA do Instagram.',
  }),
};

const som = {
  clima: '[duas ou três palavras]',
  trilha: '[nome em trilhas.json]',
  trecho: 0,
  momento: Number((total * 0.45).toFixed(1)),
  porque: '[o que acontece na tela nesse instante]',
  ...(narrado && { narrado: true }),
};

const plano = `# ${nome} (${serie})

Objetivo: [uma frase].
Ideia: ${ideia}
Duração da série: ${duracao[0]} a ${duracao[1]} s. Cor: ${cor}. Exemplares: ${exemplares.map((e) => `\`${e}\``).join(', ')}.
Adjetivos do vídeo: [três].

## Planos

${batidas.map(({ papel, fundo }, i) => `${i + 1}. ${fundo}: ${papel}`).join('\n')}

## Proibidos neste vídeo

[o que não pode aparecer]

## Revisão por imagem

- Um estranho entende sem som?
- Cada quadro parado tem um foco?
- Algo cortado, sobreposto, vazio ou pequeno?
- Dá tempo de ler cada frase?
- Parece com outro vídeo nosso?
- Algo na tela não existe no sistema?
`;

async function gravar(arquivo, conteudo) {
  const texto = typeof conteudo === 'string' ? conteudo : JSON.stringify(conteudo);
  const regras = await resolveConfig(arquivo);

  mkdirSync(path.dirname(arquivo), { recursive: true });
  writeFileSync(arquivo, await format(texto, { ...regras, filepath: arquivo }));
}

await gravar(path.join(destino, 'index.html'), pagina);

await gravar(
  path.join(destino, 'capa.html'),
  preencher(ler('capa.html'), { cor, serie, fraseDaCapa: batidas.at(-1).texto || nome }),
);

await gravar(path.join(destino, 'SPEC.md'), plano);
await gravar(path.join(destino, 'ficha.json'), ficha);
await gravar(path.join(destino, 'som.json'), som);

if (narrado) {
  const roteiro = {
    numero: Number(pasta.slice(0, 2)),
    nome,
    serie,
    ideia,
    falas: batidas.map(({ texto, papel }, i) => ({
      id: `f${i + 1}`,
      texto: `[fala ${i + 1}: ${papel}]`,
      legenda: `[legenda ${i + 1}: ${papel}]`,
      pausa_depois: 0.5,
      tela: limpo(texto),
    })),
  };

  await gravar(path.join(OFICINA, 'roteiros', `${pasta}.json`), roteiro);
}

console.log(`Criado: filmes/${pasta}${narrado ? ` e roteiros/${pasta}.json` : ''}`);
console.log(`Agora: bash kit/novo.sh filmes/${pasta}`);

if (narrado) {
  console.log(
    `Depois do roteiro: python3 -I kit/narracao.py filmes/${pasta} roteiros/${pasta}.json`,
  );
}
