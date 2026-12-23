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
import { FormularioDialog } from './formulario-dialog';

const SEM_FORMULARIOS = [];

/**
 * @param {{ onAbrir: (id: string, aviso?: string) => void }} props
 */
export function ListaFormularios({ onAbrir }) {
  const formulariosQuery = useFormularios();
  const [criando, setCriando] = useState(false);
  const [esperou] = useState(formulariosQuery.isPending);

  if (isAccessError(formulariosQuery.error)) {
    return <AcessoIndisponivel error={formulariosQuery.error} />;
  }

  if (formulariosQuery.error) {
    return <ApiErrorAlert error={formulariosQuery.error} id="config-formularios-carregar-erro" />;
  }

  const carregando = formulariosQuery.isPending;
  const formularios = formulariosQuery.data ?? SEM_FORMULARIOS;
  const motivoNovo = formularios.length >= LIMITE_FORMULARIOS ? MENSAGENS_FORMULARIO.LIMITE : null;
  const botaoNovo = (
    <ControleTravado motivo={motivoNovo} motivoId="formulario-novo-motivo">
      <Button
        aria-describedby={motivoNovo ? 'formulario-novo-motivo' : undefined}
        className={motivoNovo ? 'pointer-events-none' : undefined}
        disabled={carregando || Boolean(motivoNovo)}
        onClick={() => setCriando(true)}
        type="button"
      >
        <Plus aria-hidden="true" />
        Novo formulário
      </Button>
    </ControleTravado>
  );

  return (
    <div className="grid gap-4">
      {(carregando || formularios.length > 0) && (
        <div className="flex items-center justify-between gap-3">
          {carregando ? (
            <Skeleton className="h-3.5 w-24" />
          ) : (
            <p className="text-xs text-muted-foreground tabular-nums">
              {formularios.length} {formularios.length === 1 ? 'formulário' : 'formulários'}
            </p>
          )}
          {botaoNovo}
        </div>
      )}

      {carregando ? (
        <TableSkeleton label="Carregando formulários…" modelo={MODELO_FORMULARIOS} rows={3} />
      ) : formularios.length === 0 ? (
        <TabelaVazia modelo={MODELO_FORMULARIOS}>
          <EmptyState
            description="Monte o primeiro com os campos que a pessoa deve responder."
            icon={ClipboardList}
            title="Nenhum formulário ainda"
          >
            {botaoNovo}
          </EmptyState>
        </TabelaVazia>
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

      <FormularioDialog
        onCriado={(detalhe) => onAbrir(detalhe.id, `Formulário "${detalhe.nome}" criado.`)}
        onOpenChange={setCriando}
        open={criando}
      />
    </div>
  );
}
