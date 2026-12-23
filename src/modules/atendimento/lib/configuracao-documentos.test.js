import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  avisoDeVencido,
  avisoDeVencimento,
  categoriaDoDocumento,
  corpoDaConfiguracao,
  dataDeCalendarioValida,
  dataParaExibir,
  situacaoDoDocumento,
  valoresIniciaisDaConfiguracao,
} from './configuracao-documentos.js';

describe('validade e categoria dos documentos (S2-C05): regras de tela', () => {
  it('data de calendário: aceita o dia real e recusa o que não existe', () => {
    assert.equal(dataDeCalendarioValida('2026-12-31'), true);
    assert.equal(dataDeCalendarioValida('2024-02-29'), true);
    assert.equal(dataDeCalendarioValida('2026-02-30'), false);
    assert.equal(dataDeCalendarioValida('2026-13-01'), false);
    assert.equal(dataDeCalendarioValida('31/12/2026'), false);
    assert.equal(dataDeCalendarioValida(''), false);
    assert.equal(dataDeCalendarioValida(null), false);
  });

  it('exibe a data sem passar por Date (sem deslocar o dia)', () => {
    assert.equal(dataParaExibir('2026-03-01'), '01/03/2026');
    assert.equal(dataParaExibir(''), null);
  });

  it('situação: arquivado e vencido vêm do back; o resto é vigente', () => {
    assert.equal(situacaoDoDocumento({ situacao: 'arquivado' }), 'arquivado');
    assert.equal(situacaoDoDocumento({ situacao: 'vencido' }), 'vencido');
    assert.equal(situacaoDoDocumento({ situacao: 'vigente' }), 'vigente');
    assert.equal(situacaoDoDocumento({}), 'vigente');
  });

  it('categoria inválida ou nula vira geral, como no back', () => {
    assert.equal(categoriaDoDocumento('faq'), 'faq');
    assert.equal(categoriaDoDocumento('politica'), 'politica');
    assert.equal(categoriaDoDocumento(null), 'geral');
    assert.equal(categoriaDoDocumento('preco'), 'geral');
  });

  it('corpo do PUT: data vazia vai como null; arquivado e categoria saem tipados', () => {
    assert.deepEqual(corpoDaConfiguracao({ validoAte: '', arquivado: 1, categoria: 'faq' }), {
      validoAte: null,
      arquivado: true,
      categoria: 'faq',
    });

    assert.deepEqual(
      corpoDaConfiguracao({ validoAte: '2027-01-15', arquivado: false, categoria: 'x' }),
      { validoAte: '2027-01-15', arquivado: false, categoria: 'geral' },
    );
  });

  it('valores iniciais a partir do documento', () => {
    assert.deepEqual(
      valoresIniciaisDaConfiguracao({
        validoAte: '2026-06-01',
        arquivadoEm: '2026-05-01',
        categoria: null,
      }),
      { validoAte: '2026-06-01', arquivado: true, categoria: 'geral' },
    );

    assert.deepEqual(valoresIniciaisDaConfiguracao({ validoAte: null, arquivadoEm: null }), {
      validoAte: '',
      arquivado: false,
      categoria: 'geral',
    });
  });

  it('aviso de vencido traz a data formatada', () => {
    assert.match(avisoDeVencido('2026-01-10'), /10\/01\/2026/);
  });

  it('vence em: traz a data formatada quando há validade; sem data, nada', () => {
    assert.equal(avisoDeVencimento('2026-12-31'), 'Vence em 31/12/2026.');
    assert.equal(avisoDeVencimento(''), null);
    assert.equal(avisoDeVencimento(null), null);
  });
});
