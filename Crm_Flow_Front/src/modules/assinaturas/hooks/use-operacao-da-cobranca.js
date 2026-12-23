/**
 * @file O formulário de uma operação na cobrança (M9.6): valores, erros da tela e da API, e o pedido.
 */
import { useState } from 'react';

import { operarCobranca } from '../api/assinaturas.api';
import { erroPorCampo } from '../lib/assinaturas';
import { useAcaoDaAssinatura } from './use-assinaturas';

/**
 * @template V
 * @param {{ assinaturaId: string, cobrancaId: string, iniciais: V,
 *   operacao: import('../lib/operacoes').Operacao,
 *   ler: (valores: V) => { corpo?: any, erros?: Record<string, string> } }} operacao
 */
export function useOperacaoDaCobranca({ assinaturaId, cobrancaId, operacao, iniciais, ler }) {
  const [valores, setValores] = useState(iniciais);
  const [erros, setErros] = useState({});
  const gravacao = useAcaoDaAssinatura(assinaturaId, operarCobranca);

  return {
    valores,
    mudar(parcial) {
      setValores((atuais) => ({ ...atuais, ...parcial }));
      setErros({});
      gravacao.reset();
    },
    erro: erroPorCampo(erros, gravacao.error),
    /** O que `FormularioEmDialogo` pede. */
    formulario: {
      gravacao,
      onErros: setErros,
      ler() {
        const { corpo, erros: daTela } = ler(valores);

        return daTela ? { erros: daTela } : { corpo: { cobrancaId, operacao, corpo } };
      },
    },
  };
}
