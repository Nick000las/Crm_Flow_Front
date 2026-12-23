/**
 * @file Leitura e escrita do quadro comercial no cache: colunas, cards, resumos, mover de etapa
 * (otimista), mover para outro funil (S2-015), criar card e a busca de pessoas do "Adicionar".
 */
import { useRef } from 'react';
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import { pesquisarLeads } from '../api/leads.api';
import {
  editarOportunidade,
  moverParaOutroFunil,
  mudarStatusDaOportunidade,
} from '../api/oportunidades.api';
import { buscarCards, criarCard, listarColunas, moverCard, resumirColuna } from '../api/quadro.api';
import { CATEGORIAS_STATUS } from '../constants';
import { payloadDaEdicao, payloadDoStatus, valoresDaOportunidade } from '../lib/oportunidades';
import {
  atualizarCardNasPaginas,
  chavesAposMoverDeFunil,
  porNoTopo,
  tirarDasPaginas,
  valorNumericoDoCard,
} from '../lib/quadro';
import { ordenaPorAtualizacao } from '../lib/quadro-tempo-real';
import { crmKeys } from '../query-keys';

const CARDS_POR_PAGINA = 50;
const MINIMO_PARA_BUSCAR = 2;
const PESSOAS_NA_BUSCA = 8;

/**
 * Depois de mover ou criar, só as colunas tocadas: cada coluna custa duas
 * requisições. O resto do prefixo (a tabela, as outras colunas) fica velho e
 * recarrega quando voltar a ser usado.
 *
 * @param {import('@tanstack/react-query').QueryClient} queryClient
 * @param {string} quadroRef
 * @param {string[]} colunas
 */
function recarregarColunas(queryClient, quadroRef, colunas, { incluirCards = true } = {}) {
  queryClient.invalidateQueries({ queryKey: crmKeys.leads(), refetchType: 'none' });

  return Promise.all(
    colunas
      .flatMap((coluna) => [
        ...(incluirCards ? [crmKeys.quadroCards(quadroRef, coluna)] : []),
        crmKeys.quadroResumo(quadroRef, coluna),
      ])
      .map((queryKey) => queryClient.invalidateQueries({ queryKey })),
  );
}

/**
 * Ajusta total e soma da coluna otimisticamente; nunca inventa soma quando ela é `null` (papel sem acesso a Valor).
 *
 * @param {import('../api/quadro.api').ResumoDaColuna | undefined} resumo
 * @param {number} deltaTotal
 * @param {number | null} deltaValor
 */
function ajustarResumo(resumo, deltaTotal, deltaValor) {
  if (!resumo || typeof resumo.total !== 'number') {
    return resumo;
  }

  return {
    ...resumo,
    total: Math.max(0, resumo.total + deltaTotal),
    soma:
      typeof resumo.soma === 'number' && deltaValor !== null
        ? Math.max(0, Math.round((resumo.soma + deltaValor) * 100) / 100)
        : resumo.soma,
  };
}

/**
 * @param {string} quadroRef
 * @param {boolean} [ligada] `false` = tenant sem o Kanban: a rota responderia 403
 */
export function useColunasDoQuadro(quadroRef, ligada = true) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: crmKeys.quadroColunas(quadroRef),
    queryFn: ({ signal }) => listarColunas(authApi, quadroRef, { signal }),
    enabled: ligada,
  });
}

/**
 * Outra consulta é outra key: a primeira página volta sem cursor. Enquanto a
 * nova não chega, a anterior fica na tela, em vez de piscar o skeleton.
 *
 * @param {string} quadroRef
 * @param {string | undefined} colunaRef
 * @param {import('../lib/quadro-consulta').ConsultaDoQuadro | null} consulta `null` = ainda não dá para pedir
 * @param {boolean} [ligada] `false` = a coluna ainda não apareceu
 */
export function useCardsDaColuna(quadroRef, colunaRef, consulta, ligada = true) {
  const { authApi } = useAuth();

  return useInfiniteQuery({
    queryKey: crmKeys.quadroCards(quadroRef, colunaRef, consulta ?? undefined),
    queryFn: ({ pageParam, signal }) =>
      buscarCards(
        authApi,
        quadroRef,
        {
          colunaRef,
          limite: CARDS_POR_PAGINA,
          ...consulta,
          ...(pageParam && { cursor: pageParam }),
        },
        { signal },
      ),
    initialPageParam: undefined,
    getNextPageParam: (ultima) => ultima.proximoCursor ?? undefined,
    enabled: Boolean(consulta && colunaRef) && ligada,
    placeholderData: keepPreviousData,
  });
}

/**
 * @param {string} quadroRef
 * @param {string} colunaRef
 * @param {import('../lib/quadro-consulta').ConsultaDoQuadro | null} consulta
 * @param {boolean} ligada
 */
export function useResumoDaColuna(quadroRef, colunaRef, consulta, ligada) {
  const { authApi } = useAuth();
  const filtros = consulta?.filtros;

  return useQuery({
    queryKey: crmKeys.quadroResumo(quadroRef, colunaRef, filtros),
    queryFn: ({ signal }) =>
      resumirColuna(authApi, quadroRef, { colunaRef, ...(filtros && { filtros }) }, { signal }),
    enabled: Boolean(consulta) && ligada,
    placeholderData: keepPreviousData,
  });
}

