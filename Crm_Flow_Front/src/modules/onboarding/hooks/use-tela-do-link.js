/**
 * @file A tela do `link` de um alvo do assistente (M8.4), ou `null` se ela não existe no front ou não
 * está liberada na conta. O back não confere isso.
 */
import { useAuth } from '@/hooks/useAuth';
import { modulosVisiveis, temPaginaVisivel } from '@/lib/modules-registry';
import { secoesVisiveis } from '@/modules/crm/lib/secoes-configuracoes';

import { telaDoLink } from '../lib/roteiro';

/** @param {string} link */
export function useTelaDoLink(link) {
  const { user } = useAuth();
  const modulos = modulosVisiveis(user);
  const secoes = temPaginaVisivel(modulos, ['crm', 'configuracoes']) ? secoesVisiveis(user) : [];

  return telaDoLink(link, modulos, secoes);
}
