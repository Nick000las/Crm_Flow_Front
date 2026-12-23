/**
 * @file Cupons das assinaturas (`/assinaturas/cupons`, M9.1): lista com a situação, criar, editar a
 * validade e o limite, arquivar e reativar. Editar é só do DONO.
 */
import { useState } from 'react';
import { Pencil, Plus, TicketPercent } from 'lucide-react';

import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TableCell, TableRow } from '@/components/ui/table';
import { Paginacao } from '@/modules/crm/components/paginacao';

import { editarCupom } from '../api/assinaturas.api';
import { CupomDialog } from '../components/cupom-dialog';
import { ErroAoSalvar } from '../components/erro-ao-salvar';
import { MostrarArquivados } from '../components/mostrar-arquivados';
import { TabelaDaLista } from '../components/tabela';
import { useCupons, useGravacao, useOpcoes } from '../hooks/use-assinaturas';
import { TAMANHOS_DA_LISTA } from '../lib/assinaturas';
import {
  SITUACAO_ARQUIVADO,
  situacaoDoCupom,
  textoDaDuracao,
  textoDaValidade,
  textoDoDesconto,
  textoDosUsos,
} from '../lib/cupons';

const COLUNAS = ['Código', 'Situação', 'Desconto', 'Validade', 'Usos', ''];

export default function CuponsPage() {
  const [filtro, setFiltro] = useState({
    incluirArquivados: false,
    pagina: 1,
    tamanho: TAMANHOS_DA_LISTA[0],
  });
  // `{ cupom }` edita; `{}` cria.
  const [formulario, setFormulario] = useState(null);
  const [aviso, setAviso] = useState(null);
  const opcoes = useOpcoes();
  const lista = useCupons(filtro);
  const arquivar = useGravacao((api, cupom) =>
    editarCupom(api, cupom.id, { arquivado: cupom.situacao !== SITUACAO_ARQUIVADO }),
  );
  const { editarCatalogo } = opcoes.permissoes;
  const { itens = [], total = 0 } = lista.data ?? {};
  const mudarFiltro = (mudancas) => setFiltro((atual) => ({ ...atual, ...mudancas }));

  return (
    <>
      <PageHeader
        actions={
          editarCatalogo && (
            <Button onClick={() => setFormulario({})} type="button">
              <Plus aria-hidden="true" />
              Novo cupom
            </Button>
          )
        }
        description="Descontos para as assinaturas, com validade e limite de usos."
        eyebrow="Assinaturas"
        title="Cupons"
      />
      <MostrarArquivados
        ligado={filtro.incluirArquivados}
        onMudar={(incluirArquivados) => mudarFiltro({ incluirArquivados, pagina: 1 })}
      />
      <div className="grid gap-3" data-tour="assinaturas-lista">
        <ErroAoSalvar
          error={opcoes.error}
          title="Não foi possível carregar as opções do formulário"
        />
        <ErroAoSalvar error={arquivar.error} title="Não foi possível arquivar ou reativar" />
        <TabelaDaLista
          colunas={COLUNAS}
          consulta={lista}
          rotulo="Cupons"
          vazio={
            itens.length === 0 ? (
              <EmptyState
                description={
                  editarCatalogo
                    ? 'Crie um cupom de percentual ou de valor fixo.'
                    : 'Só o responsável pela conta cria e altera.'
                }
                icon={TicketPercent}
                title={total > 0 ? 'Nenhum cupom nesta página' : 'Nenhum cupom'}
              />
            ) : null
          }
        >
          {itens.map((cupom) => {
            const arquivado = cupom.situacao === SITUACAO_ARQUIVADO;
            const { rotulo, variante } = situacaoDoCupom(cupom.situacao);

            return (
              <TableRow key={cupom.id}>
                <TableCell className="min-w-40">
                  <span className="font-mono font-medium">{cupom.codigo}</span>
                  {cupom.descricao && (
                    <span className="line-clamp-2 text-xs whitespace-normal text-muted-foreground">
                      {cupom.descricao}
                    </span>
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant={variante}>{rotulo}</Badge>
                </TableCell>
                <TableCell>
                  <span className="tabular-nums">{textoDoDesconto(cupom)}</span>
                  <span className="block text-xs text-muted-foreground">
                    {textoDaDuracao(cupom)}
                  </span>
                </TableCell>
                <TableCell>{textoDaValidade(cupom)}</TableCell>
                <TableCell className="tabular-nums">
                  {textoDosUsos(cupom)}
                  {cupom.limiteUsos === null && (
                    <span className="block text-xs text-muted-foreground">Sem limite</span>
                  )}
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  {editarCatalogo && (
                    <>
                      <Button
                        aria-label={`Editar: ${cupom.codigo}`}
                        onClick={() => setFormulario({ cupom })}
                        size="sm"
                        type="button"
                        variant="ghost"
                      >
                        <Pencil aria-hidden="true" />
                        Editar
                      </Button>
                      <Button
                        aria-label={`${arquivado ? 'Reativar' : 'Arquivar'}: ${cupom.codigo}`}
                        disabled={arquivar.isPending}
                        onClick={() =>
                          arquivar.mutate(cupom, {
                            onSuccess: () =>
                              setAviso(
                                `${cupom.codigo}: ${arquivado ? 'reativado' : 'arquivado'}.`,
                              ),
                          })
                        }
                        size="sm"
                        type="button"
                        variant="ghost"
                      >
                        {arquivado ? 'Reativar' : 'Arquivar'}
                      </Button>
                    </>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TabelaDaLista>
        {total > 0 && (
          <Paginacao
            onChange={mudarFiltro}
            pagina={filtro.pagina}
            rotuloTamanho="Cupons por página"
            tamanho={filtro.tamanho}
            tamanhos={TAMANHOS_DA_LISTA}
            total={total}
          />
        )}
      </div>

      {opcoes.data && (
        <CupomDialog
          cupom={formulario?.cupom}
          onClose={() => setFormulario(null)}
          onSalvo={() => {
            setFormulario(null);
            setAviso(formulario?.cupom ? 'Alterações salvas.' : 'Cupom criado.');
          }}
          opcoes={opcoes.data}
          open={Boolean(formulario)}
        />
      )}
      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />
    </>
  );
}
