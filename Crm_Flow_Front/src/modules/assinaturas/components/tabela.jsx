/**
 * @file Moldura das listas das assinaturas: carregando, erro, vazio e a tabela com o cabeçalho.
 */
import { ApiErrorAlert } from '@/components/api-error-alert';
import { TableSkeleton } from '@/components/loading-skeletons';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table';

/**
 * @param {{ rotulo: string, colunas: string[], consulta: import('@tanstack/react-query').UseQueryResult<any>,
 *   vazio: import('react').ReactNode | null, emCartoes?: boolean, children: import('react').ReactNode }} props
 *   `vazio`: o que mostrar no lugar da tabela; `null` quando há itens. Coluna `''` é a de ações.
 *   `emCartoes`: os filhos são `<li>`, sem tabela
 */
export function TabelaDaLista({ rotulo, colunas, consulta, vazio, emCartoes = false, children }) {
  if (consulta.isPending) {
    return (
      <TableSkeleton
        columns={colunas.length}
        label={`Carregando ${rotulo.toLowerCase()}…`}
        rows={4}
      />
    );
  }

  if (consulta.error && !consulta.data) {
    return <ApiErrorAlert error={consulta.error} title="Não foi possível carregar a lista" />;
  }

  return (
    <div aria-busy={consulta.isFetching} className="grid gap-3">
      {/* Uma releitura que falhou: a lista abaixo é a última que chegou. */}
      <ApiErrorAlert error={consulta.error} title="Não foi possível atualizar a lista" />
      {vazio ??
        (emCartoes ? (
          <ul aria-label={rotulo} className="grid grid-cols-1 gap-2">
            {children}
          </ul>
        ) : (
          <div className="theme-data-table overflow-x-auto rounded-xl border border-border">
            <Table aria-label={rotulo}>
              <TableHeader>
                <TableRow>
                  {colunas.map((coluna) => (
                    <TableHead key={coluna} scope="col">
                      {coluna || <span className="sr-only">Ações</span>}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>{children}</TableBody>
            </Table>
          </div>
        ))}
    </div>
  );
}
