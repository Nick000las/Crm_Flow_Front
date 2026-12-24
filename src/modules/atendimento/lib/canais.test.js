import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ApiError } from '../../../services/api-error.js';
import {
  acoesDeEstado,
  erroDoCanal,
  motivoSemRemover,
  payloadDeCriacao,
  payloadDeEdicao,
  pendenciaParaAtivar,
  podeRemoverToken,
  rotuloDaAcao,
  rotuloDoEstado,
  vaiConferirNaMeta,
  validarCanal,
  valoresDoCanal,
} from './canais.js';
import { TEXTOS_CANAIS } from './canais-textos.js';

const TOKEN = 'EAAG'.padEnd(40, 'x');

const canal = (extra = {}) => ({
  id: 'c1',
  tipo: 'whatsapp',
  nome: 'Recepção',
  numeroExibicao: '+55 11 99999-0000',
  phoneNumberId: '123456789012345',
  wabaId: '987654321',
  estado: 'inativo',
  tokenConfigurado: true,
  ...extra,
});

const valoresValidos = (extra = {}) => ({
  ...valoresDoCanal(null),
  ativarAgora: false,
  nome: 'Recepção',
  phoneNumberId: '123456789012345',
  ...extra,
});

test('valoresDoCanal: o token abre sempre vazio, mesmo configurado', () => {
  const valores = valoresDoCanal(canal());

  assert.equal(valores.token, '');
  assert.equal(valores.nome, 'Recepção');
  assert.equal(valores.ativarAgora, false);
  assert.deepEqual(valoresDoCanal(canal({ wabaId: null, numeroExibicao: null })).wabaId, '');
});

test('número novo nasce com "Ativar agora", e aí o token e o ID da conta são obrigatórios', () => {
  assert.equal(valoresDoCanal(null).ativarAgora, true);

  assert.deepEqual(validarCanal(valoresValidos({ ativarAgora: true })), {
    wabaId: TEXTOS_CANAIS.erroWabaParaAtivar,
    token: TEXTOS_CANAIS.erroTokenParaAtivar,
  });

  assert.deepEqual(
    validarCanal(valoresValidos({ ativarAgora: true, token: TOKEN, wabaId: '123' })),
    {},
  );
});

test('pendenciaParaAtivar: ativo não tem; inativo ativa ou completa os dados', () => {
  assert.equal(pendenciaParaAtivar(null), null);
  assert.equal(pendenciaParaAtivar(canal({ estado: 'ativo' })), null);
  assert.equal(pendenciaParaAtivar(canal()), 'ativar');
  assert.equal(pendenciaParaAtivar(canal({ tokenConfigurado: false })), 'completar');
  assert.equal(pendenciaParaAtivar(canal({ wabaId: null })), 'completar');
});

test('validarCanal: aceita o mínimo válido', () => {
  assert.deepEqual(validarCanal(valoresValidos()), {});
  assert.deepEqual(validarCanal(valoresValidos({ token: TOKEN, wabaId: '123' })), {});
});

test('validarCanal: espelha os limites do back', () => {
  const erros = validarCanal({
    nome: '  ',
    phoneNumberId: '12a45',
    numeroExibicao: 'x'.repeat(31),
    wabaId: '12-3',
    token: 'curto',
    ativarAgora: false,
  });

  assert.deepEqual(Object.keys(erros).sort(), [
    'nome',
    'numeroExibicao',
    'phoneNumberId',
    'token',
    'wabaId',
  ]);

  assert.ok(validarCanal(valoresValidos({ phoneNumberId: '1234' })).phoneNumberId);
  assert.ok(validarCanal(valoresValidos({ nome: 'x'.repeat(101) })).nome);
  assert.ok(validarCanal(valoresValidos({ token: 'x'.repeat(1001) })).token);
});

