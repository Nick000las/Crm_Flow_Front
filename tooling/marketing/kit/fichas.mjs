/**
 * @file Gera a documentação de cada conteúdo a partir da `ficha.json` que mora ao lado da cena: um
 * `.md` junto do arquivo pronto, o índice e o calendário (`.md` e `.csv`). Confere o que falta.
 *
 * Uso: node kit/fichas.mjs
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

import { format, resolveConfig } from 'prettier';

import { ENTREGA, FFMPEG, OFICINA, pasta, rodar } from '../demo/ambiente.js';

/** Grava já no formato do projeto, para o `pnpm lint` não acusar o que é gerado. */
async function gravarMd(arquivo, conteudo) {
  const regras = await resolveConfig(arquivo);

  writeFileSync(arquivo, await format(conteudo, { ...regras, filepath: arquivo }));
}

const COMUNS = ['nome', 'categoria', 'objetivo', 'publico', 'legenda', 'hashtags', 'cta'];
const TIPOS = {
  reels: {
    origem: 'filmes',
    titulo: 'Reel',
    campos: [...COMUNS, 'funcionalidade', 'jornada', 'roteiro', 'cenas'],
    arquivos: (nome) => [`${nome}.mp4`, `${nome}.jpg`],
  },
  posts: {
    origem: 'artes/posts',
    titulo: 'Post',
    campos: [...COMUNS, 'tema', 'laminas'],
    arquivos: (nome) => [`${nome}.jpg`],
  },
  carrosseis: {
    origem: 'artes/carrosseis',
    titulo: 'Carrossel',
    campos: [...COMUNS, 'tema', 'laminas'],
    arquivos: (nome) => [`${nome}/01.jpg`],
  },
};
const faltas = [];
// Nas fichas, " | " marca a quebra de linha da arte.
const texto = (valor) =>
  (valor || '—').replaceAll(' | ', ' ').replaceAll('|', '/').replaceAll('\n', ' ');

async function duracao(arquivo) {
  // Sem saída, o ffmpeg termina com erro depois de descrever o arquivo; a duração está no texto.
  const { message } = await rodar(FFMPEG, ['-i', arquivo]).catch((erro) => erro);
  const [, m, s] = /Duration: \d+:(\d+):([\d.]+)/.exec(message) ?? [];

  return m === undefined ? null : Number(m) * 60 + Number(s);
}

function corpo(tipo, ficha) {
  const linhas = [
    `# ${TIPOS[tipo].titulo}: ${ficha.nome}`,
    '',
    `- **Categoria:** ${ficha.categoria}`,
    `- **Objetivo:** ${ficha.objetivo}`,
    `- **Público:** ${ficha.publico}`,
  ];

  if (ficha.funcionalidade) {
    linhas.push(`- **Funcionalidade:** ${ficha.funcionalidade}`);
  }

  if (ficha.serie) {
    linhas.push(`- **Série:** ${ficha.serie}`);
  }

  if (ficha.formato_referencia) {
    linhas.push(`- **Formato:** ${ficha.formato_referencia}`);
  }

  if (ficha.jornada) {
    linhas.push(`- **Etapa da jornada:** ${ficha.jornada}`);
  }

  if (ficha.tema) {
    linhas.push(`- **Tema:** ${ficha.tema}`);
  }

  if (ficha.duracao) {
    linhas.push(`- **Duração:** ${Math.round(ficha.duracao)} s`);
  }

  if (tipo === 'reels' && !ficha.duracao) {
    linhas.push('- **Situação:** vídeo montado, à espera da narração');
  }

  linhas.push(`- **CTA:** ${ficha.cta}`, '', '## Legenda', '', ficha.legenda, '');
  linhas.push(ficha.hashtags.join(' '), '');

  if (ficha.roteiro) {
    linhas.push('## Roteiro', '', ficha.roteiro, '');
  }

  if (ficha.cenas) {
    linhas.push(
      '## Cenas',
      '',
      '| Tempo | Imagem | Texto na tela | Narração |',
      '| --- | --- | --- | --- |',
    );

    for (const c of ficha.cenas) {
      linhas.push(
        `| ${texto(c.tempo)} | ${texto(c.imagem)} | ${texto(c.texto)} | ${texto(c.narracao)} |`,
      );
    }

    linhas.push('');
  }

  if (ficha.aviso_ia) {
    linhas.push(`> ${ficha.aviso_ia}`, '');
  }

  if (ficha.laminas) {
    linhas.push('## Texto da arte', '');
    ficha.laminas.forEach((lamina, i) => linhas.push(`${i + 1}. ${texto(lamina)}`));
    linhas.push('');
  }

  return linhas.join('\n');
}

