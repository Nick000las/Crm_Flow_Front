/**
 * @file Histórico do card: quem fez o quê e quando, com a etapa de destino nas movimentações.
 */
import { useEffect, useId, useState } from 'react';
import { History } from 'lucide-react';

import { LoadingState } from '@/components/loading-state';
import { ItemRecolhivel, ListaRecolhivel, Recolhivel } from '@/components/motion/recolhivel';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { agruparAtividades, reordenou } from '../lib/card-activity';

const ACTIONS = {
  'card.create': 'criou o card',
  'card.link': 'vinculou o card a um registro',
  'card.unlink': 'desfez o vínculo do card',
  'card.complete': 'marcou a entrega como concluída',
  'card.update': 'alterou o card',
  'card.move': 'moveu o card',
  'card.archive': 'arquivou o card',
  'card.restore': 'restaurou o card',
  'comment.update': 'editou um comentário',
  'comment.create': 'comentou no card',
  'card.delete': 'excluiu o card',
};

const VISIVEIS = 6;
const formatoHora = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function Descricao({ row, vezes, nomeDaColuna }) {
  const coluna = nomeDaColuna(row.details?.colunaId);

  if (reordenou(row)) {
    return (
      <>
        mudou a posição do card
        {coluna ? (
          <>
            {' '}
            em <strong>{coluna}</strong>
          </>
        ) : null}
        {vezes > 1 ? ` (${vezes} vezes)` : null}
      </>
    );
  }

  if (row.action === 'card.move') {
    return coluna ? (
      <>
        moveu o card para <strong>{coluna}</strong>
      </>
    ) : (
      'moveu o card de coluna'
    );
  }

  if (row.action === 'card.create' && coluna) {
    return (
      <>
        criou o card em <strong>{coluna}</strong>
      </>
    );
  }

  return ACTIONS[row.action] || 'atualizou o card';
}

/** O espaço entre as linhas vai dentro delas, para fechar junto. */
function Atividade({ row, vezes, nomeDaColuna }) {
  return (
    <div className="relative grid gap-0.5 pb-3 pl-5 text-sm leading-snug">
      <span
        aria-hidden="true"
        className={cn(
          'absolute top-1.5 left-0 size-[7px] rounded-full ring-2 ring-popover',
          row.action === 'card.move' && !reordenou(row) ? 'bg-primary' : 'bg-muted-foreground/50',
        )}
      />
      <p className="text-foreground/90">
        <strong className="font-semibold text-foreground">{row.autor || 'Sistema'}</strong>{' '}
        <Descricao nomeDaColuna={nomeDaColuna} row={row} vezes={vezes} />
      </p>
      <time className="text-xs text-muted-foreground tabular-nums" dateTime={row.createdAt}>
        {formatoHora.format(new Date(row.createdAt))}
      </time>
    </div>
  );
}

export function CardActivity({ cardId, authApi, revision, columns = [] }) {
  const [rows, setRows] = useState([]);
  const [completedRequest, setCompletedRequest] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const requestKey = `${cardId}:${revision}:${retry}`;
  const loading = completedRequest !== requestKey;
  const [verTudo, setVerTudo] = useState(false);
  const nomes = new Map(columns.map((coluna) => [coluna.id, coluna.nome]));
  const nomeDaColuna = (id) => (id ? nomes.get(id) : undefined);
  const grupos = agruparAtividades(rows);
  const recentes = grupos.slice(0, VISIVEIS);
  const antigas = grupos.slice(VISIVEIS);
  const idAntigas = useId();

  useEffect(() => {
    let active = true;

    authApi
      .get(`/kanban/cards/${cardId}/activities`)
      .then((data) => {
        if (active) {
          setRows(data);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
        }
      })
      .finally(() => {
        if (active) {
          setCompletedRequest(requestKey);
        }
      });

    return () => {
      active = false;
    };
  }, [cardId, authApi, revision, retry, requestKey]);

  return (
    <section className="kb-activity">
      <h3>
        <History className="size-4" aria-hidden="true" /> Histórico
      </h3>
      <Recolhivel aberto={loading && rows.length === 0}>
        <LoadingState inline label="Carregando histórico…" />
      </Recolhivel>
      <Recolhivel aberto={Boolean(error)}>
        <div className="grid justify-items-start gap-2 pb-3">
          <Alert className="w-full" variant="destructive" role="alert">
            {error}
          </Alert>
          <Button
            variant="outline"
            onClick={() => {
              setRetry((v) => v + 1);
            }}
          >
            Tentar novamente
          </Button>
        </div>
      </Recolhivel>
      <Recolhivel aberto={!loading && !error && rows.length === 0} className="flow-root">
        <p className="kb-hint">As próximas alterações serão registradas aqui.</p>
      </Recolhivel>
      <div className="relative before:absolute before:top-2 before:bottom-5 before:left-[3px] before:w-px before:bg-border empty:hidden">
        {grupos.length > 0 && (
          <ol>
            <ListaRecolhivel ids={recentes.map(({ row }) => row.id)}>
              {recentes.map((grupo) => (
                <ItemRecolhivel as="li" key={grupo.row.id}>
                  <Atividade {...grupo} nomeDaColuna={nomeDaColuna} />
                </ItemRecolhivel>
              ))}
            </ListaRecolhivel>
          </ol>
        )}
        {/* Num painel só: abrir até 100 itens um a um pesaria. */}
        <Recolhivel aberto={verTudo && antigas.length > 0} id={idAntigas}>
          <ol>
            {antigas.map((grupo) => (
              <li key={grupo.row.id}>
                <Atividade {...grupo} nomeDaColuna={nomeDaColuna} />
              </li>
            ))}
          </ol>
        </Recolhivel>
      </div>
      {antigas.length > 0 && (
        <Button
          aria-controls={idAntigas}
          aria-expanded={verTudo}
          className="px-0 text-muted-foreground"
          onClick={() => setVerTudo((atual) => !atual)}
          size="xs"
          type="button"
          variant="link"
        >
          {verTudo ? 'Mostrar menos' : `Ver histórico completo (${grupos.length})`}
        </Button>
      )}
      {rows.length === 100 && <p className="kb-hint">Últimas 100 atividades.</p>}
    </section>
  );
}