test('payloadDeCriacao: sem opcional vazio, estado só ao ativar agora', () => {
  assert.deepEqual(payloadDeCriacao(valoresValidos({ nome: ' Recepção ' })), {
    nome: 'Recepção',
    phoneNumberId: '123456789012345',
  });

  assert.deepEqual(
    payloadDeCriacao(valoresValidos({ token: TOKEN, wabaId: '9', ativarAgora: true })),
    {
      nome: 'Recepção',
      phoneNumberId: '123456789012345',
      wabaId: '9',
      token: TOKEN,
      estado: 'ativo',
    },
  );
});

test('payloadDeEdicao: nada mudou = null (sem PUT vazio)', () => {
  assert.equal(payloadDeEdicao(valoresDoCanal(canal()), canal()), null);
});

test('payloadDeEdicao: token vazio mantém o gravado; preenchido troca', () => {
  const valores = { ...valoresDoCanal(canal()), nome: 'Vendas' };

  assert.deepEqual(payloadDeEdicao(valores, canal()), { nome: 'Vendas' });

  assert.deepEqual(payloadDeEdicao({ ...valores, token: TOKEN }, canal()), {
    nome: 'Vendas',
    token: TOKEN,
  });
});

test('payloadDeEdicao: opcional esvaziado vira null', () => {
  const valores = { ...valoresDoCanal(canal()), wabaId: '', numeroExibicao: ' ' };

  assert.deepEqual(payloadDeEdicao(valores, canal()), { numeroExibicao: null, wabaId: null });

  assert.equal(
    payloadDeEdicao({ ...valores, wabaId: '' }, canal({ wabaId: null, numeroExibicao: null })),
    null,
  );
});

test('acoesDeEstado: alterna; do erro, as duas saídas', () => {
  assert.deepEqual(acoesDeEstado(canal({ estado: 'ativo' })), ['inativo']);
  assert.deepEqual(acoesDeEstado(canal({ estado: 'inativo' })), ['ativo']);
  assert.deepEqual(acoesDeEstado(canal({ estado: 'erro' })), ['ativo', 'inativo']);
  assert.equal(rotuloDaAcao('ativo'), TEXTOS_CANAIS.ativar);
  assert.equal(rotuloDaAcao('inativo'), TEXTOS_CANAIS.desativar);
});

test('remover token: só com token e fora de ativo', () => {
  assert.equal(podeRemoverToken(canal({ estado: 'inativo' })), true);
  assert.equal(podeRemoverToken(canal({ estado: 'erro' })), true);
  assert.equal(podeRemoverToken(canal({ estado: 'ativo' })), false);
  assert.equal(podeRemoverToken(canal({ tokenConfigurado: false })), false);

  assert.equal(motivoSemRemover(canal({ estado: 'ativo' })), TEXTOS_CANAIS.desativeAntesDeRemover);
  assert.equal(motivoSemRemover(canal({ estado: 'inativo' })), null);
  assert.equal(motivoSemRemover(canal({ estado: 'ativo', tokenConfigurado: false })), null);
});

test('rotuloDoEstado: estado desconhecido sai como veio', () => {
  assert.equal(rotuloDoEstado('erro'), 'Erro');
  assert.equal(rotuloDoEstado('pausado'), 'pausado');
});

test('erroDoCanal: 409 do número vai para o campo', () => {
  const error = new ApiError('Conflito', {
    status: 409,
    code: 'RESOURCE_CONFLICT',
    fields: { phoneNumberId: ['Este número já está cadastrado.'] },
  });

  assert.deepEqual(erroDoCanal(error), {
    porCampo: { phoneNumberId: 'Este número já está cadastrado.' },
    geral: null,
  });
});

test('erroDoCanal: 400 de estado e de token vão para o campo', () => {
  const error = new ApiError('Inválido', {
    status: 400,
    fields: {
      estado: ['Configure o token antes de ativar.'],
      token: ['Desative o canal antes de remover o token.'],
    },
  });

  assert.deepEqual(Object.keys(erroDoCanal(error).porCampo), ['token', 'estado']);
});

