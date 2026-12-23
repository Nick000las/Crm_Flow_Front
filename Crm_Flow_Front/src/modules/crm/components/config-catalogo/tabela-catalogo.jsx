/**
 * @file Itens do catálogo, por nome. Sem gestão, só leitura (sem ações nem troca de "Ativo").
 */
import { PackageOpen } from 'lucide-react';

import { EmptyState } from '@/components/empty-state';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table';

import { useChegouDepois } from '../ordenavel/use-chegou-depois';
import { LinhaItem } from './linha-item';

/**
 * Itens do catálogo, por nome.
 *
 * @param {{
 *   itens: import('../../lib/catalogo').ItemDoCatalogo[],
 *   podeEditar: boolean,
 *   onEditar: (item: import('../../lib/catalogo').ItemDoCatalogo) => void,
 *   onExcluir: (item: import('../../lib/catalogo').ItemDoCatalogo) => void,
 *   onSalvo: (aviso: string) => void,
 *   acaoVazio: import('react').ReactNode,
 * }} props
 */
export function TabelaCatalogo({ itens, podeEditar, onEditar, onExcluir, onSalvo, acaoVazio }) {
  const chegouDepois = useChegouDepois(itens.map((item) => item.id));

  if (itens.length === 0) {
    return (
      <EmptyState
        description={
          podeEditar
            ? 'Cadastre os produtos e serviços com o preço que o Assistente pode informar.'
            : 'Ainda não há produtos nem serviços cadastrados.'
        }
        icon={PackageOpen}
        title="Nenhum item no catálogo"
      >
        {acaoVazio}
      </EmptyState>
    );
  }

  return (
    <Card layout="plain" className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Item</TableHead>
            <TableHead className="text-right" scope="col">
              Preço
            </TableHead>
            <TableHead className="text-center" scope="col">
              {podeEditar ? 'Ativo' : 'Situação'}
            </TableHead>
            {podeEditar && (
              <TableHead scope="col">
                <span className="sr-only">Ações</span>
              </TableHead>
            )}
          </TableRow>
        </TableHeader>

        <TableBody>
          {itens.map((item) => (
            <LinhaItem
              item={item}
              key={item.id}
              novo={chegouDepois(item.id)}
              onEditar={onEditar}
              onExcluir={onExcluir}
              onSalvo={onSalvo}
              podeEditar={podeEditar}
            />
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
