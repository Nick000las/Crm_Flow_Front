/**
 * @file Contador de conversas com mensagem não lida, ao lado do item "Inbox" do menu. Sem
 * animação (respeita "movimento reduzido") e com rótulo legível para leitor de tela.
 */
import { useContadorDoInbox } from '../hooks/use-avisos-do-inbox';
import { rotuloDoContador, textoDoContador } from '../lib/avisos';

export function ContadorDoInbox() {
  const { total, maisPaginas } = useContadorDoInbox();
  const texto = textoDoContador(total, maisPaginas);

  if (!texto) {
    return null;
  }

  return (
    <span
      className="ml-auto inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-sidebar-primary px-1.5 text-3xs font-semibold text-sidebar-primary-foreground tabular-nums"
      data-contador-inbox={total}
    >
      <span aria-hidden="true">{texto}</span>
      <span className="sr-only">{rotuloDoContador(total, maisPaginas)}</span>
    </span>
  );
}
