/**
 * @file Marca de mensagem ofensiva na bolha recebida (S2-G08, INB-10): ação "Marcar como
 * ofensiva"/"Desmarcar" e um aviso discreto. O texto da mensagem nunca é escondido.
 */
import { useState } from 'react';
import { Flag } from 'lucide-react';

import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';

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

  const acao = pode ? (
    <>
      <Button
        className="mr-auto"
        disabled={marcar.isPending}
        onClick={alternar}
        size="xs"
        title={marcada ? undefined : T.marcarAjuda}
        type="button"
        variant="ghost"
      >
        <Flag aria-hidden="true" />
        {marcada ? T.desmarcarOfensiva : T.marcarOfensiva}
      </Button>
      <StatusToast message={erro} onDismiss={() => setErro('')} />
    </>
  ) : null;

  const aviso = marcada ? (
    <p className="flex items-center gap-1 text-2xs font-medium text-destructive" data-ofensiva="">
      <Flag aria-hidden="true" className="size-3" />
      {T.avisoOfensiva}
    </p>
  ) : null;

  return { marcada, acao, aviso };
}
