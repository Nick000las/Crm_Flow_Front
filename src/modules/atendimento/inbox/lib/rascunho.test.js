import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  acaoDaTecla,
  acoesDoRascunho,
  avisoDaDecisao,
  conflitoDoRascunho,
  envioIncerto,
  explicacaoDoRascunho,
  tituloDoErroDaAcao,
} from './rascunho.js';
import { TEXTOS_RASCUNHO } from './rascunho-textos.js';

describe('conflitoDoRascunho', () => {
  it('lê o código do 409 e ignora o resto', () => {
    for (const codigo of ['rascunho_ja_decidido', 'rascunho_obsoleto', 'rascunho_sem_texto']) {
      assert.equal(conflitoDoRascunho({ status: 409, details: { codigo } }), codigo);
    }

    assert.equal(conflitoDoRascunho({ status: 409, details: { codigo: 'outro' } }), null);
    assert.equal(conflitoDoRascunho({ status: 422, details: { codigo: 'fora_da_janela' } }), null);
    assert.equal(conflitoDoRascunho(null), null);
  });
});

describe('explicacaoDoRascunho', () => {
  const rascunho = { criadoEm: '2026-07-10T12:00:00.000Z' };
  const prazo = (extra = {}) => ({
    prazoMinutos: 90,
    acao: 'segurar',
    atualizadoEm: '2026-07-01T12:00:00.000Z',
    ...extra,
  });

  it('sem ler a configuração, não afirma nada', () => {
    assert.equal(explicacaoDoRascunho(rascunho, null), TEXTOS_RASCUNHO.explicacaoSemPrazoLido);
    assert.equal(explicacaoDoRascunho(null, prazo()), TEXTOS_RASCUNHO.explicacaoSemPrazoLido);
  });

  it('sem prazo configurado, diz que ele espera', () => {
    const semPrazo = prazo({ prazoMinutos: null });

    assert.equal(explicacaoDoRascunho(rascunho, semPrazo), TEXTOS_RASCUNHO.semPrazo);
  });

  it('com prazo, diz até quando', () => {
    const limite = new Date('2026-07-10T13:30:00.000Z');
    const hora = limite.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

    for (const acao of Object.keys(TEXTOS_RASCUNHO.comPrazo)) {
      assert.ok(explicacaoDoRascunho(rascunho, prazo({ acao })).includes(hora));
    }
  });

  it('rascunho anterior à última mudança do prazo não vence', () => {
    const depois = prazo({ atualizadoEm: '2026-07-10T12:00:01.000Z' });

    assert.equal(explicacaoDoRascunho(rascunho, depois), TEXTOS_RASCUNHO.semPrazo);
  });
});

describe('envioIncerto', () => {
  it('rede e 5xx: não se sabe se saiu; 4xx: não saiu', () => {
    assert.equal(envioIncerto({ status: null }), true);
    assert.equal(envioIncerto({ status: 503 }), true);
    assert.equal(envioIncerto({ status: 422 }), false);
  });

  it('R-25: fila de envio fora (503 QUEUE_UNAVAILABLE) não é incerto: nada saiu', () => {
    assert.equal(envioIncerto({ status: 503, code: 'QUEUE_UNAVAILABLE' }), false);
  });
});

describe('tituloDoErroDaAcao', () => {
  it('fila fora, incerto e o resto', () => {
    assert.equal(
      tituloDoErroDaAcao({ status: 503, code: 'QUEUE_UNAVAILABLE' }),
      'A mensagem não foi enviada',
    );

    assert.match(tituloDoErroDaAcao({ status: 500 }), /pode ter saído/);

    assert.equal(
      tituloDoErroDaAcao({ status: 400 }),
      'Não foi possível concluir a ação no rascunho',
    );
  });
});

describe('avisoDaDecisao', () => {
  it('diz o que foi feito quando o envio entrou na fila ou não houve envio', () => {
    assert.equal(
      avisoDaDecisao('aprovar', { envioEstado: 'pendente' }),
      'Rascunho aprovado e enviado.',
    );

    assert.equal(avisoDaDecisao('editar', { envioEstado: 'enviado' }), 'Texto editado enviado.');
    assert.match(avisoDaDecisao('assumir'), /Você assumiu/);
  });

  it('envio que o back devolve como falho não é anunciado como enviado', () => {
    for (const acao of ['aprovar', 'editar']) {
      const aviso = avisoDaDecisao(acao, { envioEstado: 'falhou', erroMotivo: 'Sem conexão.' });

      assert.match(aviso, /a mensagem não foi enviada\. Sem conexão\.$/);
    }

    assert.match(avisoDaDecisao('aprovar', { envioEstado: 'falhou' }), /não foi enviada\.$/);
  });
});

describe('acoesDoRascunho', () => {
  const base = { papel: 'OPERADOR', texto: 'Oi', janelaFechada: false };

  it('DONO e OPERADOR aprovam, editam e assumem', () => {
    for (const papel of ['DONO', 'OPERADOR']) {
      assert.deepEqual(acoesDoRascunho({ ...base, papel }), {
        decide: true,
        aprovar: true,
        editar: true,
        assumir: true,
      });
    }
  });

  it('MASTER só lê', () => {
    assert.deepEqual(acoesDoRascunho({ ...base, papel: 'MASTER' }), {
      decide: false,
      aprovar: false,
      editar: false,
      assumir: false,
    });
  });

  it('janela fechada: só assumir', () => {
    const acoes = acoesDoRascunho({ ...base, janelaFechada: true });

    assert.equal(acoes.aprovar, false);
    assert.equal(acoes.editar, false);
    assert.equal(acoes.assumir, true);
  });

  it('sem texto: não aprova, mas edita', () => {
    const acoes = acoesDoRascunho({ ...base, texto: null });

    assert.equal(acoes.aprovar, false);
    assert.equal(acoes.editar, true);
  });
});

describe('acaoDaTecla', () => {
  it('A aprova, E edita, U assume; o resto não é do rascunho', () => {
    assert.equal(acaoDaTecla('a'), 'aprovar');
    assert.equal(acaoDaTecla('e'), 'editar');
    assert.equal(acaoDaTecla('u'), 'assumir');

    for (const tecla of ['j', 'k', 'g', 's', 'd', 'c', '/', 'Enter', undefined]) {
      assert.equal(acaoDaTecla(tecla), null);
    }
  });
});
