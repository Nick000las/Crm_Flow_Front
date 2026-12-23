/**
 * @file Testes do texto e do nome do arquivo do PDF do orçamento (S2-D03).
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { mensagemDoErroDoPdf, nomeDoArquivoDoPdf, TEXTOS_DO_PDF } from './orcamento-pdf.js';

test('cada falha diz o que fazer e se vale tentar de novo', () => {
  assert.match(mensagemDoErroDoPdf({ status: 404 }).mensagem, /não está mais disponível/);
  assert.equal(mensagemDoErroDoPdf({ status: 404 }).tentarDeNovo, false);
  assert.match(mensagemDoErroDoPdf({ status: 403 }).mensagem, /dono da conta/);
  assert.match(mensagemDoErroDoPdf({ status: 503 }).mensagem, /muitos PDFs/i);
  assert.equal(mensagemDoErroDoPdf({ status: 503 }).tentarDeNovo, true);
  assert.equal(mensagemDoErroDoPdf({ status: 429 }).tentarDeNovo, true);

  assert.match(
    mensagemDoErroDoPdf({ status: 409, details: { motivo: 'valores_divergentes' } }).mensagem,
    /não conferem/,
  );

  assert.match(
    mensagemDoErroDoPdf({ status: 409, details: { motivo: 'pdf_muito_grande' } }).mensagem,
    /observações/,
  );

  assert.match(
    mensagemDoErroDoPdf({ status: null, code: 'NETWORK_ERROR' }).mensagem,
    /Sem conexão/,
  );
});

test('erro desconhecido ou ausente cai na mensagem genérica, sem vazar texto do back', () => {
  for (const erro of [undefined, null, { status: 500, message: 'stack interna' }, {}]) {
    const { mensagem, tentarDeNovo } = mensagemDoErroDoPdf(erro);

    assert.match(mensagem, /Não foi possível gerar o PDF/);
    assert.doesNotMatch(mensagem, /stack/);
    assert.equal(tentarDeNovo, true);
  }
});

test('o nome do arquivo vem do back só se for seguro', () => {
  assert.equal(nomeDoArquivoDoPdf('orcamento-3.pdf', 3), 'orcamento-3.pdf');
  assert.equal(nomeDoArquivoDoPdf(null, 3), 'orcamento-3.pdf');
  assert.equal(nomeDoArquivoDoPdf('../../etc/passwd', 4), 'orcamento-4.pdf');
  assert.equal(nomeDoArquivoDoPdf('a b.pdf', 5), 'orcamento-5.pdf');
  assert.equal(nomeDoArquivoDoPdf('x..pdf', 6), 'orcamento-6.pdf');
  assert.equal(nomeDoArquivoDoPdf(undefined, Number.NaN), 'orcamento-0.pdf');
});

test('os textos fixos ensinam o que o PDF leva', () => {
  assert.match(TEXTOS_DO_PDF.DICA, /marca da sua empresa/);
  assert.equal(TEXTOS_DO_PDF.BOTAO, 'Baixar PDF');
});
