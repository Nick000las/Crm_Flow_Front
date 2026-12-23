import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ESTADOS_DA_GRAVACAO as E, EVENTOS_DA_GRAVACAO as V } from '../gravacao-constants.js';
import { validarAnexo } from './anexo.js';
import {
  atingiuOLimite,
  duracaoValida,
  escolherMimeDeGravacao,
  ESTADO_INICIAL_DA_GRAVACAO as INICIAL,
  gravacaoEmAndamento,
  motivoDoErroDoNavegador,
  nomeDaGravacao,
  precisaConverter,
  prepararGravacao,
  reduzirGravacao,
  segundosDecorridos,
  suporteDeGravacao,
} from './gravacao.js';

const roda = (eventos, inicio = INICIAL) => eventos.reduce(reduzirGravacao, inicio);

describe('escolherMimeDeGravacao', () => {
  it('prefere OGG/Opus, depois MP4/AAC', () => {
    assert.equal(
      escolherMimeDeGravacao(() => true),
      'audio/ogg;codecs=opus',
    );

    assert.equal(
      escolherMimeDeGravacao((m) => m.startsWith('audio/mp4')),
      'audio/mp4;codecs=mp4a.40.2',
    );

    assert.equal(
      escolherMimeDeGravacao((m) => m === 'audio/mp4'),
      'audio/mp4',
    );
  });

  it('sem OGG nem AAC, grava em WebM (convertido) antes do MP4 sem codec', () => {
    assert.equal(
      escolherMimeDeGravacao((m) => m.includes('webm')),
      'audio/webm;codecs=opus',
    );

    assert.equal(
      escolherMimeDeGravacao((m) => m.includes('webm') || m === 'audio/mp4'),
      'audio/webm;codecs=opus',
    );

    assert.equal(escolherMimeDeGravacao(), null);
  });

  it('todo formato que não é convertido passa na validação do anexo', () => {
    for (const mime of ['audio/ogg;codecs=opus', 'audio/mp4;codecs=mp4a.40.2', 'audio/mp4']) {
      assert.equal(validarAnexo({ type: mime, size: 1000 }).ok, true, mime);
    }
  });
});

describe('suporteDeGravacao', () => {
  const nav = { mediaDevices: { getUserMedia() {} } };

  it('sem getUserMedia ou MediaRecorder: sem_suporte', () => {
    assert.deepEqual(suporteDeGravacao({}, { isTypeSupported: () => true }), {
      ok: false,
      motivo: 'sem_suporte',
    });

    assert.equal(suporteDeGravacao(nav, undefined).motivo, 'sem_suporte');
  });

  it('nenhum formato: sem_formato; com OGG: ok', () => {
    assert.equal(suporteDeGravacao(nav, { isTypeSupported: () => false }).motivo, 'sem_formato');

    assert.deepEqual(suporteDeGravacao(nav, { isTypeSupported: (m) => m.includes('ogg') }), {
      ok: true,
      mime: 'audio/ogg;codecs=opus',
    });
  });
});

describe('prepararGravacao', () => {
  it('só o WebM precisa de conversão; os demais passam intactos', async () => {
    assert.equal(precisaConverter('audio/webm;codecs=opus'), true);
    assert.equal(precisaConverter('audio/ogg;codecs=opus'), false);

    const mp4 = new Blob(['x'], { type: 'audio/mp4' });

    assert.equal(await prepararGravacao(mp4), mp4);
  });

  it('WebM que não converte rejeita (a interface mostra o aviso de formato)', async () => {
    await assert.rejects(prepararGravacao(new Blob(['lixo'], { type: 'audio/webm' })));
  });
});