/**
 * Otimista: o card muda de coluna ao soltar e volta se o back recusar. Recarrega
 * sempre, porque a resposta não traz o card, e a soma das colunas mudou. Envia
 * o filtro da tela: com `saiuDoFiltro`, o card sai da coluna de destino. Quem
 * conclui o form de obrigatórios manda `versao` (a do que acabou de gravar) e
 * `campos`.
 *
 * @param {string} quadroRef
 * @param {import('../lib/quadro-consulta').ConsultaDoQuadro | null} consulta
 */
export function useMoverCard(quadroRef, consulta) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();
  const colunasTocadas = useRef(new Set());
  const precisaRecarregarCards = useRef(false);
  const filtros = consulta?.filtros;
  const mutationKey = [...crmKeys.quadro(quadroRef), 'mover'];
  const chaveDaColuna = (colunaRef) =>
    crmKeys.quadroCards(quadroRef, colunaRef, consulta ?? undefined);
  const chaveDoResumo = (colunaRef) => crmKeys.quadroResumo(quadroRef, colunaRef, filtros);

  return useMutation({
    mutationKey,
    mutationFn: ({ card, para, versao, campos }) =>
      moverCard(authApi, quadroRef, card.entidadeId, {
        colunaDestino: para,
        expectedUpdatedAt: versao ?? card.atualizadoEm,
        ...(filtros && { filtros }),
        ...(campos && { campos }),
      }),
    onMutate: ({ card, de, para }) => {
      const origem = chaveDaColuna(de);
      const destino = chaveDaColuna(para);
      const resumoOrigem = chaveDoResumo(de);
      const resumoDestino = chaveDoResumo(para);
      const valor = valorNumericoDoCard(card);

      // Cancela buscas pendentes sem `await`: a troca de coluna acontece no mesmo frame do drop.
      for (const colunaRef of [de, para]) {
        void queryClient.cancelQueries({ queryKey: crmKeys.quadroCards(quadroRef, colunaRef) });
        void queryClient.cancelQueries({ queryKey: crmKeys.quadroResumo(quadroRef, colunaRef) });
      }

      const antes = {
        origem: queryClient.getQueryData(origem),
        destino: queryClient.getQueryData(destino),
        resumoOrigem: queryClient.getQueryData(resumoOrigem),
        resumoDestino: queryClient.getQueryData(resumoDestino),
      };

      queryClient.setQueryData(origem, (dados) => tirarDasPaginas(dados, card.entidadeId));
      queryClient.setQueryData(destino, (dados) => porNoTopo(dados, card));

      queryClient.setQueryData(resumoOrigem, (resumo) =>
        ajustarResumo(resumo, -1, valor === null ? null : -valor),
      );

      queryClient.setQueryData(resumoDestino, (resumo) => ajustarResumo(resumo, 1, valor));

      return antes;
    },
    onError: (_erro, { de, para }, antes) => {
      queryClient.setQueryData(chaveDaColuna(de), antes?.origem);
      queryClient.setQueryData(chaveDaColuna(para), antes?.destino);
      queryClient.setQueryData(chaveDoResumo(de), antes?.resumoOrigem);
      queryClient.setQueryData(chaveDoResumo(para), antes?.resumoDestino);
    },
    onSuccess: ({ atualizadoEm, saiuDoFiltro }, { card, para }) => {
      if (saiuDoFiltro) {
        const valor = valorNumericoDoCard(card);

        queryClient.setQueryData(chaveDaColuna(para), (dados) =>
          tirarDasPaginas(dados, card.entidadeId),
        );

        queryClient.setQueryData(chaveDoResumo(para), (resumo) =>
          ajustarResumo(resumo, -1, valor === null ? null : -valor),
        );
      } else if (atualizadoEm) {
        queryClient.setQueryData(chaveDaColuna(para), (dados) =>
          atualizarCardNasPaginas(dados, card.entidadeId, { atualizadoEm }),
        );
      }
    },
    onSettled: (resposta, erro, { card, de, para }) => {
      colunasTocadas.current.add(de);
      colunasTocadas.current.add(para);

      // Na ordem padrão (atualizadoEm desc) e sem conflito/erro, o card já está no lugar certo:
      // sincronizamos só os resumos em segundo plano, sem reler os cards nem piscar as colunas.
      if (erro || resposta?.conflito || !ordenaPorAtualizacao(consulta?.ordem)) {
        precisaRecarregarCards.current = true;
      }

      const leadInvalidations = [
        crmKeys.lead(card.leadId),
        crmKeys.oportunidades(card.leadId),
        crmKeys.historico(card.leadId),
      ].map((queryKey) => queryClient.invalidateQueries({ queryKey }));

      // Só recarrega colunas quando o último movimento em voo terminar, evitando
      // que a resposta de um movimento anterior sobrescreva o próximo e duplique o card.
      if (queryClient.isMutating({ mutationKey }) > 1) {
        return Promise.all(leadInvalidations);
      }

      const tocadas = [...colunasTocadas.current];
      const incluirCards = precisaRecarregarCards.current;

      colunasTocadas.current.clear();
      precisaRecarregarCards.current = false;

      return Promise.all([
        recarregarColunas(queryClient, quadroRef, tocadas, { incluirCards }),
        ...leadInvalidations,
      ]);
    },
  });
}

