/**
 * @file Filtro de lista guardado na URL: voltar e compartilhar o link mantêm a busca.
 */
import { useSearchParams } from 'react-router-dom';

/** @returns {[URLSearchParams, (mudancas: Record<string, string | number>) => void]} mudar volta à 1ª página */
export function useFiltroNaUrl() {
  const [params, setParams] = useSearchParams();

  function mudar(mudancas) {
    const proximo = new URLSearchParams(params);

    for (const [chave, valor] of Object.entries({ pagina: 1, ...mudancas })) {
      // O padrão fica fora da URL.
      if (valor && !(chave === 'pagina' && valor === 1)) {
        proximo.set(chave, String(valor));
      } else {
        proximo.delete(chave);
      }
    }

    setParams(proximo, { replace: true });
  }

  return [params, mudar];
}
