/**
 * @file Opções de uma lista, na ordem dos seletores, com arrastar e ↑/↓.
 */
import { ListChecks } from 'lucide-react';

import { EmptyState } from '@/components/empty-state';
import { TabelaVazia } from '@/components/loading-skeletons';
import { CorpoDaTabela } from '@/components/motion/corpo-da-tabela';
import { VazioOuLista } from '@/components/motion/lista-que-abre';
import { Card } from '@/components/ui/card';
import { Table, TableColumnsHeader } from '@/components/ui/table';

import { MODELO_OPCOES } from '../../lib/modelos-de-tabela';
import { moverPara } from '../../lib/ordem';
import { EM_CARTOES } from '../../lib/tabela-em-cartoes';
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
 * }} props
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
}) {
  const ids = opcoes.map((opcao) => opcao.id);
  const rotuloDe = (id) => opcoes.find((opcao) => opcao.id === id)?.label ?? '';

  function mover(de, para) {
    const proximos = moverPara(ids, de, para);

    if (proximos !== ids) {
      onReordenar(proximos);
    }
  }

  return (
    <VazioOuLista
      aviso={
        <TabelaVazia modelo={MODELO_OPCOES}>
          <EmptyState
            description="As opções desta lista aparecem nos seletores do lead e nos filtros."
            icon={ListChecks}
            title="Nenhuma opção ainda"
          >
            {acaoVazio}
          </EmptyState>
        </TabelaVazia>
      }
      vazio={opcoes.length === 0}
    >
      <ListaOrdenavel ids={ids} onMover={mover} rotuloDe={rotuloDe}>
        <Card layout="plain" aria-busy={ordemOcupada} className="overflow-x-auto">
          <Table className={EM_CARTOES.tabela} modelo={MODELO_OPCOES}>
            <TableColumnsHeader modelo={MODELO_OPCOES} />

            <CorpoDaTabela id="opcoes" ordem={ids}>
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
                  tipo={tipo}
                  total={opcoes.length}
                />
              ))}
            </CorpoDaTabela>
          </Table>
        </Card>
      </ListaOrdenavel>
    </VazioOuLista>
  );
}
