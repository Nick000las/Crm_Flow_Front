/**
 * @file Planos (`/assinaturas/planos`) e add-ons (`/assinaturas/addons`) da Matiz (M9.1): lista,
 * formulário, histórico de versões, arquivar e reativar. Editar é só do DONO; o OPERADOR consulta.
 */
import { useState } from 'react';
import { History, Package, Pencil, Plus } from 'lucide-react';

import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TableCell, TableRow } from '@/components/ui/table';
import { textoDeCentavos } from '@/lib/dinheiro';

import { editarItem } from '../api/assinaturas.api';
import { ErroAoSalvar } from '../components/erro-ao-salvar';
import { ItemDialog } from '../components/item-dialog';
import { MostrarArquivados } from '../components/mostrar-arquivados';
import { TabelaDaLista } from '../components/tabela';
import { VersoesSheet } from '../components/versoes-sheet';
import { useGravacao, useItens, useOpcoes } from '../hooks/use-assinaturas';
import { TEXTOS_DO_TIPO } from '../lib/catalogo';

const COLUNAS = ['Nome', 'Mensal', 'Anual', 'Versão', ''];

/** @param {{ tipo: 'planos' | 'addons' }} props use `key={tipo}`: cada tipo tem o próprio estado */
export default function CatalogoPage({ tipo }) {
  const textos = TEXTOS_DO_TIPO[tipo];
  const [comArquivados, setComArquivados] = useState(false);
  // `{ item }` edita; `{}` cria.
  const [formulario, setFormulario] = useState(null);
  const [historico, setHistorico] = useState(null);
  const [aviso, setAviso] = useState(null);
  const opcoes = useOpcoes();
  const lista = useItens(tipo, comArquivados);
  const arquivar = useGravacao((api, item) =>
    editarItem(api, tipo, item.id, { arquivado: !item.arquivado }),
  );
  const { editarCatalogo } = opcoes.permissoes;
  const itens = lista.data ?? [];

  return (
    <>
      <PageHeader
        actions={
          editarCatalogo && (
            <Button onClick={() => setFormulario({})} type="button">
              <Plus aria-hidden="true" />
              Novo {textos.um}
            </Button>
          )
        }
        description={textos.descricao}
        eyebrow="Assinaturas"
        title={textos.titulo}
      />
      <MostrarArquivados ligado={comArquivados} onMudar={setComArquivados} />
      <div className="grid gap-3" data-tour="assinaturas-lista">
        <ErroAoSalvar
          error={opcoes.error}
          title="Não foi possível carregar as opções do formulário"
        />
        <ErroAoSalvar error={arquivar.error} title="Não foi possível arquivar ou reativar" />
        <TabelaDaLista
          colunas={COLUNAS}
          consulta={lista}
          rotulo={textos.titulo}
          vazio={
            itens.length === 0 ? (
              <EmptyState
                description={
                  editarCatalogo ? textos.vazio : 'Só o responsável pela conta cria e altera.'
                }
                icon={Package}
                title={`Nenhum ${textos.um}`}
              />
            ) : null
          }
        >
          {itens.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="min-w-48">
                <span className="flex flex-wrap items-center gap-2 font-medium">
                  {item.nome}
                  {item.arquivado && <Badge variant="outline">Arquivado</Badge>}
                </span>
                {item.descricao && (
                  <span className="line-clamp-2 text-xs whitespace-normal text-muted-foreground">
                    {item.descricao}
                  </span>
                )}
              </TableCell>
              <TableCell className="tabular-nums">
                {textoDeCentavos(item.versao.mensalCentavos)}
              </TableCell>
              <TableCell className="tabular-nums">
                {textoDeCentavos(item.versao.anualCentavos)}
              </TableCell>
              <TableCell className="tabular-nums">{item.versao.numero}</TableCell>
              <TableCell className="text-right whitespace-nowrap">
                <Button
                  aria-label={`Condições e versões: ${item.nome}`}
                  onClick={() => setHistorico(item)}
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  <History aria-hidden="true" />
                  Condições e versões
                </Button>
                {editarCatalogo && (
                  <>
                    <Button
                      aria-label={`Editar: ${item.nome}`}
                      onClick={() => setFormulario({ item })}
                      size="sm"
                      type="button"
                      variant="ghost"
                    >
                      <Pencil aria-hidden="true" />
                      Editar
                    </Button>
                    <Button
                      aria-label={`${item.arquivado ? 'Reativar' : 'Arquivar'}: ${item.nome}`}
                      disabled={arquivar.isPending}
                      onClick={() =>
                        arquivar.mutate(item, {
                          onSuccess: () =>
                            setAviso(
                              item.arquivado
                                ? `${item.nome}: reativado.`
                                : `${item.nome}: arquivado. Quem já assina não é afetado.`,
                            ),
                        })
                      }
                      size="sm"
                      type="button"
                      variant="ghost"
                    >
                      {item.arquivado ? 'Reativar' : 'Arquivar'}
                    </Button>
                  </>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TabelaDaLista>
      </div>

      {opcoes.data && (
        <ItemDialog
          item={formulario?.item}
          onClose={() => setFormulario(null)}
          onSalvo={() => {
            setFormulario(null);
            setAviso(formulario?.item ? 'Alterações salvas.' : `Novo ${textos.um} criado.`);
          }}
          opcoes={opcoes.data}
          open={Boolean(formulario)}
          tipo={tipo}
        />
      )}
      <VersoesSheet
        item={historico}
        modulos={opcoes.data?.modulos ?? []}
        onClose={() => setHistorico(null)}
        tipo={tipo}
      />
      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />
    </>
  );
}
