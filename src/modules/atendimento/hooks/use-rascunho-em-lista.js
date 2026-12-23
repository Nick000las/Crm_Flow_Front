/**
 * @file Rascunho de um bloco do horário: valor em edição, comparação com o salvo, gravação e foco
 * no campo certo depois de adicionar, remover ou errar.
 */
import { useEffect, useRef, useState } from 'react';

import { useRascunhoDaSecao } from './use-rascunho-da-secao';

/**
 * @param {{
 *   inicial: object[],
 *   paraEditar: (dados: object[]) => object[],
 *   paraGravar: (valor: object[]) => object[],
 *   mutacao: import('@tanstack/react-query').UseMutationResult,
 *   parte: 'semana' | 'feriados',
 *   conferir: (valor: object[]) => boolean,
 *   onSalvo: () => void,
 * }} opcoes `conferir` valida antes de gravar: com erro, mostra e foca o campo e devolve `false`.
 */
export function useRascunhoEmLista({
  inicial,
  paraEditar,
  paraGravar,
  mutacao,
  parte,
  conferir,
  onSalvo,
}) {
  const [valor, setValor] = useState(() => paraEditar(inicial));
  const [salvo, setSalvo] = useState(() => JSON.stringify(paraGravar(valor)));
  const [mostrarErros, setMostrarErros] = useState(false);
  const focoPendente = useRef(null);
  const sujo = JSON.stringify(paraGravar(valor)) !== salvo;

  useEffect(() => {
    if (focoPendente.current) {
      document.getElementById(focoPendente.current)?.focus();
      focoPendente.current = null;
    }
  }, [valor]);

  function alterar(proximo, idParaFocar = null) {
    focoPendente.current = idParaFocar;
    setValor(proximo);

    if (mutacao.error) {
      mutacao.reset();
    }
  }

  function descartar() {
    alterar(paraEditar(JSON.parse(salvo)));
    setMostrarErros(false);
  }

  function gravar() {
    if (!conferir(valor)) {
      setMostrarErros(true);

      return;
    }

    mutacao.mutate(paraGravar(valor), {
      onSuccess: (dados) => {
        const gravado = paraEditar(dados[parte]);

        setValor(gravado);
        setSalvo(JSON.stringify(paraGravar(gravado)));
        setMostrarErros(false);
        onSalvo();
      },
    });
  }

  useRascunhoDaSecao({ sujo, salvando: mutacao.isPending, salvar: gravar, descartar });

  return { valor, mostrarErros, alterar, gravar };
}
