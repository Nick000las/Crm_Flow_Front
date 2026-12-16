/**
 * @file Hooks TanStack Query das respostas rápidas (S2-G03, INB-05): o catálogo da empresa, a
 * gestão pelo DONO e o "/" do compositor (sugestões, destaque por teclado e texto já preenchido
 * com os dados do contato).
 */
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import {
  apagarRespostaRapida,
  criarRespostaRapida,
  editarRespostaRapida,
  listarRespostasRapidas,
} from '../api/respostas-rapidas.api';
import {
  consultaDoComando,
  contextoDasVariaveis,
  filtrarRespostas,
  moverIndice,
  preencherVariaveis,
} from '../lib/respostas-rapidas';
import { inboxKeys } from '../query-keys';
import { useConversa, usePodeUsarInbox } from './use-inbox';

/**
 * O catálogo. O back responde `{ itens, limite }`; outra forma (rota ainda não publicada) vira
 * catálogo vazio e o "/" simplesmente não sugere nada.
 *
 * @param {{ incluirDesativadas?: boolean, habilitado?: boolean }} [opcoes]
 */
export function useRespostasRapidas({ incluirDesativadas = false, habilitado = true } = {}) {
  const { authApi } = useAuth();
  const podeUsarInbox = usePodeUsarInbox();

  return useQuery({
    queryKey: inboxKeys.respostasRapidas(incluirDesativadas),
    queryFn: async ({ signal }) => {
      const resposta = await listarRespostasRapidas(authApi, { incluirDesativadas }, { signal });

      return Array.isArray(resposta?.itens) ? resposta : { itens: [], limite: 0 };
    },
    enabled: podeUsarInbox && habilitado,
  });
}

function useRecarregarRespostas() {
  const queryClient = useQueryClient();

  return () => queryClient.invalidateQueries({ queryKey: inboxKeys.respostasRapidasTodas() });
}

/** Criar (só o DONO). `mutate({ atalho, titulo, texto })`. */
export function useCriarRespostaRapida() {
  const { authApi } = useAuth();
  const recarregar = useRecarregarRespostas();

  return useMutation({
    mutationFn: (corpo) => criarRespostaRapida(authApi, corpo),
    onSuccess: recarregar,
  });
}

/** Editar, desativar ou reativar (só o DONO). `mutate({ id, parcial })`. */
export function useEditarRespostaRapida() {
  const { authApi } = useAuth();
  const recarregar = useRecarregarRespostas();

  return useMutation({
    mutationFn: ({ id, parcial }) => editarRespostaRapida(authApi, id, parcial),
    onSuccess: recarregar,
  });
}

/** Apagar (só o DONO). `mutate(id)`. */
export function useApagarRespostaRapida() {
  const { authApi } = useAuth();
  const recarregar = useRecarregarRespostas();

  return useMutation({
    mutationFn: (id) => apagarRespostaRapida(authApi, id),
    onSuccess: recarregar,
  });
}

/**
 * O "/" do campo de resposta: com o texto sendo só `/algo`, abre a lista de sugestões; setas
 * movem, Enter ou Tab escolhem, Esc fecha. Escolher põe o texto da resposta, com as variáveis do
 * contato trocadas, no campo, para a pessoa revisar antes de enviar. Nada é enviado aqui.
 *
 * @param {{ conversaId: string, texto: string, onTexto: (texto: string) => void, ativo?: boolean }} props
 */
export function useRespostasRapidasNoCampo({ conversaId, texto, onTexto, ativo = true }) {
  const { user } = useAuth();
  const conversa = useConversa(conversaId).data;
  const consulta = ativo ? consultaDoComando(texto) : null;
  const catalogo = useRespostasRapidas({ habilitado: consulta !== null });
  const [destaque, setDestaque] = useState(0);
  const [fechadaEm, setFechadaEm] = useState(null);
  const itens = useMemo(
    () => (consulta === null ? [] : filtrarRespostas(catalogo.data?.itens ?? [], consulta)),
    [catalogo.data, consulta],
  );
  // Esc fecha a lista até a pessoa mudar o texto.
  const aberta = consulta !== null && fechadaEm !== texto;
  const indice = Math.min(destaque, Math.max(itens.length - 1, 0));
  const listaId = `respostas-rapidas-${conversaId}`;

  function escolher(resposta) {
    onTexto(preencherVariaveis(resposta.texto, contextoDasVariaveis(conversa, user)));
    setDestaque(0);
  }

  /** @param {import('react').KeyboardEvent} evento */
  function aoTeclar(evento) {
    if (!aberta || evento.nativeEvent?.isComposing) {
      return;
    }

    const comModificador = evento.metaKey || evento.ctrlKey || evento.altKey || evento.shiftKey;

    if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
      evento.preventDefault();
      setDestaque(moverIndice(indice, itens.length, evento.key === 'ArrowDown' ? 1 : -1));
    } else if ((evento.key === 'Enter' || evento.key === 'Tab') && !comModificador) {
      if (itens[indice]) {
        evento.preventDefault();
        escolher(itens[indice]);
      }
    } else if (evento.key === 'Escape') {
      evento.preventDefault();
      setFechadaEm(texto);
    }
  }

  return {
    aberta,
    consulta: consulta ?? '',
    itens,
    indice,
    listaId,
    carregando: catalogo.isPending && consulta !== null,
    erro: catalogo.error,
    catalogoVazio: Boolean(catalogo.data) && catalogo.data.itens.length === 0,
    escolher,
    aoTeclar,
    /** Atributos de combobox para o campo de texto. */
    ariaDoCampo: {
      role: 'combobox',
      'aria-autocomplete': 'list',
      'aria-expanded': aberta,
      'aria-controls': aberta ? listaId : undefined,
      'aria-activedescendant': aberta && itens[indice] ? `${listaId}-${indice}` : undefined,
    },
  };
}
