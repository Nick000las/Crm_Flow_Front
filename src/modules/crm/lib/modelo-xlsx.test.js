/**
 * @file Testa a geração de planilha .xlsx modelo da importação do CRM.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { CHAVE_SCORE, TIPOS_CAMPO } from '../constants.js';
import { colunasDoModelo, construirXlsxBytes } from './modelo-xlsx.js';

describe('modelo-xlsx', () => {
  it('seleciona campos editáveis e gera exemplos adequados por tipo e opção', () => {
    const colunas = colunasDoModelo([
      { chave: 'nome', label: 'Nome', tipo: TIPOS_CAMPO.TEXTO },
      { chave: 'email', label: 'E-mail', tipo: TIPOS_CAMPO.EMAIL },
      {
        chave: 'origem',
        label: 'Origem',
        tipo: TIPOS_CAMPO.SELECAO,
        opcoes: [
          { key: 'inativo', label: 'Antigo', ativo: false },
          { key: 'site', label: 'Site', ativo: true },
        ],
      },
      { chave: CHAVE_SCORE, label: 'Score', tipo: TIPOS_CAMPO.NUMERO },
      { chave: 'so_leitura', label: 'Travado', tipo: TIPOS_CAMPO.TEXTO, acesso: 'view' },
    ]);

    assert.deepEqual(colunas, [
      { cabecalho: 'Nome', exemplo: 'Maria Silva' },
      { cabecalho: 'E-mail', exemplo: 'contato@empresa.com.br' },
      { cabecalho: 'Origem', exemplo: 'Site' },
    ]);
  });

  it('usa colunas padrão quando não há campos disponíveis', () => {
    const colunas = colunasDoModelo([]);

    assert.equal(colunas.length, 3);
    assert.equal(colunas[0].cabecalho, 'Nome');
  });

  it('gera arquivo ZIP/OOXML válido com assinatura PK e células inline', () => {
    const bytes = construirXlsxBytes([
      { chave: 'nome', label: 'Nome & Sobrenome', tipo: TIPOS_CAMPO.TEXTO },
      { chave: 'email', label: 'E-mail', tipo: TIPOS_CAMPO.EMAIL },
    ]);

    // Assinatura de arquivo ZIP local (PK\x03\x04)
    assert.equal(bytes[0], 0x50);
    assert.equal(bytes[1], 0x4b);
    assert.equal(bytes[2], 0x03);
    assert.equal(bytes[3], 0x04);

    const texto = new TextDecoder().decode(bytes);

    assert.match(texto, /xl\/worksheets\/sheet1\.xml/);
    assert.match(texto, /Nome &amp; Sobrenome/);
    assert.match(texto, /Maria Silva/);
    assert.match(texto, /contato@empresa\.com\.br/);
  });
});
