/**
 * @file O modelo da lista de negócios para a tabela, o esqueleto e a vazia. As colunas dependem dos
 * campos que a empresa ligou: até eles chegarem, valem as da última visita (só os nomes das colunas,
 * em `localStorage`, por empresa).
 */
import { useEffect, useMemo, useState } from 'react';

import { useAuth } from '@/hooks/useAuth';
import { lerPreferencia, salvarPreferencia } from '@/lib/preferencia-local';

import { modeloDosNegocios } from '../lib/modelos-de-tabela';
import { colunasDaLista, colunasLembradas } from '../lib/negocios-lista';

/**
 * @param {{
 *   campos?: { chave: string }[] | null,
 *   pontuacao?: boolean,
 *   fechados: boolean,
 * }} lista `campos`: vazio enquanto `/fields` ou a pontuação não chegam
 * @returns {import('@/lib/colunas-da-tabela').ModeloDaTabela}
 */
export function useModeloDosNegocios({ campos, pontuacao, fechados }) {
  const { user } = useAuth();
  const chave = `crm:colunas-negocios:${user?.tenantId ?? 'anonimo'}`;
  const [lembradas] = useState(() => lerPreferencia(chave));
  const modelo = useMemo(
    () =>
      modeloDosNegocios(
        campos
          ? colunasDaLista(campos, { pontuacao, status: fechados })
          : colunasLembradas(lembradas, { status: fechados }),
      ),
    [campos, pontuacao, fechados, lembradas],
  );

  useEffect(() => {
    if (campos) {
      salvarPreferencia(
        chave,
        modelo.colunas.map(({ id }) => id),
      );
    }
  }, [campos, chave, modelo]);

  return modelo;
}
