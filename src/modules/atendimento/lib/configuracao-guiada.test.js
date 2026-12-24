import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  alternarPulo,
  botLigado,
  canalConectado,
  deveOferecerConfiguracaoGuiada,
  empresaPreenchida,
  estadoDosPassos,
  lerEstadoLocal,
  modeloAplicado,
  numerosParaLigar,
  ouroReprovadoNaUltimaExecucao,
  passoParaRetomar,
  PASSOS,
  passoValido,
  podeLigarOBot,
  progresso,
  recusaDeLigar,
  rotinasParaAtivar,
  testeRodado,
  vizinhos,
} from './configuracao-guiada.js';

const CANAL_OK = [{ id: 'c1', estado: 'ativo', tokenConfigurado: true }];
const BOT_PARADO = { ligado: false, canais: [{ id: 'c1', ligado: false }] };
const BOT_NO_AR = { ligado: true, canais: [{ id: 'c1', ligado: true }] };
const bloqueio = { inconsistencias: [{ severidade: 'bloqueia' }] };
const aviso = { inconsistencias: [{ severidade: 'avisa' }] };
const limpa = { inconsistencias: [] };

const situacoes = (passos) => passos.map((p) => p.situacao);

describe('sinais dos dados reais', () => {
  test('canal precisa estar ativo e com token', () => {
    assert.equal(canalConectado(undefined), undefined);
    assert.equal(canalConectado([]), false);
    assert.equal(canalConectado([{ estado: 'inativo', tokenConfigurado: true }]), false);
    assert.equal(canalConectado([{ estado: 'ativo', tokenConfigurado: false }]), false);
    assert.equal(canalConectado(CANAL_OK), true);
  });

  test('empresa, modelo e teste', () => {
    assert.equal(empresaPreenchida({ instrucoes: '  ' }), false);
    assert.equal(empresaPreenchida({ instrucoes: 'Clínica X' }), true);
    assert.equal(empresaPreenchida(null), undefined);
    assert.equal(modeloAplicado({ itens: [] }), false);
    assert.equal(modeloAplicado({ itens: [{ ativa: false }] }), false);
    assert.equal(modeloAplicado({ itens: [{ ativa: false }, { ativa: true }] }), true);
    assert.equal(testeRodado({ ultimaExecucao: null }), false);
    assert.equal(testeRodado({ ultimaExecucao: { situacao: 'interrompida' } }), false);
    assert.equal(testeRodado({ ultimaExecucao: { situacao: 'concluida' } }), true);
    assert.equal(testeRodado({ ultimaExecucao: null }, true), true);
  });

  test('rotinas para ativar: só quando nenhuma está ativa', () => {
    const parada = { id: 'r1', ativa: false };

    assert.deepEqual(rotinasParaAtivar(undefined), []);
    assert.deepEqual(rotinasParaAtivar({ itens: [parada] }), [parada]);
    assert.deepEqual(rotinasParaAtivar({ itens: [parada, { id: 'r2', ativa: true }] }), []);
  });

  test('números para ligar: ativos com o bot desligado', () => {
    const canais = [
      { id: 'a', estado: 'ativo', ligado: false },
      { id: 'b', estado: 'ativo', ligado: true },
      { id: 'c', estado: 'inativo', ligado: false },
    ];

    assert.deepEqual(
      numerosParaLigar({ canais }).map((canal) => canal.id),
      ['a'],
    );

    assert.deepEqual(numerosParaLigar(undefined), []);
  });

  test('bot só conta ligado se o geral e um canal estão ligados', () => {
    assert.equal(botLigado(BOT_PARADO), false);
    assert.equal(botLigado({ ligado: false, canais: [{ id: 'c1', ligado: true }] }), false);
    assert.equal(botLigado(BOT_NO_AR), true);
    assert.equal(botLigado(undefined), undefined);
  });
});

