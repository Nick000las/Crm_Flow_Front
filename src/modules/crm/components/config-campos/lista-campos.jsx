/**
 * @file Matriz de campos com ordem por arrastar (`ListaOrdenavel`) e ↑/↓.
 */
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';

import { ROTULOS_CONTEXTO } from '../../constants';
import { CONTEXTOS } from '../../lib/configuracoes-campos';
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
        <Table
          className={cn(
            EM_CARTOES.tabela,
            // Notebook com o menu do hub ao lado: células justas para as ações caberem.
            '@max-5xl:[&_td]:px-1.5 @max-5xl:[&_th]:px-1.5',
          )}
        >
          <TableHeader>
            <TableRow>
              <TableHead scope="col">
                <span className="sr-only">Ordem</span>
              </TableHead>
              <TableHead className="sticky left-0 z-10 bg-surface dark:bg-card" scope="col">
                Campo
              </TableHead>
              <TableHead scope="col">Tipo</TableHead>
              {CONTEXTOS.map((contexto) => (
                <TableHead className="text-center" key={contexto} scope="col">
                  {ROTULOS_CONTEXTO[contexto]}
                </TableHead>
              ))}
              <TableHead className="text-center" scope="col">
                Obrigatório
              </TableHead>
              <TableHead className="text-center" scope="col">
                Sensível
              </TableHead>
              <TableHead
                className="bg-surface @5xl:sticky @5xl:right-0 @5xl:z-10 dark:bg-card"
                scope="col"
              >
                <span className="sr-only">Ações</span>
              </TableHead>
            </TableRow>
          </TableHeader>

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
