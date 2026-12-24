/**
 * @file Erros por linha da planilha, com download do relatório completo em CSV (gerado no
 * cliente).
 */
import { Download } from 'lucide-react';

import { TextoCortado } from '@/components/texto-cortado';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableColumnsHeader, TableRow } from '@/components/ui/table';
import { salvarCsv } from '@/lib/download';

import { relatorioCsv } from '../lib/importacao';
import { MODELO_ERROS_DA_PLANILHA } from '../lib/modelos-de-tabela';

// A tela mostra as primeiras; o CSV leva todas.
const MAX_LINHAS_NA_TELA = 100;

/**
 * Erros por linha da planilha, com download do relatório completo em CSV
 * (gerado no cliente).
 *
 * @param {{
 *   erros: { linha: number, coluna?: string, motivo: string }[],
 *   nomeRelatorio: string,
 *   titulo: string,
 * }} props
 */
export function ImportacaoErros({ erros, nomeRelatorio, titulo }) {
  if (erros.length === 0) {
    return null;
  }

  const visiveis = erros.slice(0, MAX_LINHAS_NA_TELA);

  return (
    <section className="grid gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">
          {titulo} <span className="text-muted-foreground tabular-nums">({erros.length})</span>
        </h2>
        <Button
          onClick={() => salvarCsv(relatorioCsv(erros), nomeRelatorio)}
          size="sm"
          variant="outline"
        >
          <Download aria-hidden="true" />
          Baixar relatório (CSV)
        </Button>
      </div>

      <div className="max-h-80 overflow-auto rounded-xl border border-border bg-card">
        <Table modelo={MODELO_ERROS_DA_PLANILHA}>
          <TableColumnsHeader modelo={MODELO_ERROS_DA_PLANILHA} />
          <TableBody>
            {visiveis.map((erro, indice) => (
              <TableRow key={`${erro.linha}-${erro.coluna ?? ''}-${indice}`}>
                <TableCell className="text-xs tabular-nums">{erro.linha}</TableCell>
                <TableCell className="text-muted-foreground">
                  <TextoCortado className="block truncate">{erro.coluna ?? '—'}</TextoCortado>
                </TableCell>
                <TableCell className="whitespace-normal">{erro.motivo}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {erros.length > visiveis.length && (
        <p className="text-xs text-muted-foreground">
          Mostrando {visiveis.length} de {erros.length}. O relatório CSV tem todos.
        </p>
      )}
    </section>
  );
}