describe('estado dos passos e retomada', () => {
  test('tenant novo: tudo pendente, retoma no canal', () => {
    const passos = estadoDosPassos({
      canais: [],
      instrucoes: { instrucoes: '' },
      rotinas: { itens: [] },
      situacaoDosTestes: { ultimaExecucao: null },
      bot: BOT_PARADO,
    });

    assert.deepEqual(situacoes(passos), Array(5).fill('pendente'));
    assert.equal(passoParaRetomar(passos), PASSOS.CANAL);
  });

  test('retoma no primeiro passo aberto e respeita pulos', () => {
    const dados = {
      canais: CANAL_OK,
      instrucoes: { instrucoes: 'Clínica' },
      rotinas: { itens: [] },
      situacaoDosTestes: { ultimaExecucao: null },
      bot: BOT_PARADO,
    };

    assert.equal(passoParaRetomar(estadoDosPassos(dados)), PASSOS.MODELO);

    const comPulo = estadoDosPassos(dados, { pulados: [PASSOS.MODELO] });

    assert.equal(comPulo[2].situacao, 'pulado');
    assert.equal(passoParaRetomar(comPulo), PASSOS.TESTE);
    assert.deepEqual(progresso(comPulo), { resolvidos: 3, total: 5 });
  });

  test('canal e ligar não se pulam; dado concluído vence o pulo', () => {
    const passos = estadoDosPassos(
      {
        canais: [],
        instrucoes: { instrucoes: 'ok' },
        rotinas: { itens: [] },
        situacaoDosTestes: { ultimaExecucao: null },
        bot: BOT_PARADO,
      },
      { pulados: [PASSOS.CANAL, PASSOS.EMPRESA, PASSOS.LIGAR] },
    );

    assert.equal(passos[0].situacao, 'pendente');
    assert.equal(passos[1].situacao, 'concluido');
    assert.equal(passos[4].situacao, 'pendente');
  });

  test('dado ainda não carregado é desconhecido, não pendente', () => {
    const passos = estadoDosPassos({});

    assert.deepEqual(situacoes(passos), Array(5).fill('desconhecido'));
  });

  test('tudo certo retoma no último passo', () => {
    const passos = estadoDosPassos({
      canais: CANAL_OK,
      instrucoes: { instrucoes: 'x' },
      rotinas: { itens: [{ ativa: true }] },
      situacaoDosTestes: { ultimaExecucao: { situacao: 'concluida' } },
      bot: BOT_NO_AR,
    });

    assert.equal(passoParaRetomar(passos), PASSOS.LIGAR);
    assert.equal(progresso(passos).resolvidos, 5);
  });
});

