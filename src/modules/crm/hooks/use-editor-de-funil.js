/**
 * @file Abre e fecha o editor de funil pela URL (`?editar=funil`): abrir empilha uma entrada no
 * histórico, então o botão voltar do navegador fecha o editor e o quadro (ou a seção) continua
 * onde estava, com busca, filtro e `?pipeline=` intactos.
 */
import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { editorAbertoNaUrl, searchComEditor, searchSemEditor } from '../lib/funil-editor';
import { searchDoEditorDoFunil } from '../lib/inatividade';

const MARCA_DE_ABERTURA = 'editorDeFunilAberto';

export function useEditorDeFunil() {
  const { pathname, search, state } = useLocation();
  const navigate = useNavigate();
  const aberto = editorAbertoNaUrl(search);

  const abrir = useCallback(
    () =>
      navigate(
        { pathname, search: searchComEditor(search) },
        { state: { ...state, [MARCA_DE_ABERTURA]: true } },
      ),
    [navigate, pathname, search, state],
  );

  /** Na lista de funis: escolhe o funil e abre o editor dele. */
  const abrirFunil = useCallback(
    (pipelineId) =>
      navigate(
        { pathname, search: searchDoEditorDoFunil(pipelineId) },
        { state: { ...state, [MARCA_DE_ABERTURA]: true } },
      ),
    [navigate, pathname, state],
  );

  // Aberto por aqui: desfaz a entrada que empilhamos. Aberto por link direto: não há para onde
  // voltar dentro do app, então troca a URL no lugar.
  const fechar = useCallback(() => {
    if (state?.[MARCA_DE_ABERTURA]) {
      navigate(-1);

      return;
    }

    navigate({ pathname, search: searchSemEditor(search) }, { replace: true, state });
  }, [navigate, pathname, search, state]);

  return { aberto, abrir, abrirFunil, fechar };
}
