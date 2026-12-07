/**
 * @file Rascunho de um bloco do horário: valor em edição, comparação com o salvo, gravação e foco
 * no campo certo depois de adicionar, remover ou errar.
 */
import { useEffect, useRef, useState } from 'react';

/**
 * @param {{
 *   inicial: object[],
 *   paraEditar: (dados: object[]) => object[],
 *   paraGravar: (valor: object[]) => object[],
 *   mutacao: import('@tanstack/react-query').UseMutationResult,
 *   parte: 'semana' | 'feriados',
 *   onSujoChange: (sujo: boolean) => void,
 *   onSalvo: () => void,
 * }} opcoes
 */
export function useRascunhoEmLista({
  inicial,
  paraEditar,
  paraGravar,
  mutacao,
  parte,
  onSujoChange,
  onSalvo,
}) {
  const [valor, setValor] = useState(() => paraEditar(inicial));
  const [salvo, setSalvo] = useState(() => JSON.stringify(paraGravar(valor)));
  const [mostrarErros, setMostrarErros] = useState(false);
  const focoPendente = useRef(null);
  const sujo = JSON.stringify(paraGravar(valor)) !== salvo;

  useEffect(() => {
    onSujoChange(sujo);
  }, [sujo, onSujoChange]);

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

  return { valor, sujo, mostrarErros, setMostrarErros, alterar, descartar, gravar };
}