describe('ligar o bot', () => {
  const comCanal = estadoDosPassos({ canais: CANAL_OK, bot: BOT_PARADO });
  const semCanal = estadoDosPassos({ canais: [], bot: BOT_PARADO });
  const base = { passos: comCanal, liOsAvisos: false, ehDono: true };

  test('nunca liga com bloqueio, mesmo com "li os avisos"', () => {
    assert.deepEqual(podeLigarOBot({ ...base, conferencia: bloqueio, liOsAvisos: true }), {
      pode: false,
      motivo: 'bloqueio',
    });
  });

  test('exige papel, canal e conferência carregada', () => {
    assert.equal(podeLigarOBot({ ...base, conferencia: limpa, ehDono: false }).motivo, 'papel');

    assert.equal(
      podeLigarOBot({ ...base, passos: semCanal, conferencia: limpa }).motivo,
      'sem_canal',
    );

    assert.equal(podeLigarOBot({ ...base, conferencia: undefined }).motivo, 'sem_conferencia');
  });

  test('IA parada barra ligar, mesmo com o resto certo', () => {
    assert.deepEqual(podeLigarOBot({ ...base, conferencia: limpa, iaParada: true }), {
      pode: false,
      motivo: 'ia_parada',
    });
  });

  test('aviso pede confirmação; conferência limpa liga', () => {
    assert.equal(podeLigarOBot({ ...base, conferencia: aviso }).motivo, 'avisos');
    assert.equal(podeLigarOBot({ ...base, conferencia: aviso, liOsAvisos: true }).pode, true);
    assert.equal(podeLigarOBot({ ...base, conferencia: limpa }).pode, true);
  });

  test('caso de ouro reprovado barra ligar, mesmo com a conferência limpa', () => {
    const ouroReprovado = [{ casoId: 'ouro-1', titulo: 'Nome', ouro: true, motivos: [] }];

    assert.deepEqual(podeLigarOBot({ ...base, conferencia: limpa, ouroReprovado }), {
      pode: false,
      motivo: 'ouro_reprovado',
    });
  });

  test('ouro reprovado só conta se a última execução concluiu', () => {
    const resultados = [
      { casoId: 'ouro-1', titulo: 'Nome', ouro: true, aprovado: false, falhas: [] },
      { casoId: 'c1', titulo: 'Do dono', ouro: false, aprovado: false, falhas: [] },
    ];

    assert.equal(
      ouroReprovadoNaUltimaExecucao({ ultimaExecucao: { situacao: 'concluida', resultados } })
        .length,
      1,
    );

    assert.deepEqual(
      ouroReprovadoNaUltimaExecucao({ ultimaExecucao: { situacao: 'interrompida', resultados } }),
      [],
    );

    assert.deepEqual(ouroReprovadoNaUltimaExecucao(undefined), []);
  });

  test('recusa de ligar (409 do back) é lida; outro erro não', () => {
    const recusa = recusaDeLigar({
      status: 409,
      details: {
        codigo: 'BOT_NAO_PODE_LIGAR',
        bloqueios: 1,
        inconsistencias: [{ severidade: 'bloqueia' }],
        casosDeOuroReprovados: [{ casoId: 'ouro-1', titulo: 'Nome', ouro: true, motivos: ['x'] }],
      },
    });

    assert.equal(recusa.bloqueios, 1);
    assert.equal(recusa.inconsistencias.length, 1);

    assert.deepEqual(recusa.casosDeOuro, [
      { casoId: 'ouro-1', titulo: 'Nome', ouro: true, motivos: ['x'] },
    ]);

    assert.equal(recusaDeLigar({ status: 409, details: { codigo: 'OUTRO' } }), null);
    assert.equal(recusaDeLigar(null), null);
  });
});

describe('navegação, estado local e card de entrada', () => {
  test('vizinhos e passo válido', () => {
    assert.deepEqual(vizinhos(PASSOS.CANAL), { anterior: null, proximo: PASSOS.EMPRESA });
    assert.deepEqual(vizinhos(PASSOS.LIGAR), { anterior: PASSOS.TESTE, proximo: null });
    assert.equal(passoValido('teste'), 'teste');
    assert.equal(passoValido('x'), null);
  });

  test('estado local sanitiza e alterna pulo só dos puláveis', () => {
    assert.deepEqual(lerEstadoLocal({ pulados: ['modelo', 'canal', 'x'], testeiNoSimulador: 1 }), {
      pulados: ['modelo'],
      testeiNoSimulador: false,
    });

    assert.deepEqual(lerEstadoLocal('lixo'), { pulados: [], testeiNoSimulador: false });
    assert.deepEqual(alternarPulo({}, 'teste', true).pulados, ['teste']);
    assert.deepEqual(alternarPulo({ pulados: ['teste'] }, 'teste', false).pulados, []);
    assert.deepEqual(alternarPulo({}, 'canal', true).pulados, []);
  });

  test('o card só aparece com o bot lido e sem canal respondendo', () => {
    assert.equal(deveOferecerConfiguracaoGuiada(undefined), false);
    assert.equal(deveOferecerConfiguracaoGuiada(BOT_PARADO), true);
    assert.equal(deveOferecerConfiguracaoGuiada(BOT_NO_AR), false);
  });
});
