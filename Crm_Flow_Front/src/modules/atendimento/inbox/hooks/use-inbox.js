/**
 * @file Hooks TanStack Query da caixa de entrada: lista e mensagens com rolagem infinita,
 * cabeçalho da conversa, envio de texto e "lida" ao abrir.
 */
import { useRef, useState } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { mudarStatusDaOportunidade } from '@/modules/crm/api/oportunidades.api';
import { usePipelines } from '@/modules/crm/hooks/use-pipelines';
import { crmKeys } from '@/modules/crm/query-keys';

import { ATENDIMENTO_FEATURES } from '../../constants';
import {
  ESPERA_MINIMA_DA_URL_MS,
  ETAPAS_DO_ENVIO,
  MARGEM_DA_URL_MS,
  STATUS_MIDIA_INDISPONIVEL,
} from '../anexo-constants';
import {
  atribuirConversa,
  buscarPessoasParaVinculo,
  contarConversas,
  enviarArquivo,
  enviarMensagem,
  enviarMensagemDeMidia,
  listarConversas,
  listarDestinos,
  listarHistorico,
  listarMensagens,
  marcarComoLida,
  obterConversa,
  obterMidia,
  transferirConversa,
  vincularPessoa,
} from '../api/inbox.api';
import { PAGINACAO_DO_INBOX, PAPEIS_DO_INBOX } from '../constants';
import { esperaParaRenovar, mensagemDeMidia } from '../lib/anexo';
import { parametrosDaBusca } from '../lib/busca';
import { chaveDasEtiquetas, parametrosDasEtiquetas } from '../lib/etiquetas';
import { parametrosDoFiltro } from '../lib/filtros';
import { janelaDoErro } from '../lib/inbox';
import { comEtapaTrocada, etapasAbertasDoPipeline } from '../lib/venda';
import { ehBuscaValida } from '../lib/vinculo';
import { inboxKeys } from '../query-keys';

/** HTTP 409 do vínculo: a conversa já está ligada a outra pessoa. */
const HTTP_CONFLITO = 409;

/** @param {{ proximoCursor: string | null }} pagina */
const proximoCursor = (pagina) => pagina.proximoCursor ?? undefined;

/** Papel e flag do inbox (o mesmo portão da rota e do back). */
export function usePodeUsarInbox() {
  const { user } = useAuth();

  return podeVer({ roles: PAPEIS_DO_INBOX, feature: ATENDIMENTO_FEATURES.INBOX }, user);
}

/**
 * Lista de conversas do filtro (`null` = as ativas) e das etiquetas marcadas (`{ ids, modo }`,
 * INB-20), da atividade mais recente para a mais antiga; rola para baixo. Trocar de filtro é
 * outra query, com o próprio cache.
 */
export function useConversas(filtro = null, etiquetas = null, busca = null, fila = null) {
  const { authApi } = useAuth();
  const habilitado = usePodeUsarInbox();

  return useInfiniteQuery({
    queryKey: inboxKeys.lista(filtro, chaveDasEtiquetas(etiquetas), busca, fila),
    queryFn: ({ pageParam, signal }) =>
      listarConversas(
        authApi,
        {
          ...parametrosDoFiltro(filtro),
          ...parametrosDasEtiquetas(etiquetas),
          ...parametrosDaBusca(busca),
          ...(fila && { fila }),
          limite: PAGINACAO_DO_INBOX.CONVERSAS,
          cursor: pageParam,
        },
        { signal },
      ),
    initialPageParam: null,
    getNextPageParam: proximoCursor,
    enabled: habilitado,
  });
}

/** Contagens dos filtros; o socket invalida esta query (`lib/tempo-real.js`). */
export function useContagensDasConversas() {
  const { authApi } = useAuth();
  const habilitado = usePodeUsarInbox();

  return useQuery({
    queryKey: inboxKeys.contagens(),
    queryFn: ({ signal }) => contarConversas(authApi, { signal }),
    enabled: habilitado,
  });
}

/** Cabeçalho da conversa aberta (com a janela de 24 h). */
export function useConversa(conversaId) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: inboxKeys.cabecalho(conversaId),
    queryFn: ({ signal }) => obterConversa(authApi, conversaId, { signal }),
    enabled: Boolean(conversaId),
  });
}

/**
 * Mensagens da conversa. Cada página vem da mais nova para a mais antiga; a próxima página
 * é a das mais antigas (rolagem para cima).
 */
export function useMensagens(conversaId) {
  const { authApi } = useAuth();

  return useInfiniteQuery({
    queryKey: inboxKeys.mensagens(conversaId),
    queryFn: ({ pageParam, signal }) =>
      listarMensagens(
        authApi,
        conversaId,
        { limite: PAGINACAO_DO_INBOX.MENSAGENS, cursor: pageParam },
        { signal },
      ),
    initialPageParam: null,
    getNextPageParam: proximoCursor,
    enabled: Boolean(conversaId),
  });
}