/**
 * Mover para outro funil (S2-015). Sem otimismo antes da resposta: o diálogo vive no card, e tirar
 * o card antes fecharia o diálogo e perderia o erro. Com a resposta, o card sai da coluna de
 * origem (em toda consulta) e a soma baixa na hora; depois recarregam a coluna de origem, o quadro
 * de destino inteiro e a ficha do negócio (`chavesAposMoverDeFunil`). O tempo real avisa os dois
 * quadros para quem mais estiver com eles abertos.
 *
 * @param {string} quadroRef o funil de origem
 */
export function useMoverParaOutroFunil(quadroRef) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: [...crmKeys.quadro(quadroRef), 'mover-funil'],
    mutationFn: ({ card, corpo }) => moverParaOutroFunil(authApi, card.entidadeId, corpo),
    onSuccess: (_resposta, { card, colunaRef }) => {
      const valor = valorNumericoDoCard(card);

      queryClient.setQueriesData({ queryKey: crmKeys.quadroCards(quadroRef, colunaRef) }, (dados) =>
        tirarDasPaginas(dados, card.entidadeId),
      );

      queryClient.setQueriesData(
        { queryKey: crmKeys.quadroResumo(quadroRef, colunaRef) },
        (resumo) => ajustarResumo(resumo, -1, valor === null ? null : -valor),
      );
    },
    onSettled: (_resposta, _erro, { card, colunaRef, corpo }) => {
      // Forecast, tabela e o resto do prefixo ficam velhos e recarregam quando voltarem à tela.
      queryClient.invalidateQueries({ queryKey: crmKeys.leads(), refetchType: 'none' });

      return Promise.all(
        chavesAposMoverDeFunil({
          quadroRef,
          colunaRef,
          destinoId: corpo.pipelineId,
          leadId: card.leadId,
        }).map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      );
    },
  });
}

/** @param {string} quadroRef */
export function useCriarCard(quadroRef) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (corpo) => criarCard(authApi, quadroRef, corpo),
    onSuccess: (_resposta, { colunaRef }) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: crmKeys.negociosTodos() }),
        recarregarColunas(queryClient, quadroRef, [colunaRef]),
      ]),
  });
}

/**
 * "Adicionar" para um lead que já tem um negócio sem dados neste funil: preenche esse (e o leva
 * para a etapa pedida), em vez de criar um segundo. Recarrega até no erro: os dados podem ter sido
 * gravados antes de a mudança de etapa falhar. Para tentar de novo no mesmo negócio, `aoGravar`
 * recebe a versão gravada, e `original` é o negócio antes da primeira tentativa (campo esvaziado
 * no form volta ao que era nele).
 *
 * @param {string} quadroRef
 */
export function usePreencherNegocio(quadroRef) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ negocio, original = negocio, colunaRef, valores, campos, aoGravar }) => {
      const preenchidos = Object.fromEntries(
        Object.entries(valores).filter(([, valor]) => valor !== ''),
      );
      const corpo = payloadDaEdicao(
        negocio,
        { ...valoresDaOportunidade(original), ...preenchidos },
        campos,
      );
      const atual = corpo ? await editarOportunidade(authApi, negocio.id, corpo) : negocio;

      aoGravar?.(atual);

      if (atual.status !== colunaRef) {
        await mudarStatusDaOportunidade(
          authApi,
          negocio.id,
          payloadDoStatus(
            atual,
            {
              status: colunaRef,
              motivoPerda: '',
              probabilidadeFechamento: valores.probabilidadeFechamento,
            },
            CATEGORIAS_STATUS.ABERTO,
          ),
        );
      }
    },
    onSettled: (_resposta, _erro, { negocio, colunaRef, leadId }) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: crmKeys.oportunidades(leadId) }),
        queryClient.invalidateQueries({ queryKey: crmKeys.negociosTodos() }),
        recarregarColunas(queryClient, quadroRef, [...new Set([negocio.status, colunaRef])]),
      ]),
  });
}

/**
 * Busca de pessoas para o "Adicionar" da coluna.
 *
 * @param {string} termo
 */
export function useBuscaDePessoas(termo) {
  const { authApi } = useAuth();
  const busca = termo.trim();

  return useQuery({
    queryKey: crmKeys.leadsSearch({ quadro: true, busca }),
    queryFn: ({ signal }) =>
      pesquisarLeads(
        authApi,
        { busca, paginacao: { pagina: 1, tamanho: PESSOAS_NA_BUSCA } },
        { signal },
      ),
    enabled: busca.length >= MINIMO_PARA_BUSCAR,
    placeholderData: keepPreviousData,
  });
}
