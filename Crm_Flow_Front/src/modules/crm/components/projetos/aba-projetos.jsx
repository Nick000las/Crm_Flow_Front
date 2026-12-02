/**
 * @file Aba "Projetos" do drawer: os cards do Kanban ligados ao lead. Só leitura; o link leva
 * ao quadro.
 */
import { Link } from 'react-router-dom';

import { formatarInstante } from '../../lib/formatadores';

/**
 * Aba "Projetos" do drawer: os cards do Kanban ligados ao lead. Só leitura;
 * o link leva ao quadro.
 *
 * @param {{ projetos: import('../../api/projetos.api').ProjetoDoLead[] }} props
 */
export function AbaProjetos({ projetos }) {
  return (
    <ul className="grid gap-2.5">
      {projetos.map((projeto) => (
        <li
          className="grid gap-1 rounded-xl border border-border/80 bg-surface/40 p-3.5 transition-colors hover:border-border-strong"
          key={projeto.cardId}
        >
          <Link
            className="w-fit text-sm font-medium break-words underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
            to={`/kanban?quadro=${encodeURIComponent(projeto.boardId)}&card=${encodeURIComponent(projeto.cardId)}`}
          >
            {projeto.titulo}
          </Link>
          <p className="text-xs text-muted-foreground">
            {projeto.boardNome} · {projeto.colunaNome}
          </p>
          <time className="text-xs text-muted-foreground tabular-nums" dateTime={projeto.updatedAt}>
            {formatarInstante(projeto.updatedAt)}
          </time>
        </li>
      ))}
    </ul>
  );
}
