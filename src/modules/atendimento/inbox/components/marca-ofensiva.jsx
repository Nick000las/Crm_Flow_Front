/**
 * @file Marca de mensagem ofensiva na bolha recebida (S2-G08, INB-10): ação "Marcar como
 * ofensiva"/"Desmarcar" e um aviso discreto. O texto da mensagem nunca é escondido.
 */
import { useState } from 'react';
import { Flag, MoreHorizontal } from 'lucide-react';

import { StatusToast } from '@/components/status-toast';
import { buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

import { useMarcarOfensiva } from '../hooks/use-moderacao';
import { estaMarcadaComoOfensiva, podeMarcarOfensiva } from '../lib/moderacao';
import { TEXTOS_MODERACAO as T } from '../lib/moderacao-textos';

/**
 * Estado, ação e aviso da marca. `acao` vai na linha da hora da bolha; `aviso` abaixo do texto.
 *
 * @param {{ mensagem: import('../api/inbox.api').Mensagem, conversaId: string }} props
 * @returns {{ marcada: boolean, acao: import('react').ReactNode, aviso: import('react').ReactNode }}
 */
export function useMarcaOfensiva({ mensagem, conversaId }) {
  const { user } = useAuth();
  const marcar = useMarcarOfensiva(conversaId, mensagem.id);
  const [local, setLocal] = useState(null);
  const [erro, setErro] = useState('');
  const marcada = estaMarcadaComoOfensiva(mensagem, local);
  const pode = podeMarcarOfensiva(mensagem, user?.role);

  function alternar() {
    marcar.mutate(!marcada, {
      onSuccess: (dados) => setLocal(dados.ofensiva),
      onError: () => setErro(T.erroOfensiva),
    });
  }

  // Ação rara: fica num menu, à vista ao passar o mouse, focar ou tocar.
  const acao = pode ? (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={T.maisAcoes}
          className={cn(
            buttonVariants({ variant: 'ghost', size: 'icon-xs' }),
            'mr-auto opacity-0 group-hover:opacity-100 focus-visible:opacity-100 data-popup-open:opacity-100 pointer-coarse:opacity-100',
          )}
          disabled={marcar.isPending}
        >
          <MoreHorizontal aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56 ring-border">
          <DropdownMenuItem onClick={alternar}>
            <Flag aria-hidden="true" />
            {marcada ? T.desmarcarOfensiva : T.marcarOfensiva}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <StatusToast message={erro} onDismiss={() => setErro('')} />
    </>
  ) : null;

  const aviso = marcada ? (
    <p
      // Só anima quando a pessoa acabou de marcar; a que já veio marcada entra com a lista.
      className={cn(
        'flex items-center gap-1 text-2xs font-medium text-destructive',
        local !== null && 'flow-aparece',
      )}
      data-ofensiva=""
    >
      <Flag aria-hidden="true" className="size-3" />
      {T.avisoOfensiva}
    </p>
  ) : null;

  return { marcada, acao, aviso };
}