/** No 422 `JANELA_FECHADA` o cabeçalho passa a mostrar a janela fechada na hora. */
export function travarJanelaFechada(queryClient, conversaId, erro) {
  const janelaAbertaAte = janelaDoErro(erro);

  if (janelaAbertaAte === undefined) {
    return;
  }

  queryClient.setQueryData(inboxKeys.cabecalho(conversaId), (atual) =>
    atual ? { ...atual, janelaAbertaAte } : atual,
  );

  void queryClient.invalidateQueries({ queryKey: inboxKeys.cabecalho(conversaId) });
}

/**
 * Envia texto. O 201 traz `envioEstado: 'pendente'`; os tiques seguintes chegam pelo socket.
 * No 422 `JANELA_FECHADA`, o cabeçalho passa a mostrar a janela fechada na hora.
 */
export function useEnviarMensagem(conversaId) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (texto) => enviarMensagem(authApi, conversaId, { tipo: 'texto', texto }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: inboxKeys.mensagens(conversaId) }),
        queryClient.invalidateQueries({ queryKey: inboxKeys.listas() }),
        // A resposta manual deixa o rascunho do bot obsoleto.
        queryClient.invalidateQueries({ queryKey: inboxKeys.rascunho(conversaId) }),
      ]),
    onError: (erro) => travarJanelaFechada(queryClient, conversaId, erro),
  });
}

/**
 * Subir o arquivo e enviar a mensagem de mídia (dois passos). `etapa` diz em qual dos dois está,
 * para o progresso. Se o passo 1 deu certo e o 2 falhou, o novo envio do mesmo arquivo pula o
 * upload. 422 `JANELA_FECHADA` trava o campo como no texto.
 */
export function useEnviarAnexo(conversaId) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();
  const [etapa, setEtapa] = useState(null);
  const subido = useRef(null);

  const mutation = useMutation({
    mutationFn: async ({ arquivo, legenda }) => {
      if (subido.current?.arquivo !== arquivo) {
        setEtapa(ETAPAS_DO_ENVIO.ARQUIVO);
        subido.current = { arquivo, resposta: await enviarArquivo(authApi, conversaId, arquivo) };
      }

      setEtapa(ETAPAS_DO_ENVIO.MENSAGEM);

      const { resposta } = subido.current;

      return enviarMensagemDeMidia(
        authApi,
        conversaId,
        mensagemDeMidia(resposta, { legenda, nome: arquivo.name }),
      );
    },
    onSuccess: () => {
      subido.current = null;

      return Promise.all([
        queryClient.invalidateQueries({ queryKey: inboxKeys.mensagens(conversaId) }),
        queryClient.invalidateQueries({ queryKey: inboxKeys.listas() }),
        queryClient.invalidateQueries({ queryKey: inboxKeys.rascunho(conversaId) }),
      ]);
    },
    onError: (erro) => travarJanelaFechada(queryClient, conversaId, erro),
    onSettled: () => setEtapa(null),
  });

  return { ...mutation, etapa };
}

/**
 * URL da mídia de uma mensagem, buscada só quando `ativo` (a bolha apareceu) e renovada antes de
 * expirar. 404/410 não são repetidos: o `error.status` vira "Arquivo indisponível".
 */
export function useMidiaDaMensagem(conversaId, mensagemId, ativo) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: inboxKeys.midia(conversaId, mensagemId),
    queryFn: ({ signal }) => obterMidia(authApi, conversaId, mensagemId, { signal }),
    enabled: Boolean(ativo && conversaId && mensagemId),
    retry: (tentativas, erro) =>
      !STATUS_MIDIA_INDISPONIVEL.includes(erro?.status) && tentativas < 2,
    refetchOnWindowFocus: false,
    staleTime: (consulta) =>
      esperaParaRenovar(consulta.state.data?.expiraEm, {
        margem: MARGEM_DA_URL_MS,
        minimo: ESPERA_MINIMA_DA_URL_MS,
      }) || 0,
    refetchInterval: (consulta) =>
      esperaParaRenovar(consulta.state.data?.expiraEm, {
        margem: MARGEM_DA_URL_MS,
        minimo: ESPERA_MINIMA_DA_URL_MS,
      }),
  });
}

/** "Lida" no WhatsApp do cliente ao abrir a conversa. Falha não aparece: é só um aviso. */
export function useMarcarComoLida() {
  const { authApi } = useAuth();

  return useMutation({
    mutationFn: (conversaId) => marcarComoLida(authApi, conversaId),
  });
}

/** Atribuições e transferências da conversa, para a linha do tempo. */
export function useHistorico(conversaId) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: inboxKeys.historico(conversaId),
    queryFn: ({ signal }) => listarHistorico(authApi, conversaId, { signal }),
    enabled: Boolean(conversaId),
  });
}

