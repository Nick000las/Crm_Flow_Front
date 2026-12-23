import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { TAMANHO_MAXIMO_DO_ANEXO } from '../anexo-constants.js';
import {
  aceitaLegenda,
  esperaParaRenovar,
  formatarTamanho,
  legendaLonga,
  mensagemDeMidia,
  normalizarMime,
  validarAnexo,
} from './anexo.js';

const MB = 1024 * 1024;

describe('validarAnexo', () => {
  it('aceita imagem JPEG e PNG até 5 MB e mapeia o tipo de mídia', () => {
    assert.deepEqual(validarAnexo({ type: 'image/png', size: 1000 }), {
      ok: true,
      midia: 'imagem',
      mime: 'image/png',
    });

    assert.equal(validarAnexo({ type: 'image/jpeg', size: 5 * MB }).ok, true);
  });

  it('recusa imagem acima de 5 MB com o limite na mensagem', () => {
    const resultado = validarAnexo({ type: 'image/png', size: 5 * MB + 1 });

    assert.equal(resultado.ok, false);
    assert.match(resultado.motivo, /Imagem acima do limite de 5 MB/);
  });

  it('aceita áudio e PDF até 16 MB e recusa acima', () => {
    assert.equal(validarAnexo({ type: 'audio/ogg', size: 16 * MB }).midia, 'audio');
    assert.equal(validarAnexo({ type: 'application/pdf', size: 16 * MB }).midia, 'documento');
    assert.equal(validarAnexo({ type: 'audio/mpeg', size: 16 * MB + 1 }).ok, false);
    assert.equal(validarAnexo({ type: 'application/pdf', size: 16 * MB + 1 }).ok, false);
  });

  it('ignora parâmetros e caixa do MIME (audio/ogg; codecs=opus)', () => {
    assert.equal(validarAnexo({ type: 'Audio/OGG; codecs=opus', size: 10 }).midia, 'audio');
    assert.equal(normalizarMime(undefined), '');
  });

  it('recusa tipo fora da lista do canal (GIF, WebP, vídeo, Word, vazio)', () => {
    for (const type of ['image/gif', 'image/webp', 'video/mp4', 'application/msword', '']) {
      const resultado = validarAnexo({ type, size: 100 });

      assert.equal(resultado.ok, false, type);
      assert.match(resultado.motivo, /Tipo de arquivo não aceito/);
    }
  });

  it('recusa arquivo vazio', () => {
    const resultado = validarAnexo({ type: 'image/png', size: 0 });

    assert.equal(resultado.ok, false);
    assert.match(resultado.motivo, /vazio/);
  });

  it('espelha os limites do back', () => {
    assert.deepEqual(TAMANHO_MAXIMO_DO_ANEXO, {
      imagem: 5 * MB,
      audio: 16 * MB,
      documento: 16 * MB,
    });
  });
});

describe('formatarTamanho', () => {
  it('usa B, KB e MB em português', () => {
    assert.equal(formatarTamanho(512), '512 B');
    assert.equal(formatarTamanho(2048), '2 KB');
    assert.equal(formatarTamanho(2.5 * MB), '2,5 MB');
    assert.equal(formatarTamanho(-1), '');
  });
});

describe('mensagemDeMidia', () => {
  const imagem = { arquivoId: 'a1', midia: 'imagem' };

  it('monta o corpo do C9 com legenda aparada', () => {
    assert.deepEqual(mensagemDeMidia(imagem, { legenda: '  oi  ' }), {
      tipo: 'midia',
      midia: 'imagem',
      arquivoId: 'a1',
      legenda: 'oi',
    });
  });

  it('não manda legenda vazia nem legenda de áudio', () => {
    assert.equal('legenda' in mensagemDeMidia(imagem, { legenda: '   ' }), false);

    assert.equal(
      'legenda' in mensagemDeMidia({ arquivoId: 'a2', midia: 'audio' }, { legenda: 'x' }),
      false,
    );
  });

  it('manda nomeDoArquivo só no documento', () => {
    const pdf = { arquivoId: 'a3', midia: 'documento' };

    assert.equal(mensagemDeMidia(pdf, { nome: 'proposta.pdf' }).nomeDoArquivo, 'proposta.pdf');
    assert.equal('nomeDoArquivo' in mensagemDeMidia(imagem, { nome: 'foto.png' }), false);
  });
});

describe('legenda', () => {
  it('passa de 1024 caracteres é longa; áudio não aceita', () => {
    assert.equal(legendaLonga('a'.repeat(1024)), false);
    assert.equal(legendaLonga('a'.repeat(1025)), true);
    assert.equal(aceitaLegenda('audio'), false);
    assert.equal(aceitaLegenda('imagem'), true);
  });
});

describe('esperaParaRenovar', () => {
  const opcoes = { agora: 1_000_000, margem: 30_000, minimo: 5_000 };

  it('renova antes de expirar, com margem e mínimo', () => {
    assert.equal(esperaParaRenovar(new Date(1_000_000 + 120_000).toISOString(), opcoes), 90_000);
    assert.equal(esperaParaRenovar(new Date(1_000_000 + 10_000).toISOString(), opcoes), 5_000);
  });

  it('sem data válida não agenda', () => {
    assert.equal(esperaParaRenovar(null, opcoes), false);
  });
});
