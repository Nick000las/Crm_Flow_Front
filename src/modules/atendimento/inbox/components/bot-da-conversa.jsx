/**
 * @file Faixa do bot na conversa aberta (S1-D07, TRA-06, TRA-07, TRA-13): diz se o bot está
 * ativo ou calado (e por quê), quem responde a conversa com o motivo (S2-AJ04, separado da etapa
 * do funil, que fica no painel do negócio) e oferece "Devolver ao bot" e "Pausar bot" com prazo.
 * Some com o bot desligado ou a conversa encerrada. O back confere papel e visibilidade de novo.
 */
import { useState } from 'react';
import { Bot, BotOff, ChevronDown, Pause, Undo2 } from 'lucide-react';

import { Presenca } from '@/components/motion/presenca';
import { Recolhivel } from '@/components/motion/recolhivel';
import { StatusToast } from '@/components/status-toast';
import { TextoCortado } from '@/components/texto-cortado';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

import { PAPEIS_QUE_MUDAM_O_BOT, PRAZOS_DA_PAUSA_MIN } from '../bot-na-conversa-constants';
import { useBotDaConversa, useDevolverAoBot, usePausarBot } from '../hooks/use-bot-na-conversa';
import {
  mostrarFaixaDoBot,
  rotuloDoPrazo,
  textoDeQuemResponde,
  textoDoBot,
} from '../lib/bot-na-conversa';
import { TEXTOS_BOT_NA_CONVERSA as T } from '../lib/bot-na-conversa-textos';

/** A mensagem do erro da API, ou o texto padrão da ação. */
const mensagemDoErro = (erro, padrao) => (erro?.message ? `${padrao} ${erro.message}` : padrao);

/**
 * @param {{ conversaId: string }} props
 */
export function BotDaConversa({ conversaId }) {
  const { user } = useAuth();
  const { data: bot } = useBotDaConversa(conversaId);
  const devolver = useDevolverAoBot(conversaId);
  const pausar = usePausarBot(conversaId);
  const [aviso, setAviso] = useState('');

  const visivel = mostrarFaixaDoBot(bot);
  const podeMudar = PAPEIS_QUE_MUDAM_O_BOT.includes(user?.role);
  const Icone = bot?.calado ? BotOff : Bot;
  const ocupado = devolver.isPending || pausar.isPending;
  const quemResponde = visivel ? textoDeQuemResponde(bot) : null;

  function aoDevolver() {
    devolver.mutate(undefined, {
      onSuccess: () => setAviso(T.devolvido),
      onError: (erro) => setAviso(mensagemDoErro(erro, T.erroDevolver)),
    });
  }

  function aoPausar(minutos) {
    pausar.mutate(minutos, {
      onSuccess: () => setAviso(T.pausado),
      onError: (erro) => setAviso(mensagemDoErro(erro, T.erroPausar)),
    });
  }

  const faixa = visivel && (
    <div
      aria-label={T.regiao}
      className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-border px-3 py-1.5"
      data-bot-calado={bot.calado ? bot.motivo : undefined}
      data-bot-da-conversa=""
      role="region"
    >
      <Icone
        aria-hidden="true"
        className={cn(
          'size-4 shrink-0 transition-colors duration-(--motion-duration-fast)',
          bot.calado ? 'text-warning' : 'text-primary',
        )}
      />
      <TextoCortado
        as="p"
        aria-live="polite"
        className="min-w-0 flex-1 truncate text-xs text-muted-foreground"
      >
        {textoDoBot(bot)}
      </TextoCortado>
      <Recolhivel aberto={Boolean(quemResponde)} className="order-last min-w-0 basis-full">
        {quemResponde && (
          <TextoCortado
            as="p"
            className="truncate text-xs text-muted-foreground"
            data-quem-responde={bot.quemResponde.regraAplicada}
          >
            {quemResponde}
          </TextoCortado>
        )}
      </Recolhivel>
      {podeMudar && (
        <div className="flex shrink-0 items-center gap-1 empty:hidden @max-md:basis-full @max-md:pl-6">
          <Presenca visivel={bot.podeDevolver} deslocar={false}>
            <Button
              disabled={pausar.isPending}
              loading={devolver.isPending}
              loadingText={T.devolvendo}
              onClick={aoDevolver}
              size="xs"
              type="button"
              variant="outline"
            >
              <Undo2 aria-hidden="true" data-icon="inline-start" />
              {T.devolver}
            </Button>
          </Presenca>
          <Presenca visivel={bot.podePausar} deslocar={false}>
            <DropdownMenu>
              <DropdownMenuTrigger
                className={buttonVariants({ variant: 'ghost', size: 'xs' })}
                disabled={ocupado}
              >
                <Pause aria-hidden="true" data-icon="inline-start" />
                {pausar.isPending ? T.pausando : bot.pausa ? T.mudarPausa : T.pausar}
                <ChevronDown aria-hidden="true" data-icon="inline-end" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44 ring-border">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>{T.prazosDaPausa}</DropdownMenuLabel>
                  {PRAZOS_DA_PAUSA_MIN.map((minutos) => (
                    <DropdownMenuItem key={minutos} onClick={() => aoPausar(minutos)}>
                      {rotuloDoPrazo(minutos)}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </Presenca>
        </div>
      )}
    </div>
  );

  return (
    <>
      <Recolhivel aberto={visivel} className="@container shrink-0">
        {faixa}
      </Recolhivel>
      {/* Fora do painel: o aviso é flutuante e o recorte do painel o cortaria. */}
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </>
  );
}
