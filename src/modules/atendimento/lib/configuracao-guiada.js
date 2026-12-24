/**
 * @file Regras puras da configuração guiada do bot (S2-G10, CFG-01): os 5 passos, o estado de cada
 * um derivado de dados reais (canal, instruções, rotinas, testes, chave do bot), o passo para
 * retomar, o pulo com aviso e a regra "nunca liga com bloqueio na conferência nem com caso de ouro
 * reprovado" (a mesma trava que o back aplica ao ligar, 409 `BOT_NAO_PODE_LIGAR`). Sem React, sem
 * rede.
 */
import { canalResponde } from './bot.js';
import { ESTADOS_DA_CONFERENCIA, resumoDaConferencia } from './conferencia-da-configuracao.js';
import { casosQueBloqueiam, casosQueBloqueiamDoErro } from './testes-do-bot.js';

/** `details.codigo` do 409 do back quando ligar o bot é recusado. */
export const CODIGO_DE_LIGAR_RECUSADO = 'BOT_NAO_PODE_LIGAR';

/** Chaves dos passos, na ordem em que aparecem. */
export const PASSOS = Object.freeze({
  CANAL: 'canal',
  EMPRESA: 'empresa',
  MODELO: 'modelo',
  TESTE: 'teste',
  LIGAR: 'ligar',
});

/** `pulavel: false` quando sem o passo o bot não funciona (canal) ou o passo é o próprio ligar. */
export const LISTA_DE_PASSOS = Object.freeze([
  Object.freeze({ chave: PASSOS.CANAL, pulavel: false }),
  Object.freeze({ chave: PASSOS.EMPRESA, pulavel: true }),
  Object.freeze({ chave: PASSOS.MODELO, pulavel: true }),
  Object.freeze({ chave: PASSOS.TESTE, pulavel: true }),
  Object.freeze({ chave: PASSOS.LIGAR, pulavel: false }),
]);

export const SITUACAO_DO_PASSO = Object.freeze({
  CONCLUIDO: 'concluido',
  PULADO: 'pulado',
  PENDENTE: 'pendente',
  /** O dado ainda não chegou (carregando ou erro): não afirma nada. */
  DESCONHECIDO: 'desconhecido',
});

const S = SITUACAO_DO_PASSO;

/** Há canal ativo com token? `undefined` = ainda não carregou. */
export function canalConectado(canais) {
  if (!Array.isArray(canais)) {
    return undefined;
  }

  return canais.some((canal) => canal.estado === 'ativo' && canal.tokenConfigurado === true);
}

/** As instruções do dono (o que a empresa faz) têm texto? */
export function empresaPreenchida(instrucoes) {
  if (!instrucoes || typeof instrucoes.instrucoes !== 'string') {
    return undefined;
  }

  return instrucoes.instrucoes.trim().length > 0;
}

/** Há ao menos uma rotina ativa? Rotina desativada o bot não usa: não conclui o passo. */
export function modeloAplicado(rotinas) {
  if (!Array.isArray(rotinas?.itens)) {
    return undefined;
  }

  return rotinas.itens.some((rotina) => rotina.ativa === true);
}

/** Rotinas prontas para "Ativar agora": só quando nenhuma está ativa. */
export const rotinasParaAtivar = (rotinas) =>
  modeloAplicado(rotinas) === false ? rotinas.itens : [];

/** Os casos rodaram (execução concluída) ou o dono marcou que testou no simulador. */
export function testeRodado(situacaoDosTestes, testeiNoSimulador = false) {
  if (testeiNoSimulador === true) {
    return true;
  }

  if (!situacaoDosTestes) {
    return undefined;
  }

  return situacaoDosTestes.ultimaExecucao?.situacao === 'concluida';
}

/** Bot geral ligado e ao menos um canal respondendo. */
export function botLigado(configuracao) {
  if (!configuracao || !Array.isArray(configuracao.canais)) {
    return undefined;
  }

  return configuracao.canais.some((canal) => canalResponde(configuracao, canal));
}