/** Usuários que podem receber a conversa; só busca com o diálogo aberto. */
export function useDestinos(habilitado) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: inboxKeys.destinos(),
    queryFn: ({ signal }) => listarDestinos(authApi, { signal }),
    enabled: habilitado,
  });
}

/** Relê cabeçalho, histórico e lista depois de mudar o responsável (ou de perder a corrida). */
function useRelerAposMudarDono(conversaId) {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: inboxKeys.cabecalho(conversaId) }),
      queryClient.invalidateQueries({ queryKey: inboxKeys.historico(conversaId) }),
      queryClient.invalidateQueries({ queryKey: inboxKeys.listas() }),
    ]);
}

/** "Atribuir a mim". No 409 (outra pessoa pegou antes) a tela relê quem é o responsável. */
export function useAtribuirAMim(conversaId) {
  const { authApi } = useAuth();
  const reler = useRelerAposMudarDono(conversaId);

  return useMutation({
    mutationFn: () => atribuirConversa(authApi, conversaId),
    onSettled: reler,
  });
}

/** Transfere para `paraUsuarioId` com nota opcional. */
export function useTransferir(conversaId) {
  const { authApi } = useAuth();
  const reler = useRelerAposMudarDono(conversaId);

  return useMutation({
    mutationFn: (corpo) => transferirConversa(authApi, conversaId, corpo),
    onSettled: reler,
  });
}

/**
 * Candidatas ao vínculo (S1-E06) para o texto da busca. Só consulta com o mínimo de caracteres;
 * o texto chega já com a espera (debounce) da tela.
 */
export function usePessoasParaVinculo(conversaId, busca) {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: inboxKeys.pessoasParaVinculo(conversaId, busca),
    queryFn: ({ signal }) => buscarPessoasParaVinculo(authApi, conversaId, { busca }, { signal }),
    enabled: Boolean(conversaId) && ehBuscaValida(busca),
  });
}

/**
 * Vincula a pessoa escolhida. Ao dar certo, relê a conversa (o cabeçalho passa a mostrar a
 * pessoa) e a lista. Um 409 (a conversa já tem outra pessoa) relê a conversa para mostrar isso.
 */
export function useVincularPessoa(conversaId) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (pessoaId) => vincularPessoa(authApi, conversaId, pessoaId),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: inboxKeys.conversa(conversaId) }),
        queryClient.invalidateQueries({ queryKey: inboxKeys.listas() }),
      ]),
    onError: (erro) => {
      if (erro?.status === HTTP_CONFLITO) {
        void queryClient.invalidateQueries({ queryKey: inboxKeys.conversa(conversaId) });
      }
    },
  });
}

/**
 * Etapas abertas do pipeline da oportunidade da linha (S1-E08). Os pipelines do CRM só são
 * lidos quando o menu abre (`ativo`): a lista não paga essa leitura por linha.
 *
 * @param {{ pipelineId: string } | null | undefined} venda
 * @param {boolean} ativo
 */
export function useEtapasDaVenda(venda, ativo) {
  const consulta = usePipelines({ enabled: ativo });

  return {
    etapas: etapasAbertasDoPipeline(consulta.data, venda),
    carregando: consulta.isPending && ativo,
    erro: consulta.error,
  };
}

/**
 * Troca a etapa da oportunidade pela própria rota do CRM (`PATCH /crm/oportunidades/:id/status`),
 * sem abrir a conversa. Otimista: a linha muda na hora e volta se o back recusar; no fim relê a
 * lista e o que o CRM mostra da pessoa (ficha, quadro e histórico).
 *
 * @param {string | null | undefined} pessoaId
 */
export function useTrocarEtapaDaVenda(pessoaId) {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ oportunidadeId, etapa }) =>
      mudarStatusDaOportunidade(authApi, oportunidadeId, { status: etapa.key }),
    onMutate: async ({ oportunidadeId, etapa }) => {
      await queryClient.cancelQueries({ queryKey: inboxKeys.listas() });

      const anteriores = queryClient.getQueriesData({ queryKey: inboxKeys.listas() });

      queryClient.setQueriesData({ queryKey: inboxKeys.listas() }, (dados) =>
        comEtapaTrocada(dados, oportunidadeId, etapa),
      );

      return { anteriores };
    },
    onError: (_erro, _variaveis, contexto) => {
      for (const [queryKey, dados] of contexto?.anteriores ?? []) {
        queryClient.setQueryData(queryKey, dados);
      }
    },
    onSettled: () => {
      const chaves = [inboxKeys.listas()];

      if (pessoaId) {
        chaves.push(
          crmKeys.oportunidades(pessoaId),
          crmKeys.lead(pessoaId),
          crmKeys.historico(pessoaId),
        );
      }

      chaves.push(crmKeys.leads());

      return Promise.all(chaves.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
    },
  });
}
