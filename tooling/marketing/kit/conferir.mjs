/**
 * @file Confere se os Reels seguem o padrão das séries: duração, cor, letras, movimento, som,
 * ficha e texto. Não substitui o `hyperframes check` nem a revisão por imagem.
 *
 * Uso: node kit/conferir.mjs [NN-nome...]   (sem nome, confere todos)
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const KIT = path.dirname(fileURLToPath(import.meta.url));
const OFICINA = path.dirname(KIT);
const FILMES = path.join(OFICINA, 'filmes');
const SERIES = Object.values(
  JSON.parse(readFileSync(path.join(KIT, 'moldes/series.json'), 'utf8')),
);
const TRILHAS = JSON.parse(readFileSync(path.join(OFICINA, 'trilhas.json'), 'utf8')).trilhas;
const CATEGORIAS = /^[A-H]\. /;
const JORNADAS = /^(Descoberta|Consideração|Decisão|Uso)/;
const MOVIMENTO_PROIBIDO =
  /Math\.random|new Date|Date\.now|setTimeout|setInterval|requestAnimationFrame|repeat: ?-1|(?:elastic|bounce)\./g;
const DESENHO_PROIBIDO =
  /(?:linear|radial|conic)-gradient\((?!#fff, #fff\))|backdrop-filter|rotate[XY]\(|perspective\(/g;
const TEXTO_PROIBIDO =
  /teste grátis|\bpix\b|potencializ|impulsion|alavanc|descomplic|revolucion|robust[oa]|inovador|ecossistema|na palma da mão|chega de |diga adeus|—|\p{Extended_Pictographic}/giu;

const ler = (...partes) => {
  const arquivo = path.join(...partes);

  return existsSync(arquivo) ? readFileSync(arquivo, 'utf8') : '';
};

function conferir(nome) {
  const pasta = path.join(FILMES, nome);
  const faltas = [];
  const faltam = ['index.html', 'capa.html', 'ficha.json', 'som.json'].filter(
    (arquivo) => !existsSync(path.join(pasta, arquivo)),
  );

  if (faltam.length) {
    return faltam.map((arquivo) => `falta ${arquivo}`);
  }

  const exigir = (certo, aviso) => certo || faltas.push(aviso);
  const ficha = JSON.parse(ler(pasta, 'ficha.json'));
  const som = JSON.parse(ler(pasta, 'som.json'));
  const pagina = ler(pasta, 'index.html');
  const codigo = pagina + ler(pasta, 'assets/cena.js') + ler(pasta, 'assets/apoio.js');
  const serie = SERIES.find((s) => s.serie === ficha.serie);

  if (!serie) {
    return [`série desconhecida: "${ficha.serie}"`];
  }

  const total = Number(/data-duration="([\d.]+)"/.exec(pagina)?.[1]);
  const [minimo, maximo] = serie.duracao;

  exigir(
    total >= minimo && total <= maximo,
    `dura ${total} s; a série vai de ${minimo} a ${maximo} s`,
  );

  // Cor da série: azul é o padrão do ponto e pode não aparecer escrita.
  exigir(
    serie.cor === 'azul' || new RegExp(`--${serie.cor}\\b|${CORES[serie.cor]}`, 'i').test(codigo),
    `não usa a cor da série (${serie.cor})`,
  );

  for (const [regra, assunto] of [
    [MOVIMENTO_PROIBIDO, 'movimento'],
    [DESENHO_PROIBIDO, 'desenho'],
  ]) {
    const achados = new Set(codigo.match(regra));

    exigir(!achados.size, `${assunto} fora do padrão: ${[...achados].join(', ')}`);
  }

  const sons = pagina.match(/<audio/g)?.length ?? 0;
  const teto = Math.ceil((total / 10) * (serie.narrado ? 3 : 8));

  exigir(
    sons <= teto || serie.serie === 'Em poucas palavras',
    `${sons} efeitos em ${total} s (teto ${teto})`,
  );

  exigir(/<title>[^<]+<\/title>/.test(pagina), 'página sem título');
  exigir(CATEGORIAS.test(ficha.categoria), 'categoria fora da lista A a H');
  exigir(JORNADAS.test(ficha.jornada), 'jornada fora da lista');
  exigir(new Set(ficha.hashtags).size === 5, 'precisa de 5 hashtags diferentes');
  exigir(!serie.narrado || ficha.aviso_ia, 'narrado sem o aviso de IA');

  exigir(
    !som.trilha || TRILHAS.some((t) => t.arquivo === `musica/${som.trilha}.m4a`),
    `trilha "${som.trilha}" fora de trilhas.json`,
  );

  exigir(som.trilha || serie.narrado, 'som.json sem trilha');

  const textos = [ficha.legenda, ficha.cta, ...ficha.cenas.flatMap((c) => [c.texto, c.narracao])];
  const palavras = new Set(textos.join('\n').match(TEXTO_PROIBIDO));

  exigir(!palavras.size, `texto fora do padrão: ${[...palavras].join(', ')}`);

  const abertos = JSON.stringify([ficha, som]).match(/"\[[^"]*\]"/g) ?? [];

  exigir(!abertos.length, `${abertos.length} campos do molde por preencher`);

  return faltas;
}

const CORES = Object.fromEntries(
  [...ler(KIT, 'matiz.css').matchAll(/--(\w+): (#[0-9a-f]{6})/g)].map(([, cor, hex]) => [cor, hex]),
);

const pedidos = process.argv.slice(2);
const nomes = pedidos.length ? pedidos : readdirSync(FILMES).filter((n) => /^\d\d-/.test(n));
let erros = 0;

for (const nome of nomes) {
  for (const falta of conferir(nome)) {
    console.log(`${nome}: ${falta}`);
    erros += 1;
  }
}

console.log(erros ? `${erros} pontos para acertar` : `${nomes.length} vídeos dentro do padrão`);
process.exitCode = erros ? 1 : 0;