const catalogo = {};

for (const [tipo, regra] of Object.entries(TIPOS)) {
  const origem = path.join(OFICINA, regra.origem);
  const nomes = existsSync(origem) ? readdirSync(origem).filter((n) => /^\d\d-/.test(n)) : [];

  for (const nome of nomes.sort()) {
    const arquivo = path.join(origem, nome, 'ficha.json');

    if (!existsSync(arquivo)) {
      faltas.push(`${tipo}/${nome}: sem ficha.json`);
      continue;
    }

    const ficha = JSON.parse(readFileSync(arquivo, 'utf8'));

    for (const campo of regra.campos) {
      if (!ficha[campo]?.length) {
        faltas.push(`${tipo}/${nome}: falta "${campo}"`);
      }
    }

    const destino = pasta(ENTREGA, tipo);

    for (const pronto of regra.arquivos(nome)) {
      if (!existsSync(path.join(destino, pronto))) {
        faltas.push(`${tipo}/${nome}: falta ${pronto}`);
      }
    }

    if (tipo === 'reels') {
      ficha.duracao = await duracao(path.join(destino, `${nome}.mp4`));
    }

    const ao = tipo === 'carrosseis' ? path.join(pasta(destino, nome), 'ficha.md') : null;

    await gravarMd(ao ?? path.join(destino, `${nome}.md`), corpo(tipo, ficha));
    catalogo[`${tipo}/${nome}`] = { tipo, arquivo: nome, ...ficha };
  }
}

const agenda = path.join(OFICINA, 'calendario.json');

if (existsSync(agenda)) {
  const itens = JSON.parse(readFileSync(agenda, 'utf8'));
  const dia = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const usados = new Set();
  const md = [
    '| Data | Hora | Conteúdo | Formato | Categoria | Objetivo | Por que nesta data | CTA |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |',
  ];
  const csv = [
    [
      'data',
      'hora',
      'arquivo',
      'conteudo',
      'formato',
      'categoria',
      'objetivo',
      'motivo_da_data',
      'legenda',
      'hashtags',
      'cta',
    ],
  ];

  for (const { data, hora, conteudo, motivo } of itens) {
    const ficha = catalogo[conteudo];

    if (!ficha) {
      faltas.push(`calendário ${data}: "${conteudo}" não existe`);
      continue;
    }

    if (usados.has(conteudo)) {
      faltas.push(`calendário: "${conteudo}" repetido`);
    }

    usados.add(conteudo);

    const formato = TIPOS[ficha.tipo].titulo;
    const link = ficha.tipo === 'carrosseis' ? `${conteudo}/ficha.md` : `${conteudo}.md`;

    md.push(
      `| ${dia.format(new Date(data))} | ${hora} | [${texto(ficha.nome)}](${link}) | ${formato} | ${texto(ficha.categoria)} | ${texto(ficha.objetivo)} | ${texto(motivo)} | ${texto(ficha.cta)} |`,
    );

    csv.push([
      data,
      hora,
      conteudo,
      ficha.nome,
      formato,
      ficha.categoria,
      ficha.objetivo,
      motivo,
      ficha.legenda,
      ficha.hashtags.join(' '),
      ficha.cta,
    ]);
  }

  for (const chave of Object.keys(catalogo)) {
    if (!usados.has(chave)) {
      faltas.push(`calendário: "${chave}" ficou de fora`);
    }
  }

  const abertura = readFileSync(path.join(OFICINA, 'calendario-abertura.md'), 'utf8').trim();

  await gravarMd(path.join(ENTREGA, 'calendario.md'), `${abertura}\n\n${md.join('\n')}\n`);

  const celula = (valor) => `"${String(valor).replaceAll('"', '""')}"`;

  writeFileSync(
    path.join(ENTREGA, 'calendario.csv'),
    `\uFEFF${csv.map((linha) => linha.map(celula).join(';')).join('\r\n')}\r\n`,
  );
}

const conta = (tipo) => Object.values(catalogo).filter((c) => c.tipo === tipo).length;

console.log(`${conta('reels')} Reels, ${conta('posts')} posts, ${conta('carrosseis')} carrosséis`);

if (faltas.length) {
  console.log(faltas.join('\n'));
  process.exitCode = 1;
}
