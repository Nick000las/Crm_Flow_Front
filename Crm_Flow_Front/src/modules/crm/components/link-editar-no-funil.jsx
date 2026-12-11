/**
 * @file Link "Editar no funil" (S2-010): abre o editor do funil em Configurações → Funis, o único
 * lugar que edita dias para esfriar e probabilidade das etapas. Outras telas só mostram o valor.
 */
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

import { buttonVariants } from '@/components/ui/button';

import { searchDoEditorDoFunil } from '../lib/inatividade';
import { TEXTOS_INATIVIDADE } from '../lib/inatividade-textos';
import { ROTAS_CRM } from '../rotas';

/**
 * @param {{
 *   pipelineId?: string | null,
 *   nomeDoFunil?: string,
 *   size?: 'xs' | 'sm' | 'default',
 * }} props `nomeDoFunil` entra no nome acessível quando a tela tem mais de um funil
 */
export function LinkEditarNoFunil({ pipelineId, nomeDoFunil, size = 'sm' }) {
  const destino = {
    pathname: ROTAS_CRM.secaoDeConfiguracao('pipelines'),
    search: searchDoEditorDoFunil(pipelineId),
  };

  return (
    <Link
      aria-label={
        nomeDoFunil
          ? `${TEXTOS_INATIVIDADE.editarNoFunil} ${nomeDoFunil}`
          : TEXTOS_INATIVIDADE.editarNoFunil
      }
      className={buttonVariants({ size, variant: 'outline' })}
      to={destino}
    >
      {TEXTOS_INATIVIDADE.editarNoFunil}
      <ArrowRight aria-hidden="true" className="size-3.5" />
    </Link>
  );
}
