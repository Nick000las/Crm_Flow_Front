/**
 * @file Itens do catálogo, por nome. Sem gestão, só leitura (sem ações nem troca de "Ativo").
 */
import { PackageOpen } from 'lucide-react';

import { EmptyState } from '@/components/empty-state';
import { TabelaVazia } from '@/components/loading-skeletons';
import { CorpoDaTabela } from '@/components/motion/corpo-da-tabela';
import { VazioOuLista } from '@/components/motion/lista-que-abre';
import { Card } from '@/components/ui/card';
import { Table, TableColumnsHeader } from '@/components/ui/table';

import { modeloDoCatalogo } from '../../lib/modelos-de-tabela';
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
  const modelo = modeloDoCatalogo(podeEditar);

  return (
    <VazioOuLista
      aviso={
        <TabelaVazia modelo={modelo}>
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
        </TabelaVazia>
      }
      vazio={itens.length === 0}
    >
      <Card layout="plain" className="overflow-x-auto">
        <Table modelo={modelo}>
          <TableColumnsHeader modelo={modelo} />

          <CorpoDaTabela id="catalogo" ordem={itens.map((item) => item.id)}>
            {itens.map((item) => (
              <LinhaItem
                item={item}
                key={item.id}
                onEditar={onEditar}
                onExcluir={onExcluir}
                onSalvo={onSalvo}
                podeEditar={podeEditar}
              />
            ))}
          </CorpoDaTabela>
        </Table>
      </Card>
    </VazioOuLista>
  );
}
