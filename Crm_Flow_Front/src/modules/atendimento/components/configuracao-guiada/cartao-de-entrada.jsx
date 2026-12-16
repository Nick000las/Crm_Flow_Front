/**
 * @file Card de entrada da configuração guiada (S2-G10) para o Dashboard: aparece só para o DONO,
 * com a flag `atendimento.ia`, quando o bot já foi lido e nenhum canal responde.
 */
import { Rocket } from 'lucide-react';
import { Link } from 'react-router-dom';

import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

import { ROTAS_ATENDIMENTO } from '../../constants';
import { useConfiguracaoBot } from '../../hooks/use-bot';
import { deveOferecerConfiguracaoGuiada } from '../../lib/configuracao-guiada';
import { TEXTOS_GUIADA as T } from '../../lib/configuracao-guiada-textos';

export function CartaoConfiguracaoGuiada() {
  const { data } = useConfiguracaoBot();

  if (!deveOferecerConfiguracaoGuiada(data)) {
    return null;
  }

  return (
    <Card
      aria-labelledby="cartao-guiada-titulo"
      className="flex flex-wrap items-center justify-between gap-4 p-5"
      layout="plain"
      role="region"
    >
      <div className="flex min-w-0 items-start gap-3">
        <Rocket aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
        <div className="grid gap-0.5">
          <h2 className="text-sm font-semibold text-foreground" id="cartao-guiada-titulo">
            {T.card.titulo}
          </h2>
          <p className="text-sm text-muted-foreground">{T.card.texto}</p>
        </div>
      </div>
      <Link className={buttonVariants({ size: 'sm' })} to={ROTAS_ATENDIMENTO.CONFIGURACAO_GUIADA}>
        {T.card.acao}
      </Link>
    </Card>
  );
}
