/**
 * @file O modelo da tabela de leads para a lista, o esqueleto e a vazia. Guarda só as larguras da
 * última visita (`localStorage`, por empresa) para o esqueleto nascer com as colunas certas antes de
 * os campos chegarem.
 */
import { useEffect, useMemo, useState } from 'react';

import { useAuth } from '@/hooks/useAuth';
import { lerPreferencia, salvarPreferencia } from '@/lib/preferencia-local';

import { larguraDosCampos, modeloDosLeads, modeloLembrado } from '../lib/modelo-dos-leads';

/**
 * @param {{
 *   prontas: boolean,
 *   colunas: import('../lib/colunas').Coluna[],
 *   identificador: import('../lib/layout').ItemLayout | null,
 *   comSelecao: boolean,
 *   lixeira: boolean,
 * }} lista `prontas`: os campos e o layout já chegaram
 * @returns {import('@/lib/colunas-da-tabela').ModeloDaTabela}
 */
export function useModeloDosLeads({ prontas, colunas, identificador, comSelecao, lixeira }) {
  const { user } = useAuth();
  const chave = `crm:larguras:${user?.tenantId ?? 'anonimo'}`;
  const [lembradas] = useState(() => lerPreferencia(chave));
  const modelo = useMemo(
    () =>
      prontas
        ? modeloDosLeads({ colunas, identificador, comSelecao, lixeira })
        : modeloLembrado(lembradas, { comSelecao, lixeira }),
    [prontas, colunas, identificador, comSelecao, lixeira, lembradas],
  );

  useEffect(() => {
    if (prontas) {
      salvarPreferencia(chave, larguraDosCampos(modelo));
    }
  }, [prontas, chave, modelo]);

  return modelo;
}
