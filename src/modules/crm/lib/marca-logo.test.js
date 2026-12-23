import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  mensagemDeErroDaLogo,
  MENSAGENS_LOGO,
  TAMANHO_MAXIMO_LOGO_BYTES,
  validarArquivoDaLogo,
} from './marca-logo.js';

test('aceita PNG e JPEG dentro de 200 KB', () => {
  assert.equal(validarArquivoDaLogo({ type: 'image/png', size: 1024 }), null);
  assert.equal(validarArquivoDaLogo({ type: 'image/jpeg', size: TAMANHO_MAXIMO_LOGO_BYTES }), null);
});

test('recusa SVG, GIF e WEBP com a mensagem de tipo', () => {
  for (const type of ['image/svg+xml', 'image/gif', 'image/webp', 'application/pdf']) {
    assert.equal(validarArquivoDaLogo({ type, size: 10 }), MENSAGENS_LOGO.TIPO, type);
  }
});

test('recusa arquivo acima de 200 KB e ausência de arquivo', () => {
  assert.equal(
    validarArquivoDaLogo({ type: 'image/png', size: TAMANHO_MAXIMO_LOGO_BYTES + 1 }),
    MENSAGENS_LOGO.TAMANHO,
  );

  assert.equal(validarArquivoDaLogo(null), MENSAGENS_LOGO.TIPO);
});

test('mensagem de erro do back segue o motivo; sem motivo, a genérica', () => {
  assert.equal(mensagemDeErroDaLogo({ details: { motivo: 'tipo_invalido' } }), MENSAGENS_LOGO.TIPO);

  assert.equal(
    mensagemDeErroDaLogo({ details: { motivo: 'tamanho_excedido' } }),
    MENSAGENS_LOGO.TAMANHO,
  );

  assert.equal(
    mensagemDeErroDaLogo({ details: { motivo: 'formato_invalido' } }),
    MENSAGENS_LOGO.FORMATO,
  );

  assert.equal(mensagemDeErroDaLogo(new Error('rede')), MENSAGENS_LOGO.GENERICA);
  assert.equal(mensagemDeErroDaLogo(undefined), MENSAGENS_LOGO.GENERICA);
});
