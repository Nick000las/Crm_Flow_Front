/**
 * @file Card de entrada da configuração guiada (S2-G10) para o Dashboard: aparece só para o DONO,
 * com a flag `atendimento.ia`, quando o bot já foi lido e nenhum canal responde.
 */
import { useEffect } from 'react';
import { Rocket } from 'lucide-react';
import { Link } from 'react-router-dom';

import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

import { ROTAS_ATENDIMENTO } from '../../constants';
import { useConfiguracaoBot } from '../../hooks/use-bot';
import { deveOferecerConfiguracaoGuiada } from '../../lib/configuracao-guiada';
import { TEXTOS_GUIADA as T } from '../../lib/configuracao-guiada-textos';

/** @param {{ oculto?: boolean }} props `oculto`: só ocupa o lugar, com a mesma altura. */
function Cartao({ oculto = false }) {
  return (
    <Card
      aria-labelledby="cartao-guiada-titulo"
      className={cn('flex flex-wrap items-center justify-between gap-4 p-5', oculto && 'invisible')}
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

const CHAVE_LOCAL = 'flow-crm:oferta-guiada';

/** O que se viu da última vez neste aparelho; sem registro, reserva o lugar. */
const ofereceuDaUltimaVez = (escopo) => {
  try {
    return window.localStorage.getItem(`${CHAVE_LOCAL}:${escopo}`) !== 'nao';
  } catch {
    return true;
  }
};

export function CartaoConfiguracaoGuiada() {
  const { user } = useAuth();
  const { data, isLoading } = useConfiguracaoBot();
  const escopo = user?.tenantId ?? 'global';
  const oferecer = deveOferecerConfiguracaoGuiada(data);

  useEffect(() => {
    if (!data) {
      return;
    }

    try {
      window.localStorage.setItem(`${CHAVE_LOCAL}:${escopo}`, oferecer ? 'sim' : 'nao');
    } catch {
      // Sem armazenamento, o lugar é reservado de novo na próxima vez.
    }
  }, [data, escopo, oferecer]);

  // A resposta chega depois da tela: o lugar fica guardado para nada descer.
  if (isLoading && ofereceuDaUltimaVez(escopo)) {
    return (
      <div aria-hidden="true" className="relative">
        <Cartao oculto />
        {/* O esqueleto é `relative` por causa do brilho: quem cobre o lugar é a caixa em volta. */}
        <div className="absolute inset-0">
          <Skeleton className="size-full rounded-xl" />
        </div>
      </div>
    );
  }

  return oferecer ? <Cartao /> : null;
}
