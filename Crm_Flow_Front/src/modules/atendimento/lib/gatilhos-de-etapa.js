/**
 * @file Regras puras dos gatilhos de etapa (S2-A09): estado do formulário a partir do GET,
 * detecção de mudanças, corpo do PUT e erros de campo por linha (pipelineId + etapa).
 */

/** Limite de itens do PUT (o do back). */
export const MAXIMO_DE_GATILHOS = 200;

/** Chave estável da linha: funil + chave da etapa. */
export const chaveDaLinha = (pipelineId, etapa) => `${pipelineId}:${etapa}`;

/**
 * Estado do formulário: `{ [chaveDaLinha]: { pararBot, rotinaId } }`. Rotina indisponível vira
 * `null` (o seletor mostra "Nenhuma" e salvar envia `rotinaId: null`).
 *
 * @param {import('../api/gatilhos-de-etapa.api').GatilhosDeEtapa} dados
 * @returns {Record<string, { pararBot: boolean, rotinaId: string | null }>}
 */
export function valoresDosGatilhos(dados) {
  const valores = {};

  for (const funil of dados?.funis ?? []) {
    for (const etapa of funil.etapas) {
      valores[chaveDaLinha(funil.id, etapa.chave)] = {
        pararBot: Boolean(etapa.pararBot),
        rotinaId: etapa.rotinaIndisponivel ? null : (etapa.rotinaId ?? null),
      };
    }
  }

  return valores;
}

/** @param {Record<string, { pararBot: boolean, rotinaId: string | null }>} valores */
const normalizada = (linha) => ({
  pararBot: Boolean(linha?.pararBot),
  rotinaId: linha?.rotinaId ?? null,
});

/**
 * `true` quando alguma linha difere do que o back mandou.
 *
 * @param {import('../api/gatilhos-de-etapa.api').GatilhosDeEtapa} dados
 * @param {Record<string, { pararBot: boolean, rotinaId: string | null }>} valores
 */
export function houveMudanca(dados, valores) {
  const salvos = valoresDosGatilhos(dados);

  return Object.keys(salvos).some((chave) => {
    const antes = normalizada(salvos[chave]);
    const agora = normalizada(valores[chave]);

    return antes.pararBot !== agora.pararBot || antes.rotinaId !== agora.rotinaId;
  });
}

/** Há algo antigo a limpar ao salvar: rotina indisponível ou itens ignorados. */
export function temResiduo(dados) {
  return (
    (dados?.ignorados ?? 0) > 0 ||
    (dados?.funis ?? []).some((funil) => funil.etapas.some((etapa) => etapa.rotinaIndisponivel))
  );
}

/**
 * Só as etapas com "parar o bot" ligado ou com rotina escolhida, na ordem dos funis.
 *
 * @param {import('../api/gatilhos-de-etapa.api').GatilhosDeEtapa} dados
 * @param {Record<string, { pararBot: boolean, rotinaId: string | null }>} valores
 * @returns {import('../api/gatilhos-de-etapa.api').GatilhoParaGravar[]}
 */
export function etapasParaGravar(dados, valores) {
  const itens = [];

  for (const funil of dados.funis) {
    for (const etapa of funil.etapas) {
      const linha = normalizada(valores[chaveDaLinha(funil.id, etapa.chave)]);

      if (linha.pararBot || linha.rotinaId) {
        itens.push({
          pipelineId: funil.id,
          etapa: etapa.chave,
          pararBot: linha.pararBot,
          rotinaId: linha.rotinaId,
        });
      }
    }
  }

  return itens;
}

/**
 * Corpo do PUT: a lista inteira e a versão lida (o back responde 409 se outra pessoa salvou).
 *
 * @param {import('../api/gatilhos-de-etapa.api').GatilhosDeEtapa} dados
 * @param {Record<string, { pararBot: boolean, rotinaId: string | null }>} valores
 */
export function corpoDosGatilhos(dados, valores) {
  return { etapas: etapasParaGravar(dados, valores), versaoAtual: dados.versao };
}

/**
 * Leva `error.fields` (`etapas.<i>.rotinaId` etc.) para a linha certa. O índice é o da lista
 * enviada. Erros sem linha (`etapas`, índice fora da lista) vão em `geral`.
 *
 * @param {Record<string, string[]> | undefined} fields
 * @param {import('../api/gatilhos-de-etapa.api').GatilhoParaGravar[]} enviados
 * @returns {{ porLinha: Record<string, string>, geral: string[] }}
 */
export function errosPorLinha(fields, enviados) {
  const porLinha = {};
  const geral = [];

  for (const [campo, mensagens] of Object.entries(fields ?? {})) {
    const mensagem = Array.isArray(mensagens) ? mensagens[0] : mensagens;
    const achou = /^etapas\.(\d+)(?:\.|$)/.exec(campo);
    const item = achou ? enviados[Number(achou[1])] : null;

    if (!mensagem) {
      continue;
    }

    if (item) {
      const chave = chaveDaLinha(item.pipelineId, item.etapa);

      porLinha[chave] ??= mensagem;
    } else {
      geral.push(mensagem);
    }
  }

  return { porLinha, geral };
}

/** 409: outra pessoa salvou depois da leitura. */
export const ehConflito = (error) => error?.status === 409;

/** Selo da etapa de fechamento; `null` nas abertas. */
export function seloDaCategoria(categoria) {
  if (categoria === 'ganho') {
    return { rotulo: 'Ganho', variante: 'success' };
  }

  if (categoria === 'perdido') {
    return { rotulo: 'Perdido', variante: 'destructive' };
  }

  return null;
}

/** Opções do seletor de rotina: só as ativas, "Nenhuma" fica por conta do componente. */
export const opcoesDeRotina = (rotinas) =>
  (rotinas ?? []).map((rotina) => ({ valor: rotina.id, rotulo: rotina.titulo }));

/** As colunas da lista (Etapa · Parar o bot · Rotina preferida); sem rotina ativa, sem a última. */
export const COLUNAS_COM_ROTINA = 'md:grid-cols-[minmax(0,1fr)_7rem_minmax(0,15rem)]';
export const COLUNAS_SEM_ROTINA = 'md:grid-cols-[minmax(0,1fr)_7rem]';
