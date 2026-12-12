/**
 * @file Linha do tempo de um incidente ou manutenção: cada atualização com estado, mensagem e
 * horário, da mais recente para a mais antiga.
 */
import { formatarMomento, rotuloDoEstadoDoIncidente } from '@/lib/status-plataforma';

/** @param {{ atualizacoes?: Array<{ estado: string, mensagem: string, criadoEm: string }> }} props */
export function LinhaDoTempo({ atualizacoes = [] }) {
  const ordenadas = [...atualizacoes].sort(
    (a, b) => new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime(),
  );

  if (ordenadas.length === 0) {
    return null;
  }

  return (
    <ol className="grid gap-3 border-l border-border pl-4">
      {ordenadas.map((item, indice) => (
        <li className="relative grid gap-0.5" key={`${item.criadoEm}-${indice}`}>
          <span
            aria-hidden="true"
            className="absolute top-1.5 -left-[1.3rem] size-2 rounded-full bg-muted-foreground/60"
          />
          <p className="text-sm">
            <span className="font-medium">{rotuloDoEstadoDoIncidente(item.estado)}</span>
            {' · '}
            {item.mensagem}
          </p>
          <time className="text-xs text-muted-foreground" dateTime={item.criadoEm}>
            {formatarMomento(item.criadoEm)}
          </time>
        </li>
      ))}
    </ol>
  );
}
