/**
 * @file Estado do formulário de uma etapa: valores, erros locais e do servidor por campo.
 */
import { useState } from 'react';

import { semChave } from '@/lib/objetos';
import { getFieldError } from '@/services/api';

import { valoresDaEtapa } from '../../lib/etapas-funil';

/** Campo do formulário → chave que o back usa em `fields`. */
const CAMPO_DO_SERVIDOR = Object.freeze({
  label: 'label',
  color: 'color',
  probabilidadePadrao: 'probabilidadePadrao',
  staleDays: 'staleDays',
  textoPublico: 'textoPublico',
});

/**
 * @param {import('../../lib/etapas-funil').Etapa | null} etapa ausente = criando
 * @param {{ error: unknown, reset: () => void }} mutacao
 */
export function useFormEtapa(etapa, mutacao) {
  const [valores, setValores] = useState(() => valoresDaEtapa(etapa));
  const [errosCliente, setErrosCliente] = useState({});

  const erroDe = (campo) =>
    errosCliente[campo] ?? (mutacao.error ? getFieldError(mutacao.error, campo) : null);
  const erroSemCampo =
    Boolean(mutacao.error) &&
    !Object.values(CAMPO_DO_SERVIDOR).some((campo) => getFieldError(mutacao.error, campo));

  // `probabilidade` e `dias` do form são `probabilidadePadrao` e `staleDays` no erro.
  const chaveDeErro = (campo) =>
    ({ probabilidade: 'probabilidadePadrao', dias: 'staleDays' })[campo] ?? campo;

  function alterar(campo, valor) {
    setValores((atuais) => ({ ...atuais, [campo]: valor }));
    setErrosCliente((atuais) => semChave(atuais, chaveDeErro(campo)));

    if (mutacao.error) {
      mutacao.reset();
    }
  }

  return { valores, alterar, erroDe, erroSemCampo, setErrosCliente };
}
