/**
 * @file Aba "Recursos" do cadastro da agenda (S3-A01): lista por tipo (profissionais, salas e
 * unidades), com criar, editar, ativar/desativar e excluir (com confirmação).
 */
import { useState } from 'react';
import { Plus, Users } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent } from '@/components/loading-skeletons';
import { ListaSkeleton } from '@/components/loading-skeletons-telas';
import { VazioOuLista } from '@/components/motion/lista-que-abre';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Presenca } from '@/components/motion/presenca';
import { ItemRecolhivel, ListaRecolhivel } from '@/components/motion/recolhivel';
import { TextoCortado } from '@/components/texto-cortado';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { useEditarRecurso, useExcluirRecurso } from '../../hooks/use-cadastro';
import { agruparRecursosPorTipo } from '../../lib/cadastro';
import { TEXTOS_CADASTRO as T } from '../../lib/cadastro-textos';
import { RecursoDialog } from './recurso-dialog';
import {
  CabecalhoDaSecao,
  ErroDaSecao,
  LinhaDoCadastro,
  ListaDoCadastro,
} from './secao-do-cadastro';

const R = T.recursos;

/**
 * @param {{ recursos: import('@tanstack/react-query').UseQueryResult<any>, podeEditar: boolean,
 *   onAviso: (aviso: string) => void }} props
 */
export function AbaRecursos({ recursos, podeEditar, onAviso }) {
  const editar = useEditarRecurso();
  const excluir = useExcluirRecurso();
  const [formulario, setFormulario] = useState({ aberto: false, recurso: null });
  const [confirmacao, setConfirmacao] = useState(null);
  const [erroAoAtivar, setErroAoAtivar] = useState(null);
  const itens = recursos.data?.itens ?? [];
  const nomeDe = new Map(itens.map((recurso) => [recurso.id, recurso.nome]));
  const unidades = itens.filter((recurso) => recurso.tipo === 'unidade');

  const abrir = (recurso) => setFormulario({ aberto: true, recurso });

  async function ativar(recurso) {
    setErroAoAtivar(null);

    try {
      await editar.mutateAsync({ id: recurso.id, corpo: { ativo: true } });
      onAviso(R.sucessoAtivado);
    } catch (erro) {
      setErroAoAtivar(erro);
    }
  }

  let conteudo;

  if (recursos.error && !recursos.data) {
    conteudo = (
      <ErroDaSecao erro={recursos.error} onTentar={() => void recursos.refetch()} titulo={R.erro} />
    );
  } else {
    const grupos = agruparRecursosPorTipo(itens);

    conteudo = (
      <VazioOuLista
        aviso={
          <EmptyState
            action={
              podeEditar && (
                <Button onClick={() => abrir(null)} type="button">
                  <Plus aria-hidden="true" />
                  {R.novo}
                </Button>
              )
            }
            description={R.vazioDescricao}
            icon={Users}
            title={R.vazioTitulo}
          />
        }
        vazio={itens.length === 0}
      >
        <div className="-mb-5">
          <ListaRecolhivel ids={grupos.map((grupo) => grupo.tipo)}>
            {grupos.map((grupo) => (
              <ItemRecolhivel aria-label={R.tiposPlural[grupo.tipo]} key={grupo.tipo} role="region">
                <div className="grid gap-2 pb-5">
                  <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    {R.tiposPlural[grupo.tipo]} ({grupo.itens.length})
                  </h3>
                  <ListaDoCadastro ordem={grupo.itens.map((item) => item.id)}>
                    {grupo.itens.map((recurso) => (
                      <LinhaDoCadastro
                        acoes={
                          podeEditar && (
                            <>
                              <Button
                                onClick={() => abrir(recurso)}
                                size="sm"
                                type="button"
                                variant="outline"
                              >
                                {T.editar}
                              </Button>
                              {recurso.ativo ? (
                                <Button
                                  onClick={() => setConfirmacao({ acao: 'desativar', recurso })}
                                  size="sm"
                                  type="button"
                                  variant="outline"
                                >
                                  {R.desativar}
                                </Button>
                              ) : (
                                <Button
                                  loading={editar.isPending && editar.variables?.id === recurso.id}
                                  onClick={() => void ativar(recurso)}
                                  size="sm"
                                  type="button"
                                  variant="outline"
                                >
                                  {R.ativar}
                                </Button>
                              )}
                              <Button
                                onClick={() => setConfirmacao({ acao: 'excluir', recurso })}
                                size="sm"
                                type="button"
                                variant="destructive"
                              >
                                {T.excluir}
                              </Button>
                            </>
                          )
                        }
                        inativo={!recurso.ativo}
                        id={recurso.id}
                        key={recurso.id}
                      >
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <TextoCortado className="min-w-0 truncate text-sm font-medium">
                            {recurso.nome}
                          </TextoCortado>
                          <Presenca as="span" deslocar={false} visivel={!recurso.ativo}>
                            <Badge variant="secondary">{T.inativo}</Badge>
                          </Presenca>
                          {recurso.usuarioId && (
                            <Badge variant="outline">{R.ligadoAoUsuario}</Badge>
                          )}
                        </div>
                        {recurso.unidadeId && nomeDe.has(recurso.unidadeId) && (
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {R.daUnidade(nomeDe.get(recurso.unidadeId))}
                          </p>
                        )}
                        {recurso.descricao && (
                          <TextoCortado
                            as="p"
                            className="mt-0.5 line-clamp-2 text-xs text-muted-foreground"
                          >
                            {recurso.descricao}
                          </TextoCortado>
                        )}
                      </LinhaDoCadastro>
                    ))}
                  </ListaDoCadastro>
                </div>
              </ItemRecolhivel>
            ))}
          </ListaRecolhivel>
        </div>
      </VazioOuLista>
    );
  }

  const confirmar = confirmacao?.acao === 'excluir' ? R.confirmarExcluir : R.confirmarDesativar;

  return (
    <div className="grid gap-4">
      <CabecalhoDaSecao
        acao={
          podeEditar &&
          (recursos.isPending || itens.length > 0) && (
            // Já no carregamento: chegando depois, empurraria a lista.
            <Button disabled={recursos.isPending} onClick={() => abrir(null)} type="button">
              <Plus aria-hidden="true" />
              {R.novo}
            </Button>
          )
        }
        descricao={R.descricao}
        titulo={R.titulo}
      />
      <ApiErrorAlert error={erroAoAtivar} title={R.erro} />
      <AsyncContent loading={recursos.isPending} skeleton={<ListaSkeleton linhas={3} />}>
        {conteudo}
      </AsyncContent>

      <RecursoDialog
        aberto={formulario.aberto}
        onAbertoChange={(aberto) => !aberto && setFormulario({ aberto: false, recurso: null })}
        onConcluido={onAviso}
        recurso={formulario.recurso}
        unidades={unidades}
      />

      <ModalPresence>
        {confirmacao && (
          <ConfirmationDialog
            confirmLabel={confirmar.rotulo}
            description={confirmar.descricao}
            onClose={() => setConfirmacao(null)}
            onConfirm={async () => {
              if (confirmacao.acao === 'excluir') {
                await excluir.mutateAsync(confirmacao.recurso.id);
                onAviso(R.sucessoExcluido);
              } else {
                await editar.mutateAsync({ id: confirmacao.recurso.id, corpo: { ativo: false } });
                onAviso(R.sucessoDesativado);
              }
            }}
            pendingLabel={confirmar.pendente}
            title={confirmar.titulo(confirmacao.recurso.nome)}
          />
        )}
      </ModalPresence>
    </div>
  );
}
