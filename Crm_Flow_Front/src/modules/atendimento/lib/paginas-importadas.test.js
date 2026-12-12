import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ApiError } from '../../../services/api-error.js';
import {
  algumaEmProcessamento,
  avisoDaImportacao,
  erroDaImportacao,
  estadoDaPagina,
  formatarDataDaImportacao,
  lerDocumentos,
  paginasImportadas,
  validarEndereco,
} from './paginas-importadas.js';
import { TEXTOS_PAGINAS as T } from './paginas-importadas-textos.js';

test('lerDocumentos: resposta vazia, torta ou com limites do back', () => {
  assert.deepEqual(lerDocumentos(undefined), {
    itens: [],
    limites: { paginasImportadas: 50, importacoesPorHora: 10 },
  });

  assert.deepEqual(lerDocumentos([]).itens, []);

  assert.equal(
    lerDocumentos({ itens: [{ id: 'a' }], limites: { paginasImportadas: 20 } }).limites
      .paginasImportadas,
    20,
  );

  assert.equal(
    lerDocumentos({ itens: [], limites: { paginasImportadas: 20 } }).limites.importacoesPorHora,
    10,
  );
});

test('paginasImportadas: só origem url, da mais recente para a mais antiga', () => {
  const docs = [
    { id: 'arq', origem: 'arquivo', importadoEm: null },
    { id: 'velha', origem: 'url', importadoEm: '2026-12-01T10:00:00Z' },
    { id: 'nova', origem: 'url', importadoEm: '2026-12-10T10:00:00Z' },
    { id: 'sem-origem' },
  ];

  assert.deepEqual(
    paginasImportadas(docs).map((d) => d.id),
    ['nova', 'velha'],
  );
});

test('estadoDaPagina: processando, pronta e erro com o que fazer', () => {
  assert.equal(estadoDaPagina({ estado: 'enviado' }).chave, 'lendo');
  assert.equal(estadoDaPagina({ estado: 'processando' }).chave, 'lendo');
  assert.equal(estadoDaPagina({ estado: 'pronto' }).rotulo, 'Pronta');
  assert.equal(estadoDaPagina({ estado: 'pronto' }).variante, 'success');

  const comErro = estadoDaPagina({ estado: 'erro', motivoErro: 'falha_na_ia' });

  assert.equal(comErro.chave, 'erro');
  assert.match(comErro.ajuda, /Reimportar/u);

  assert.equal(
    estadoDaPagina({ estado: 'erro', motivoErro: 'desconhecido' }).ajuda,
    T.erroDeProcessamento.padrao,
  );
});

test('algumaEmProcessamento: liga a nova leitura só enquanto há página em andamento', () => {
  assert.equal(algumaEmProcessamento([{ estado: 'pronto' }, { estado: 'erro' }]), false);
  assert.equal(algumaEmProcessamento([{ estado: 'pronto' }, { estado: 'processando' }]), true);
  assert.equal(algumaEmProcessamento([]), false);
});

const ENDERECOS_RECUSADOS = [
  ['', T.erroVazio],
  ['   ', T.erroVazio],
  ['https://exemplo .com.br', T.erroInvalido],
  ['exemplo', T.erroInvalido],
  ['ftp://exemplo.com.br/a', T.erroProtocolo],
  ['file:///etc/passwd', T.erroProtocolo],
  ['javascript:alert(1)', T.erroProtocolo],
  ['https://user:senha@exemplo.com.br/', T.erroCredenciais],
  ['https://exemplo.com.br:8443/', T.erroPorta],
  [`https://exemplo.com.br/${'a'.repeat(2100)}`, T.erroTamanho(2048)],
];

for (const [entrada, erro] of ENDERECOS_RECUSADOS) {
  test(`validarEndereco recusa ${JSON.stringify(entrada.slice(0, 40))}`, () => {
    assert.deepEqual(validarEndereco(entrada), { ok: false, erro });
  });
}

test('validarEndereco aceita endereço completo ou sem esquema e manda o que foi digitado', () => {
  assert.deepEqual(validarEndereco('  https://exemplo.com.br/servicos  '), {
    ok: true,
    url: 'https://exemplo.com.br/servicos',
  });

  assert.deepEqual(validarEndereco('exemplo.com.br/servicos'), {
    ok: true,
    url: 'exemplo.com.br/servicos',
  });

  assert.equal(validarEndereco('http://93.184.216.34/a').ok, true);
});

test('avisoDaImportacao: nova, sem mudança, reimportada e cortada', () => {
  assert.equal(avisoDaImportacao({ criado: true, mudou: true }), T.importadaOk);
  assert.equal(avisoDaImportacao({ criado: false, mudou: false }), T.semMudanca);
  assert.equal(avisoDaImportacao({ criado: false, mudou: true }), T.reimportadaOk);

  assert.equal(
    avisoDaImportacao({ criado: true, mudou: true, truncado: true }),
    `${T.importadaOk}${T.cortada}`,
  );
});

test('erroDaImportacao: título pelo motivo e texto do back', () => {
  const privada = new ApiError('Esse endereço aponta para uma rede interna ou privada.', {
    status: 400,
    code: 'VALIDATION_ERROR',
    details: { motivo: 'endereco_privado' },
  });

  assert.deepEqual(erroDaImportacao(privada), {
    titulo: T.tituloDoErro.endereco,
    texto: 'Esse endereço aponta para uma rede interna ou privada.',
    motivo: 'endereco_privado',
  });

  const limite = new ApiError('Você já fez 10 importações na última hora.', {
    status: 429,
    code: 'RATE_LIMITED',
    details: { motivo: 'limite_por_hora' },
  });

  assert.equal(erroDaImportacao(limite).titulo, T.tituloDoErro.limite);

  const pagina = new ApiError('O site demorou demais.', {
    status: 400,
    details: { motivo: 'tempo_esgotado' },
  });

  assert.equal(erroDaImportacao(pagina).titulo, T.tituloDoErro.pagina);

  const generico = new ApiError('Falha de rede.', { status: null, code: 'NETWORK_ERROR' });

  assert.equal(erroDaImportacao(generico).titulo, T.tituloDoErro.padrao);
  assert.equal(erroDaImportacao(null), null);
});

test('formatarDataDaImportacao: data curta em São Paulo; inválida vira vazio', () => {
  assert.match(formatarDataDaImportacao('2026-12-10T17:30:00Z'), /^10\/12\/2026,? 14:30$/u);
  assert.equal(formatarDataDaImportacao(null), '');
  assert.equal(formatarDataDaImportacao('não é data'), '');
});
