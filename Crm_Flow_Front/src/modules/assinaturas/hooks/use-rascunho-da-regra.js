/**
 * @file Grava o rascunho de uma regra das assinaturas; quem ativa é a prévia.
 */
import { criarRegra, salvarRascunho } from '@/modules/regras/api/regras.api';
import { useMutacaoDeRegra } from '@/modules/regras/hooks/use-regras';

/**
 * Cria a regra na primeira vez; depois, muda o rascunho. A variável são os `dados`.
 *
 * @param {{ id: string } | undefined} regra @param {string} tipo @param {string} nome
 */
export function useRascunhoDaRegra(regra, tipo, nome) {
  return useMutacaoDeRegra((api, dados) =>
    regra ? salvarRascunho(api, regra.id, { dados }) : criarRegra(api, { tipo, nome, dados }),
  );
}
