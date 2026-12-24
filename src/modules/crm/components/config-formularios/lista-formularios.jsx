/**
 * @file Renderiza lista formularios, na área de CRM, expondo os estados e eventos necessários à
 * interface.
 */
import { useState } from 'react';
import { ClipboardList, Plus } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { TabelaVazia, TableSkeleton } from '@/components/loading-skeletons';
import { Surge } from '@/components/motion/surge';
import { TextoCortado } from '@/components/texto-cortado';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableColumnsHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { isAccessError } from '@/services/api';

import { useFormularios } from '../../hooks/use-formularios';
import { formatarInstante } from '../../lib/formatadores';
import {
  LIMITE_FORMULARIOS,
  MENSAGENS_FORMULARIO,
  situacaoDoFormulario,
} from '../../lib/formularios';
import { MODELO_FORMULARIOS } from '../../lib/modelos-de-tabela';
import { ControleTravado } from '../controle-travado';

const SEM_FORMULARIOS = [];

/**
 * A ação principal da tela, no cabeçalho. Some quando a lista não pôde ser lida.
 *
 * @param {{ onNovo: () => void }} props
 */
export function BotaoNovoFormulario({ onNovo }) {
  const { data, error, isPending } = useFormularios();
  const motivo = data?.length >= LIMITE_FORMULARIOS ? MENSAGENS_FORMULARIO.LIMITE : null;

  if (error) {
    return null;
  }

  return (
    <ControleTravado motivo={motivo} motivoId="formulario-novo-motivo">
      <Button
        aria-describedby={motivo ? 'formulario-novo-motivo' : undefined}
        className={motivo ? 'pointer-events-none' : undefined}
        disabled={isPending || Boolean(motivo)}
        onClick={onNovo}
        type="button"
      >
        <Plus aria-hidden="true" />
        Novo formulário
      </Button>
    </ControleTravado>
  );
}

/**
 * @param {{ onAbrir: (id: string, aviso?: string) => void, acaoVazio?: import('react').ReactNode }} props
 */
export function ListaFormularios({ onAbrir, acaoVazio = null }) {
  const formulariosQuery = useFormularios();
  const [esperou] = useState(formulariosQuery.isPending);

  if (isAccessError(formulariosQuery.error)) {
    return <AcessoIndisponivel error={formulariosQuery.error} />;
  }

  if (formulariosQuery.error) {
    return <ApiErrorAlert error={formulariosQuery.error} id="config-formularios-carregar-erro" />;
  }

  const carregando = formulariosQuery.isPending;
  const formularios = formulariosQuery.data ?? SEM_FORMULARIOS;

  return (
    <div className="flex flex-col gap-4">
      <Surge key={String(carregando)} primeiro visivel={carregando || formularios.length > 0}>
        <div className="flex h-4 items-center">
          {carregando ? (
            <Skeleton className="h-3.5 w-24" />
          ) : (
            <p className="text-xs text-muted-foreground tabular-nums">
              {formularios.length} {formularios.length === 1 ? 'formulário' : 'formulários'}
            </p>
          )}
        </div>
      </Surge>

      {carregando ? (
        <TableSkeleton label="Carregando formulários…" modelo={MODELO_FORMULARIOS} rows={3} />
      ) : formularios.length === 0 ? (
        <div className={esperou ? 'flow-aparece' : undefined}>
          <TabelaVazia modelo={MODELO_FORMULARIOS}>
            <EmptyState
              description="Monte o primeiro com os campos que a pessoa deve responder."
              icon={ClipboardList}
              title="Nenhum formulário ainda"
            >
              {acaoVazio}
            </EmptyState>
          </TabelaVazia>
        </div>
      ) : (
        <Card layout="plain" className={cn('overflow-x-auto', esperou && 'flow-aparece')}>
          <Table modelo={MODELO_FORMULARIOS}>
            <TableColumnsHeader modelo={MODELO_FORMULARIOS} />
            <TableBody>
              {formularios.map((formulario) => (
                <TableRow
                  className="cursor-pointer"
                  data-interactive="true"
                  key={formulario.id}
                  onClick={(event) => {
                    if (
                      event.target instanceof Element &&
                      event.target.closest('a, button, input')
                    ) {
                      return;
                    }

                    onAbrir(formulario.id);
                  }}
                >
                  <TableCell className="py-1">
                    <button
                      className="block max-w-full text-left font-medium underline-offset-4 outline-none hover:underline focus-visible:underline focus-visible:ring-2 focus-visible:ring-ring/50"
                      onClick={() => onAbrir(formulario.id)}
                      type="button"
                    >
                      <TextoCortado className="block truncate">{formulario.nome}</TextoCortado>
                    </button>
                    {formulario.descricao && (
                      <TextoCortado className="block truncate text-xs text-muted-foreground">
                        {formulario.descricao}
                      </TextoCortado>
                    )}
                  </TableCell>
                  <TableCell className="text-sm">
                    <TextoCortado className="block truncate">
                      {situacaoDoFormulario(formulario)}
                    </TextoCortado>
                  </TableCell>
                  <TableCell className="hidden text-sm tabular-nums sm:table-cell">
                    {formulario.validadeDias} {formulario.validadeDias === 1 ? 'dia' : 'dias'}
                  </TableCell>
                  <TableCell className="hidden text-sm tabular-nums sm:table-cell">
                    {formatarInstante(formulario.atualizadoEm)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