test('erroDoCanal: 503 vira o aviso de configuração', () => {
  const { porCampo, geral } = erroDoCanal(new ApiError('x', { status: 503 }));

  assert.deepEqual(porCampo, {});
  assert.equal(geral.message, TEXTOS_CANAIS.erroCifra);
});

test('erroDoCanal: sem campo conhecido, vai inteiro para o alerta', () => {
  const error = new ApiError('Não encontrado', { status: 404, fields: { outro: ['x'] } });

  assert.equal(erroDoCanal(error).geral, error);
  assert.deepEqual(erroDoCanal(null), { porCampo: {}, geral: null });
});

test('validarCanal: ativar agora exige o WABA ID (o back só ativa depois de conferir)', () => {
  assert.equal(
    validarCanal(valoresValidos({ ativarAgora: true, token: TOKEN })).wabaId,
    TEXTOS_CANAIS.erroWabaParaAtivar,
  );

  assert.deepEqual(
    validarCanal(valoresValidos({ ativarAgora: true, token: TOKEN, wabaId: '987654321' })),
    {},
  );

  assert.deepEqual(validarCanal(valoresValidos({ ativarAgora: false })), {});
});

test('vaiConferirNaMeta: na criação, só com token e WABA', () => {
  assert.equal(
    vaiConferirNaMeta(valoresValidos({ token: TOKEN, wabaId: '987654321' }), null),
    true,
  );

  assert.equal(vaiConferirNaMeta(valoresValidos({ token: TOKEN }), null), false);
  assert.equal(vaiConferirNaMeta(valoresValidos({ wabaId: '987654321' }), null), false);
});

test('vaiConferirNaMeta: na edição, só quando muda número, WABA ou token', () => {
  const atual = canal();
  const iguais = valoresDoCanal(atual);

  assert.equal(vaiConferirNaMeta({ ...iguais, nome: 'Outro' }, atual), false);
  assert.equal(vaiConferirNaMeta({ ...iguais, phoneNumberId: '55555' }, atual), true);
  assert.equal(vaiConferirNaMeta({ ...iguais, wabaId: '111' }, atual), true);
  assert.equal(vaiConferirNaMeta({ ...iguais, token: TOKEN }, atual), true);
  assert.equal(vaiConferirNaMeta({ ...iguais, wabaId: '' }, atual), false);

  assert.equal(
    vaiConferirNaMeta({ ...iguais, phoneNumberId: '55555' }, canal({ tokenConfigurado: false })),
    false,
  );
});

test('erroDoCanal: posse não confirmada vai para token ou wabaId', () => {
  const doToken = new ApiError('O token informado não enxerga este número.', {
    status: 400,
    code: 'CANAL_POSSE_NAO_CONFIRMADA',
    fields: { token: ['O token informado não enxerga este número.'] },
  });
  const doWaba = new ApiError('Este número não pertence ao WABA informado.', {
    status: 400,
    code: 'CANAL_POSSE_NAO_CONFIRMADA',
    fields: { wabaId: ['Este número não pertence ao WABA informado.'] },
  });

  assert.deepEqual(erroDoCanal(doToken), {
    porCampo: { token: 'O token informado não enxerga este número.' },
    geral: null,
  });

  assert.deepEqual(erroDoCanal(doWaba).porCampo, {
    wabaId: 'Este número não pertence ao WABA informado.',
  });
});

test('erroDoCanal: 503 da Meta fora tem texto próprio, não o de configuração', () => {
  const { porCampo, geral } = erroDoCanal(
    new ApiError('x', {
      status: 503,
      code: 'EXTERNAL_SERVICE_UNAVAILABLE',
      details: { motivo: 'meta_indisponivel' },
    }),
  );

  assert.deepEqual(porCampo, {});
  assert.equal(geral.message, TEXTOS_CANAIS.erroMetaIndisponivel);
});

test('erroDoCanal: 429 de conferências demais vai inteiro para o alerta', () => {
  const error = new ApiError('Muitas conferências de número seguidas.', {
    status: 429,
    code: 'RATE_LIMITED',
  });

  assert.equal(erroDoCanal(error).geral, error);
});