describe('motivoDoErroDoNavegador', () => {
  it('traduz os erros do getUserMedia', () => {
    const casos = {
      NotAllowedError: 'recusado',
      SecurityError: 'recusado',
      NotFoundError: 'sem_microfone',
      NotReadableError: 'ocupado',
      TypeError: 'falhou',
    };

    for (const [name, motivo] of Object.entries(casos)) {
      assert.equal(motivoDoErroDoNavegador({ name }), motivo, name);
    }

    assert.equal(motivoDoErroDoNavegador(null), 'falhou');
  });
});

describe('reduzirGravacao', () => {
  it('fluxo feliz: iniciar → permitido → tempo → finalizar volta a ocioso', () => {
    let s = roda([{ tipo: V.INICIAR }]);

    assert.equal(s.estado, E.PEDINDO);
    assert.equal(gravacaoEmAndamento(s), true);

    s = roda([{ tipo: V.PERMITIDO }, { tipo: V.TEMPO, segundos: 7 }], s);
    assert.deepEqual(s, { estado: E.GRAVANDO, segundos: 7, motivo: null });

    assert.deepEqual(roda([{ tipo: V.FINALIZAR }], s), INICIAL);
  });

  it('recusa da permissão vira erro com o motivo e pode tentar de novo', () => {
    const erro = roda([{ tipo: V.INICIAR }, { tipo: V.FALHAR, motivo: 'recusado' }]);

    assert.deepEqual(erro, { estado: E.ERRO, segundos: 0, motivo: 'recusado' });
    assert.equal(gravacaoEmAndamento(erro), false);
    assert.equal(roda([{ tipo: V.INICIAR }], erro).estado, E.PEDINDO);
  });

  it('cancelar em qualquer estado ativo volta a ocioso e limpa o erro', () => {
    const gravando = roda([{ tipo: V.INICIAR }, { tipo: V.PERMITIDO }]);

    assert.deepEqual(roda([{ tipo: V.CANCELAR }], gravando), INICIAL);
    assert.deepEqual(roda([{ tipo: V.CANCELAR }], roda([{ tipo: V.INICIAR }])), INICIAL);
  });

  it('eventos fora de hora são ignorados', () => {
    assert.equal(roda([{ tipo: V.PERMITIDO }]), INICIAL);
    assert.equal(roda([{ tipo: V.TEMPO, segundos: 3 }]), INICIAL);
    assert.equal(roda([{ tipo: V.FINALIZAR }]), INICIAL);
    assert.equal(roda([{ tipo: V.FALHAR, motivo: 'x' }]), INICIAL);

    const gravando = roda([{ tipo: V.INICIAR }, { tipo: V.PERMITIDO }]);

    assert.equal(roda([{ tipo: V.INICIAR }], gravando), gravando);
  });

  it('o tempo nunca passa do máximo', () => {
    const s = roda([{ tipo: V.INICIAR }, { tipo: V.PERMITIDO }, { tipo: V.TEMPO, segundos: 999 }]);

    assert.equal(s.segundos, 300);
    assert.equal(atingiuOLimite(s.segundos), true);
  });
});

describe('cronômetro e arquivo', () => {
  it('segundosDecorridos arredonda para baixo e respeita o teto', () => {
    assert.equal(segundosDecorridos(0, 2999), 2);
    assert.equal(segundosDecorridos(1000, 500), 0);
    assert.equal(segundosDecorridos(0, 10_000_000), 300);
  });

  it('duracaoValida exige o mínimo e bytes', () => {
    assert.equal(duracaoValida(0, 100), false);
    assert.equal(duracaoValida(1, 0), false);
    assert.equal(duracaoValida(1, 100), true);
  });

  it('nomeDaGravacao usa a extensão do formato e recusa WebM', () => {
    const data = new Date(2026, 0, 2, 3, 4);

    assert.equal(nomeDaGravacao('audio/ogg;codecs=opus', data), 'audio-20260102-0304.ogg');
    assert.equal(nomeDaGravacao('audio/mp4;codecs=mp4a.40.2', data), 'audio-20260102-0304.m4a');
    assert.equal(nomeDaGravacao('audio/webm', data), '');
  });
});
