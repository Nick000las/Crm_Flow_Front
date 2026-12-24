/**
 * @file Card de entrada da configuração guiada (S2-G10): no Dashboard, em Conversas (numa faixa que dá
 * para dispensar) e na aba Início. Aparece só para o DONO, com a flag `atendimento.ia`, quando o bot já
 * foi lido e nenhum canal responde.
 */
import { useEffect, useState } from 'react';
import { Rocket, X } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Recolhivel } from '@/components/motion/recolhivel';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { lerPreferencia, salvarPreferencia } from '@/lib/preferencia-local';
import { cn } from '@/lib/utils';

import { ROTAS_ATENDIMENTO } from '../../constants';
import { useConfiguracaoBot } from '../../hooks/use-bot';
import { deveOferecerConfiguracaoGuiada } from '../../lib/configuracao-guiada';
import { TEXTOS_GUIADA as T } from '../../lib/configuracao-guiada-textos';

/** @param {{ oculto?: boolean }} props `oculto`: só ocupa o lugar, com a mesma altura. */
export function ConviteDaGuiada({ oculto = false }) {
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
        <ConviteDaGuiada oculto />
        {/* O esqueleto é `relative` por causa do brilho: quem cobre o lugar é a caixa em volta. */}
        <div className="absolute inset-0">
          <Skeleton className="size-full rounded-xl" />
        </div>
      </div>
    );
  }

  return oferecer ? <ConviteDaGuiada /> : null;
}

const OFERECIDO = 'oferecido';
const DISPENSADO = 'dispensado';

const chaveDoConvite = (user) =>
  `flow-crm:convite-guiada-conversas:${user?.tenantId ?? 'global'}:${user?.id ?? ''}`;

/**
 * Conversas: uma linha só, acima da caixa, que a pessoa pode dispensar (há quem atenda sem bot). Só
 * reserva o lugar enquanto carrega se já foi oferecida neste aparelho.
 *
 * @param {{ className?: string }} props
 */
export function FaixaConfiguracaoGuiada({ className }) {
  const { user } = useAuth();
  const { data, isLoading } = useConfiguracaoBot();
  const chave = chaveDoConvite(user);
  const [visto, setVisto] = useState(() => lerPreferencia(chave));
  const oferecer = deveOferecerConfiguracaoGuiada(data);

  useEffect(() => {
    if (data && visto !== DISPENSADO) {
      salvarPreferencia(chave, oferecer ? OFERECIDO : null);
    }
  }, [chave, data, oferecer, visto]);

  const aberta = visto !== DISPENSADO && (oferecer || (isLoading && visto === OFERECIDO));

  return (
    <Recolhivel aberto={aberta} className={className} data-convite-da-guiada="">
      <div className="pb-3">
        <Card
          aria-label={T.card.titulo}
          className={cn('flex items-center gap-3 px-3.5 py-2', !oferecer && 'invisible')}
          layout="plain"
          role="region"
        >
          <Rocket aria-hidden="true" className="size-4 shrink-0 text-primary max-sm:hidden" />
          <p className="min-w-0 flex-1 text-sm font-medium">{T.card.titulo}</p>
          <Link
            className={buttonVariants({ size: 'sm', variant: 'outline' })}
            to={ROTAS_ATENDIMENTO.CONFIGURACAO_GUIADA}
          >
            {T.card.acaoCurta}
          </Link>
          <Button
            aria-label={T.card.dispensar}
            onClick={() => {
              salvarPreferencia(chave, DISPENSADO);
              setVisto(DISPENSADO);
            }}
            size="icon-sm"
            variant="ghost"
          >
            <X aria-hidden="true" />
          </Button>
        </Card>
      </div>
    </Recolhivel>
  );
}
