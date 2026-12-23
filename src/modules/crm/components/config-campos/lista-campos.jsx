/**
 * @file Matriz de campos com ordem por arrastar (`ListaOrdenavel`) e ↑/↓.
 */
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableColumnsHeader } from '@/components/ui/table';

import { MODELO_CAMPOS } from '../../lib/modelos-de-tabela';
import { moverPara } from '../../lib/ordem';
import { EM_CARTOES_PELO_CONTEINER as EM_CARTOES } from '../../lib/tabela-em-cartoes';
import { ListaOrdenavel } from '../ordenavel/lista-ordenavel';
import { useChegouDepois } from '../ordenavel/use-chegou-depois';
import { LinhaCampo } from './linha-campo';

/**
 * Matriz de campos com ordem por arrastar (`ListaOrdenavel`) e ↑/↓.
 *
 * @param {{
 *   campos: import('../../types').CampoConfigurado[],
 *   ordemOcupada: boolean,
 *   onReordenar: (ids: string[]) => void,
 *   onEditar: (campo: import('../../types').CampoConfigurado) => void,
 *   onExcluir: (campo: import('../../types').CampoConfigurado) => void,
 *   onSalvo?: (mensagem: string) => void,
 * }} props
 */
export function ListaCampos({ campos, ordemOcupada, onReordenar, onEditar, onExcluir, onSalvo }) {
  const ids = campos.map((campo) => campo.id);
  const chegouDepois = useChegouDepois(ids);
  const rotuloDe = (id) => campos.find((campo) => campo.id === id)?.label ?? '';

  function mover(de, para) {
    const proximos = moverPara(ids, de, para);

    if (proximos !== ids) {
      onReordenar(proximos);
    }
  }

  return (
    <ListaOrdenavel ids={ids} onMover={mover} rotuloDe={rotuloDe}>
      <Card layout="plain" aria-busy={ordemOcupada} className="@container overflow-x-auto">
        <Table modelo={MODELO_CAMPOS} className={EM_CARTOES.tabela}>
          <TableColumnsHeader modelo={MODELO_CAMPOS} />

          <TableBody>
            {campos.map((campo, indice) => (
              <LinhaCampo
                campo={campo}
                indice={indice}
                key={campo.id}
                nova={chegouDepois(campo.id)}
                onEditar={onEditar}
                onExcluir={onExcluir}
                onMover={mover}
                onSalvo={onSalvo}
                ordemOcupada={ordemOcupada}
                total={campos.length}
              />
            ))}
          </TableBody>
        </Table>
      </Card>
    </ListaOrdenavel>
  );
}
