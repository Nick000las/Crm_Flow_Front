/**
 * @file Hooks TanStack Query dos testes do bot (S2-A16): casos, situação (com acompanhamento da
 * execução em andamento), estimativa de custo, execução e publicação.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import {
  apagarCasoDeTeste,
  criarCasoDeTeste,
  definirCasoAtivo,
  definirCasoDeOuro,
  definirNumeroDeTeste,
  editarCasoDeTeste,
  executarCasosDeTeste,
  listarCasosDeOuro,
  listarCasosDeTeste,
  listarRespostasDoWhatsappDeTeste,
  obterAvaliacoesDosTestes,
  obterConferenciaDaConfiguracao,
  obterEstimativaDosTestes,
  obterNumeroDeTeste,
  obterSituacaoDosTestes,
  publicarBot,
  registrarAvaliacao,
  removerNumeroDeTeste,
} from '../api/testes-do-bot.api';
import { ATENDIMENTO_FEATURES, PAPEIS_GESTAO_BOT } from '../constants';
import { atendimentoKeys } from '../query-keys';

/** Intervalo de consulta enquanto uma execução roda em segundo plano. */
export const INTERVALO_DA_EXECUCAO_MS = 2000;

/**
 * Só o DONO, com a flag `atendimento.ia` (o mesmo portão do back). Também é o portão do 👍/👎 e
 * dos casos de ouro.
 */
export function usePodeUsarOsTestes() {
  const { user } = useAuth();

  return podeVer({ roles: PAPEIS_GESTAO_BOT, feature: ATENDIMENTO_FEATURES.IA }, user);
}

/** Última execução, histórico curto e publicações. Atualiza sozinho enquanto roda. */
export function useSituacaoDosTestes() {
  const { authApi } = useAuth();
  const habilitado = usePodeUsarOsTestes();

  return useQuery({
    queryKey: atendimentoKeys.testesDoBot(),
    queryFn: ({ signal }) => obterSituacaoDosTestes(authApi, { signal }),
    enabled: habilitado,
    refetchInterval: (consulta) =>
      consulta.state.data?.emAndamento ? INTERVALO_DA_EXECUCAO_MS : false,
  });
}

export function useCasosDeTeste() {
  const { authApi } = useAuth();
  const habilitado = usePodeUsarOsTestes();

  return useQuery({
    queryKey: atendimentoKeys.casosDeTeste(),
    queryFn: ({ signal }) => listarCasosDeTeste(authApi, { signal }),
    enabled: habilitado,
  });
}

/** O aviso de custo: lido só quando a pessoa vai rodar (`habilitado`). */
export function useEstimativaDosTestes(habilitado) {
  const { authApi } = useAuth();
  const permitido = usePodeUsarOsTestes();

  return useQuery({
    queryKey: atendimentoKeys.estimativaDosTestes(),
    queryFn: ({ signal }) => obterEstimativaDosTestes(authApi, { signal }),
    enabled: permitido && habilitado,
    staleTime: 0,
    gcTime: 0,
  });
}

/**
 * A conferência da configuração (S2-AJ10): lida a cada abertura do painel (sempre fresca, porque a
 * pessoa corrige em outra tela e volta). `habilitado` abre ou fecha a leitura.
 */
export function useConferenciaDaConfiguracao(habilitado) {
  const { authApi } = useAuth();
  const permitido = usePodeUsarOsTestes();

  return useQuery({
    queryKey: atendimentoKeys.conferenciaDaConfiguracao(),
    queryFn: ({ signal }) => obterConferenciaDaConfiguracao(authApi, { signal }),
    enabled: permitido && habilitado,
    staleTime: 0,
    gcTime: 0,
  });
}

/** Mudou um caso ou rodou: a lista, a situação e a estimativa ficam velhas. */
function useInvalidarTestes() {
  const queryClient = useQueryClient();

  return () => queryClient.invalidateQueries({ queryKey: atendimentoKeys.testesDoBotTodos() });
}

export function useCriarCaso() {
  const { authApi } = useAuth();
  const invalidar = useInvalidarTestes();

  return useMutation({
    mutationFn: (corpo) => criarCasoDeTeste(authApi, corpo),
    onSuccess: invalidar,
  });
}

/** `mutate({ id, corpo })`; `corpo` leva a `versao` lida. */
export function useEditarCaso() {
  const { authApi } = useAuth();
  const invalidar = useInvalidarTestes();

  return useMutation({
    mutationFn: ({ id, corpo }) => editarCasoDeTeste(authApi, id, corpo),
    onSuccess: invalidar,
  });
}

