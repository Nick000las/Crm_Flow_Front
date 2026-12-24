/**
 * @file Bloco "Resumo da conversa" no painel lateral (S2-G02): o atendente pede e a IA resume as
 * últimas mensagens. Sob demanda (cada pedido gasta IA), só para DONO e OPERADOR, e não grava
 * na ficha da pessoa. IA barrada ou com falha mostra a frase que explica.
 */
import { useId } from 'react';
import { ScrollText } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';

import { useResumirConversa } from '../hooks/use-copiloto';
import { podeUsarCopiloto, textoDoMotivo } from '../lib/copiloto';
import { TEXTOS_COPILOTO } from '../lib/copiloto-textos';

const T = TEXTOS_COPILOTO.resumo;

/** @param {{ conversa: { id: string } }} props */
export function ResumoSobDemanda({ conversa }) {
  const { user } = useAuth();
  const tituloId = useId();
  const resumir = useResumirConversa(conversa.id);

  if (!podeUsarCopiloto(user?.role)) {
    return null;
  }

  const resposta = resumir.data;
  const linhas = resposta?.disponivel ? resposta.resumo.split('\n') : [];

  return (
    <section
      aria-labelledby={tituloId}
      className="flex min-w-0 flex-col gap-2"
      data-painel-bloco="resumo-da-conversa"
    >
      <h3
        className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase"
        id={tituloId}
      >
        <ScrollText aria-hidden="true" className="size-3.5" />
        {T.titulo}
      </h3>
      <Button
        className="w-fit"
        loading={resumir.isPending}
        loadingText={T.resumindo}
        onClick={() => resumir.mutate()}
        size="xs"
        type="button"
        variant="outline"
      >
        {resposta?.disponivel ? T.atualizar : T.botao}
      </Button>
      <div aria-live="polite" className="empty:hidden" role="status">
        {resumir.error && <ApiErrorAlert error={resumir.error} title={TEXTOS_COPILOTO.erro} />}
        {resposta && !resposta.disponivel && (
          <p className="flow-aparece text-xs text-muted-foreground">{textoDoMotivo(resposta)}</p>
        )}
        <Recolhivel aberto={Boolean(resposta?.disponivel)}>
          {resposta?.disponivel && (
            <div className="surface-subtle grid min-w-0 gap-1 p-3" data-resumo-da-conversa="">
              {linhas.map((linha, indice) => (
                <p key={indice} className="text-sm wrap-anywhere">
                  {linha}
                </p>
              ))}
              <p className="text-2xs text-muted-foreground">{T.aviso}</p>
            </div>
          )}
        </Recolhivel>
      </div>
      <Recolhivel aberto={!resposta && !resumir.isPending && !resumir.error} className="-mt-2">
        <div className="pt-2">
          <p className="text-2xs text-muted-foreground">{T.ajuda}</p>
        </div>
      </Recolhivel>
    </section>
  );
}
