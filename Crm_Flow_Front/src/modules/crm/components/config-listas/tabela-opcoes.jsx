/**
 * @file Opções de uma lista, na ordem dos seletores, com arrastar e ↑/↓.
 */
import { ListChecks } from 'lucide-react';

import { EmptyState } from '@/components/empty-state';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table';

import { TEXTOS_INATIVIDADE } from '../../lib/inatividade-textos';
import { temCategoria } from '../../lib/listas';
import { moverPara } from '../../lib/ordem';
import { LinkEditarNoFunil } from '../link-editar-no-funil';
import { ListaOrdenavel } from '../ordenavel/lista-ordenavel';
import { LinhaOpcao } from './linha-opcao';

/**
 * Opções de uma lista, na ordem dos seletores, com arrastar e ↑/↓.
 *
 * @param {{
 *   tipo: string,
 *   opcoes: import('../../lib/listas').OpcaoConfigurada[],
 *   ordemOcupada: boolean,
 *   onReordenar: (ids: string[]) => void,
 *   onEditar: (opcao: import('../../lib/listas').OpcaoConfigurada) => void,
 *   onExcluir: (opcao: import('../../lib/listas').OpcaoConfigurada) => void,
 *   acaoVazio: import('react').ReactNode,
 *   pipelineId?: string,
 * }} props `pipelineId`: etapas de um funil, contadas em oportunidades. Probabilidade e dias
 *   para esfriar não aparecem aqui: editam-se só no editor do funil (S2-010)
 */
export function TabelaOpcoes({
  tipo,
  opcoes,
  ordemOcupada,
  onReordenar,
  onEditar,
  onExcluir,
  onSalvo,
  acaoVazio,
  pipelineId,
}) {
  if (opcoes.length === 0) {
    return (
      <EmptyState
        description="As opções desta lista aparecem nos seletores do lead e nos filtros."
        icon={ListChecks}
        title="Nenhuma opção ainda"
      >
        {acaoVazio}
      </EmptyState>
    );
  }

  const ids = opcoes.map((opcao) => opcao.id);
  const rotuloDe = (id) => opcoes.find((opcao) => opcao.id === id)?.label ?? '';

  function mover(de, para) {
    const proximos = moverPara(ids, de, para);

    if (proximos !== ids) {
      onReordenar(proximos);
    }
  }

  return (
    <ListaOrdenavel ids={ids} onMover={mover} rotuloDe={rotuloDe}>
      {pipelineId && (
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">{TEXTOS_INATIVIDADE.ondeEditar}</p>
          <LinkEditarNoFunil pipelineId={pipelineId} size="xs" />
        </div>
      )}
      <Card layout="plain" aria-busy={ordemOcupada} className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">
                <span className="sr-only">Ordem</span>
              </TableHead>
              <TableHead scope="col">Opção</TableHead>
              {temCategoria(tipo) && <TableHead scope="col">Categoria</TableHead>}
              <TableHead className="text-right" scope="col">
                {pipelineId ? 'Oportunidades' : 'Leads'}
              </TableHead>
              <TableHead className="text-center" scope="col">
                Ativa
              </TableHead>
              <TableHead scope="col">
                <span className="sr-only">Ações</span>
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {opcoes.map((opcao, indice) => (
              <LinhaOpcao
                indice={indice}
                key={opcao.id}
                onEditar={onEditar}
                onExcluir={onExcluir}
                onMover={mover}
                onSalvo={onSalvo}
                opcao={opcao}
                ordemOcupada={ordemOcupada}
                pipelineId={pipelineId}
                tipo={tipo}
                total={opcoes.length}
              />
            ))}
          </TableBody>
        </Table>
      </Card>
    </ListaOrdenavel>
  );
}