/**
 * Os números ativos com o bot ainda desligado, na resposta mais nova do back.
 *
 * @param {{ canais?: { id: string, estado: string, ligado: boolean }[] } | null | undefined} configuracao
 */
export const numerosParaLigar = (configuracao) =>
  (configuracao?.canais ?? []).filter((canal) => canal.estado === 'ativo' && !canal.ligado);

/**
 * @typedef {{
 *   canais?: unknown, instrucoes?: unknown, rotinas?: unknown, situacaoDosTestes?: unknown,
 *   bot?: unknown,
 * }} DadosDaConfiguracao
 * @typedef {{ pulados?: string[], testeiNoSimulador?: boolean }} EstadoLocal
 */

/**
 * O estado de cada passo. Concluído vem do dado real; pulado só vale se o passo é pulável e o
 * dado não o concluiu.
 *
 * @param {DadosDaConfiguracao} dados
 * @param {EstadoLocal} [local]
 */
export function estadoDosPassos(dados, local = {}) {
  const pulados = local.pulados ?? [];
  const feitos = {
    [PASSOS.CANAL]: canalConectado(dados.canais),
    [PASSOS.EMPRESA]: empresaPreenchida(dados.instrucoes),
    [PASSOS.MODELO]: modeloAplicado(dados.rotinas),
    [PASSOS.TESTE]: testeRodado(dados.situacaoDosTestes, local.testeiNoSimulador),
    [PASSOS.LIGAR]: botLigado(dados.bot),
  };

  return LISTA_DE_PASSOS.map((passo, indice) => {
    const feito = feitos[passo.chave];
    let situacao = S.PENDENTE;

    if (feito === true) {
      situacao = S.CONCLUIDO;
    } else if (feito === undefined) {
      situacao = S.DESCONHECIDO;
    } else if (passo.pulavel && pulados.includes(passo.chave)) {
      situacao = S.PULADO;
    }

    return { ...passo, indice, situacao };
  });
}

/** Passo onde a pessoa parou: o primeiro nem concluído nem pulado (ou o último, se tudo certo). */
export function passoParaRetomar(passos) {
  const aberto = passos.find(
    (passo) => passo.situacao === S.PENDENTE || passo.situacao === S.DESCONHECIDO,
  );

  return (aberto ?? passos[passos.length - 1]).chave;
}

/** `chave` válida de `?passo=`, ou `null`. */
export function passoValido(chave) {
  return LISTA_DE_PASSOS.some((passo) => passo.chave === chave) ? chave : null;
}

/** Vizinhos para Voltar e Próximo (`null` nas pontas). */
export function vizinhos(chave) {
  const indice = LISTA_DE_PASSOS.findIndex((passo) => passo.chave === chave);

  return {
    anterior: indice > 0 ? LISTA_DE_PASSOS[indice - 1].chave : null,
    proximo:
      indice >= 0 && indice < LISTA_DE_PASSOS.length - 1 ? LISTA_DE_PASSOS[indice + 1].chave : null,
  };
}

/** Quantos passos estão concluídos ou pulados. */
export function progresso(passos) {
  const resolvidos = passos.filter(
    (passo) => passo.situacao === S.CONCLUIDO || passo.situacao === S.PULADO,
  ).length;

  return { resolvidos, total: passos.length };
}

/** Passos pulados (não concluídos) que merecem lembrete antes de ligar. */
export const passosPulados = (passos) => passos.filter((passo) => passo.situacao === S.PULADO);

/**
 * Os casos de ouro reprovados na última execução, se ela concluiu (o back olha a última concluída e
 * é quem decide; isto só antecipa o aviso na tela).
 *
 * @param {{ ultimaExecucao?: { situacao: string, resultados?: unknown[] } | null } | null | undefined} situacaoDosTestes
 */
export function ouroReprovadoNaUltimaExecucao(situacaoDosTestes) {
  const ultima = situacaoDosTestes?.ultimaExecucao;

  if (ultima?.situacao !== 'concluida') {
    return [];
  }

  return casosQueBloqueiam(/** @type {any} */ (ultima.resultados), { apenasOuro: true });
}

