/**
 * @file Contador de conversas com mensagem não lida, ao lado do item "Inbox" do menu. Esmaece só ao
 * surgir ou sumir (o número troca direto; respeita "movimento reduzido") e tem rótulo legível para
 * leitor de tela.
 */
import { Presenca } from '@/components/motion/presenca';

import { useContadorDoInbox } from '../hooks/use-avisos-do-inbox';
import { rotuloDoContador, textoDoContador } from '../lib/avisos';

export function ContadorDoInbox() {
  const { total, maisPaginas } = useContadorDoInbox();
  const texto = textoDoContador(total, maisPaginas);

  return (
    <Presenca
      as="span"
      className="ml-auto inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-sidebar-primary px-1.5 text-3xs font-semibold text-sidebar-primary-foreground tabular-nums"
      data-contador-inbox={total}
      deslocar={false}
      visivel={Boolean(texto)}
    >
      <span aria-hidden="true">{texto}</span>
      <span className="sr-only">{rotuloDoContador(total, maisPaginas)}</span>
    </Presenca>
  );
}
