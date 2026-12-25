/**
 * @file Opções de uma lista, na ordem dos seletores, com arrastar e ↑/↓.
 */
import { ListChecks } from 'lucide-react';

import { EmptyState } from '@/components/empty-state';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/hooks/useAuth';
import { temFeature } from '@/lib/acesso';

import { CRM_FEATURES } from '../../constants';
import { TEXTOS_INATIVIDADE } from '../../lib/inatividade-textos';
import { temCategoria } from '../../lib/listas';
import { moverPara } from '../../lib/ordem';
import { AJUDA_PROBABILIDADE_PADRAO } from '../../lib/probabilidade';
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
 * }} props `pipelineId`: status de um pipeline, contados em oportunidades e com
 *   a probabilidade padrão (FC1), que só se grava pelas rotas do pipeline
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
  const { user } = useAuth();
  const comDias = Boolean(pipelineId) && temFeature(user, CRM_FEATURES.INATIVIDADE);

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
  const ajudaProbabilidadeId = pipelineId
    ? `pipeline-${pipelineId}-probabilidade-ajuda`
    : undefined;
  const ajudaDiasId = comDias ? `pipeline-${pipelineId}-dias-ajuda` : undefined;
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
        <p className="mb-2 text-xs text-muted-foreground" id={ajudaProbabilidadeId}>
          Probabilidade: {AJUDA_PROBABILIDADE_PADRAO} Ganho é sempre 100% e perdido, 0%.
        </p>
      )}
      {comDias && (
        <p className="mb-2 text-xs text-muted-foreground" id={ajudaDiasId}>
          {TEXTOS_INATIVIDADE.ajudaColunaDias}
        </p>
      )}
      <Card layout="plain" aria-busy={ordemOcupada} className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead data-coluna-auxiliar scope="col">
                <span className="sr-only">Ordem</span>
              </TableHead>
              <TableHead scope="col">Opção</TableHead>
              {temCategoria(tipo) && <TableHead scope="col">Categoria</TableHead>}
              {pipelineId && (
                <TableHead className="text-right" scope="col">
                  Probabilidade
                </TableHead>
              )}
              {comDias && (
                <TableHead className="text-right" scope="col">
                  {TEXTOS_INATIVIDADE.colunaDias}
                </TableHead>
              )}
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
                ajudaProbabilidadeId={ajudaProbabilidadeId}
                ajudaDiasId={ajudaDiasId}
                comDias={comDias}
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
