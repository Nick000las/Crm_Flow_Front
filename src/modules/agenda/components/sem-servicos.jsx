/**
 * @file "Nenhum serviço ativo" ao agendar: quem configura vai direto ao cadastro de serviços; os
 * demais leem a quem pedir.
 */
import { Link } from 'react-router-dom';

import { buttonVariants } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';

import { ABAS_DO_CADASTRO, ROTAS_AGENDA } from '../constants';
import { podeConfigurarAAgenda } from '../lib/acesso-do-cadastro';
import { TEXTOS_AGENDAMENTOS } from '../lib/agendamentos-textos';

const D = TEXTOS_AGENDAMENTOS.dialogo;

export function SemServicos() {
  const { user } = useAuth();
  const podeConfigurar = podeConfigurarAAgenda(user);

  return (
    <div className="grid justify-items-center gap-1 rounded-lg border border-dashed border-border-strong/70 px-3 py-6 text-center text-sm">
      <p className="font-medium">{D.semServicos}</p>
      <p className="max-w-sm text-xs text-muted-foreground">
        {podeConfigurar ? D.semServicosGestao : D.semServicosAjuda}
      </p>
      {podeConfigurar && (
        <Link
          className={buttonVariants({ size: 'sm', className: 'mt-2' })}
          to={`${ROTAS_AGENDA.CADASTRO}?aba=${ABAS_DO_CADASTRO.SERVICOS}`}
        >
          {D.cadastrarServico}
        </Link>
      )}
    </div>
  );
}
