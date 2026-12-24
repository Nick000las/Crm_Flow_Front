/**
 * @file Trilha de auditoria dos documentos da Base de conhecimento (S3-F07), em um diálogo.
 */
import { useState } from 'react';
import { History } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { AsyncContent, LinhasSkeleton } from '@/components/loading-skeletons';
import { ListaAnimada } from '@/components/motion/lista-animada';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { useAuditoriaDosDocumentos } from '../../hooks/use-documentos';
import { descricaoDaMudanca, TEXTOS_DOCUMENTOS as T } from '../../lib/documentos-da-base';

function Trilha() {
  const consulta = useAuditoriaDosDocumentos();
  const itens = consulta.data?.pages.flatMap((pagina) => pagina?.itens ?? []) ?? [];

  if (consulta.error) {
    return <ApiErrorAlert error={consulta.error} title={T.erroHistorico} />;
  }

  return (
    <AsyncContent
      loading={consulta.isPending}
      skeleton={
        <LinhasSkeleton
          label={T.carregandoHistorico}
          linha="py-2.5"
          linhas={3}
          textos={['h-3.5 w-1/2', 'h-3.5 w-2/3', 'h-3 w-2/5']}
        />
      }
    >
      {itens.length === 0 ? (
        <p className="text-sm text-muted-foreground">{T.historicoVazio}</p>
      ) : (
        <div className="grid max-h-[60dvh] gap-3 overflow-y-auto">
          <ListaAnimada
            aria-label={T.historico}
            className="divide-y divide-border"
            ordem={itens.map((registro) => registro.id)}
          >
            {itens.map((registro) => (
              <li className="grid gap-0.5 py-2.5" data-item-animado={registro.id} key={registro.id}>
                <p className="text-sm font-medium break-words text-foreground">{registro.nome}</p>
                <p className="text-sm text-foreground">{descricaoDaMudanca(registro)}</p>
                <p className="text-xs text-muted-foreground">
                  {registro.usuario?.nome ?? T.autorDesconhecido} ·{' '}
                  {new Date(registro.criadaEm).toLocaleString('pt-BR')}
                </p>
              </li>
            ))}
          </ListaAnimada>
          {consulta.hasNextPage && (
            <Button
              loading={consulta.isFetchingNextPage}
              onClick={() => void consulta.fetchNextPage()}
              size="sm"
              type="button"
              variant="outline"
            >
              {T.maisAntigas}
            </Button>
          )}
        </div>
      )}
    </AsyncContent>
  );
}

export function HistoricoDosDocumentos() {
  const [aberto, setAberto] = useState(false);

  return (
    <>
      <Button onClick={() => setAberto(true)} size="sm" type="button" variant="outline">
        <History aria-hidden="true" data-icon="inline-start" />
        {T.historico}
      </Button>
      <Dialog onOpenChange={setAberto} open={aberto}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{T.historico}</DialogTitle>
            <DialogDescription>{T.historicoDescricao}</DialogDescription>
          </DialogHeader>
          {aberto && <Trilha />}
        </DialogContent>
      </Dialog>
    </>
  );
}