/** `mutate({ id, ativo })`. */
export function useDefinirCasoAtivo() {
  const { authApi } = useAuth();
  const invalidar = useInvalidarTestes();

  return useMutation({
    mutationFn: ({ id, ativo }) => definirCasoAtivo(authApi, id, ativo),
    onSuccess: invalidar,
  });
}

export function useApagarCaso() {
  const { authApi } = useAuth();
  const invalidar = useInvalidarTestes();

  return useMutation({
    mutationFn: (id) => apagarCasoDeTeste(authApi, id),
    onSuccess: invalidar,
  });
}

/** `mutate({ tipo })`: abre a execução; a situação passa a ser acompanhada pela consulta. */
export function useExecutarCasos() {
  const { authApi } = useAuth();
  const invalidar = useInvalidarTestes();

  return useMutation({
    mutationFn: (opcoes) => executarCasosDeTeste(authApi, opcoes),
    onSuccess: invalidar,
  });
}

/** `mutate({ execucaoId, confirmarAvisos, observacao })` (reprovado não publica, S2-AJ11). */
export function usePublicarBot() {
  const { authApi } = useAuth();
  const invalidar = useInvalidarTestes();

  return useMutation({
    mutationFn: (corpo) => publicarBot(authApi, corpo),
    onSuccess: invalidar,
  });
}

/** Os casos de ouro (do código) com o estado do tenant. */
export function useCasosDeOuro() {
  const { authApi } = useAuth();
  const habilitado = usePodeUsarOsTestes();

  return useQuery({
    queryKey: atendimentoKeys.casosDeOuro(),
    queryFn: ({ signal }) => listarCasosDeOuro(authApi, { signal }),
    enabled: habilitado,
  });
}

/** `mutate({ id, ativo, confirmaDesligar })`: desligar pede `confirmaDesligar: true`. */
export function useDefinirCasoDeOuro() {
  const { authApi } = useAuth();
  const invalidar = useInvalidarTestes();

  return useMutation({
    mutationFn: ({ id, ativo, confirmaDesligar }) =>
      definirCasoDeOuro(authApi, id, { ativo, confirmaDesligar }),
    onSuccess: invalidar,
  });
}

/** O resumo de aprovação e as avaliações mais recentes. */
export function useAvaliacoesDosTestes() {
  const { authApi } = useAuth();
  const habilitado = usePodeUsarOsTestes();

  return useQuery({
    queryKey: atendimentoKeys.avaliacoesDosTestes(),
    queryFn: ({ signal }) => obterAvaliacoesDosTestes(authApi, { signal }),
    enabled: habilitado,
  });
}

/** `mutate(corpo)` com o corpo de `corpoDaAvaliacao`. Só atualiza as avaliações. */
export function useRegistrarAvaliacao() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (corpo) => registrarAvaliacao(authApi, corpo),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: atendimentoKeys.avaliacoesDosTestes() }),
  });
}

/** Chave do número de teste e das respostas: dentro do prefixo dos testes, então invalida junto. */
const CHAVE_DO_WHATSAPP_DE_TESTE = [...atendimentoKeys.testesDoBotTodos(), 'whatsapp'];

/** O número de teste do dono (S2-A17). Só o dono, com a flag `atendimento.ia`. */
export function useNumeroDeTeste() {
  const { authApi } = useAuth();
  const habilitado = usePodeUsarOsTestes();

  return useQuery({
    queryKey: [...CHAVE_DO_WHATSAPP_DE_TESTE, 'numero'],
    queryFn: ({ signal }) => obterNumeroDeTeste(authApi, { signal }),
    enabled: habilitado,
  });
}

/** `mutate(numero)`: cadastra ou troca o número de teste (já normalizado). */
export function useDefinirNumeroDeTeste() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (numero) => definirNumeroDeTeste(authApi, numero),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [...CHAVE_DO_WHATSAPP_DE_TESTE, 'numero'] }),
  });
}

/** Tira o número de teste; as respostas antigas somem junto. */
export function useRemoverNumeroDeTeste() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => removerNumeroDeTeste(authApi),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE_DO_WHATSAPP_DE_TESTE }),
  });
}

/**
 * As respostas do bot no número de teste. `habilitado` liga a leitura só quando há número
 * cadastrado; atualiza a cada 5 s para a resposta aparecer sem recarregar.
 */
export function useRespostasDoWhatsappDeTeste(habilitado) {
  const { authApi } = useAuth();
  const permitido = usePodeUsarOsTestes();

  return useQuery({
    queryKey: [...CHAVE_DO_WHATSAPP_DE_TESTE, 'respostas'],
    queryFn: ({ signal }) => listarRespostasDoWhatsappDeTeste(authApi, { signal }),
    enabled: permitido && habilitado,
    refetchInterval: 5000,
  });
}