/**
 * O 409 do back ao ligar (`BOT_NAO_PODE_LIGAR`), lido para a tela: quantos bloqueios, quais e os
 * casos de ouro reprovados. `null` em outro erro.
 *
 * @param {unknown} erro
 */
export function recusaDeLigar(erro) {
  const details = /** @type {{ details?: Record<string, any> }} */ (erro ?? {}).details;

  if (details?.codigo !== CODIGO_DE_LIGAR_RECUSADO) {
    return null;
  }

  return {
    bloqueios: Number(details.bloqueios) || 0,
    inconsistencias: Array.isArray(details.inconsistencias) ? details.inconsistencias : [],
    casosDeOuro: casosQueBloqueiamDoErro(erro),
  };
}

/**
 * Pode ligar o bot? Nunca com bloqueio na conferência, nem com caso de ouro reprovado, nem sem
 * conferência lida, nem sem canal conectado, nem fora do DONO. Aviso exige "li os avisos".
 *
 * @param {{
 *   passos: ReturnType<typeof estadoDosPassos>,
 *   conferencia: unknown,
 *   liOsAvisos: boolean,
 *   ehDono: boolean,
 *   ouroReprovado?: unknown[],
 *   iaParada?: boolean,
 * }} entrada `iaParada`: o uso de IA diz que ela não pode responder (sem limite mensal, por exemplo)
 * @returns {{ pode: boolean, motivo: 'papel' | 'ia_parada' | 'sem_canal' | 'sem_conferencia' | 'bloqueio' | 'ouro_reprovado' | 'avisos' | null }}
 */
export function podeLigarOBot({
  passos,
  conferencia,
  liOsAvisos,
  ehDono,
  ouroReprovado = [],
  iaParada = false,
}) {
  if (!ehDono) {
    return { pode: false, motivo: 'papel' };
  }

  if (iaParada) {
    return { pode: false, motivo: 'ia_parada' };
  }

  const canal = passos.find((passo) => passo.chave === PASSOS.CANAL);

  if (canal?.situacao !== S.CONCLUIDO) {
    return { pode: false, motivo: 'sem_canal' };
  }

  if (!conferencia) {
    return { pode: false, motivo: 'sem_conferencia' };
  }

  const resumo = resumoDaConferencia(conferencia);

  if (resumo.estado === ESTADOS_DA_CONFERENCIA.BLOQUEIA) {
    return { pode: false, motivo: 'bloqueio' };
  }

  if (ouroReprovado.length > 0) {
    return { pode: false, motivo: 'ouro_reprovado' };
  }

  if (resumo.estado === ESTADOS_DA_CONFERENCIA.AVISA && liOsAvisos !== true) {
    return { pode: false, motivo: 'avisos' };
  }

  return { pode: true, motivo: null };
}

/** O card de entrada só aparece se o bot já foi lido e nenhum canal responde. */
export function deveOferecerConfiguracaoGuiada(configuracaoDoBot) {
  return botLigado(configuracaoDoBot) === false;
}

/** Normaliza o que veio do `localStorage` (qualquer coisa) para o estado local. */
export function lerEstadoLocal(bruto) {
  const pulaveis = LISTA_DE_PASSOS.filter((passo) => passo.pulavel).map((passo) => passo.chave);
  const pulados = Array.isArray(bruto?.pulados)
    ? bruto.pulados.filter((chave) => pulaveis.includes(chave))
    : [];

  return { pulados, testeiNoSimulador: bruto?.testeiNoSimulador === true };
}

/** Liga ou desliga o pulo de um passo (só os puláveis). */
export function alternarPulo(local, chave, pulado) {
  const atual = lerEstadoLocal(local);

  if (!LISTA_DE_PASSOS.some((passo) => passo.chave === chave && passo.pulavel)) {
    return atual;
  }

  const pulados = atual.pulados.filter((item) => item !== chave);

  return { ...atual, pulados: pulado ? [...pulados, chave] : pulados };
}

/** Chave do `localStorage`, por empresa e pessoa. */
export const chaveLocalDaConfiguracao = (tenantId, userId) =>
  `flow:configuracao-guiada:${tenantId ?? 'global'}:${userId ?? ''}`;
