/**
 * @file Aba "Serviços" do cadastro da agenda (S3-A01): nome, duração, intervalo e quem atende,
 * com criar, editar, ativar/desativar e excluir (com confirmação).
 */
import { useState } from 'react';
import { ClipboardList, Plus } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent } from '@/components/loading-skeletons';
import { ListaSkeleton } from '@/components/loading-skeletons-telas';
import { VazioOuLista } from '@/components/motion/lista-que-abre';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Recolhivel } from '@/components/motion/recolhivel';
import { TextoCortado } from '@/components/texto-cortado';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import {
  useEditarServico,
  useExcluirServico,
  useServicosDoCadastro,
} from '../../hooks/use-cadastro';
import { formatarDuracao } from '../../lib/cadastro';
import { TEXTOS_CADASTRO as T } from '../../lib/cadastro-textos';
import {
  CabecalhoDaSecao,
  ErroDaSecao,
  LinhaDoCadastro,
  ListaDoCadastro,
} from './secao-do-cadastro';
import { ServicoDialog } from './servico-dialog';

const S = T.servicos;

/**
 * @param {{ recursos: object[], podeEditar: boolean, onAviso: (aviso: string) => void }} props
 *   `recursos`: todos os recursos do cadastro (ativos e inativos)
 */
export function AbaServicos({ recursos, podeEditar, onAviso }) {
  const servicos = useServicosDoCadastro();
  const editar = useEditarServico();
  const excluir = useExcluirServico();
  const [formulario, setFormulario] = useState({ aberto: false, servico: null });
  const [confirmacao, setConfirmacao] = useState(null);
  const [erroAoAtivar, setErroAoAtivar] = useState(null);
  const itens = servicos.data?.itens ?? [];
  const semRecursos = recursos.length === 0;

  const abrir = (servico) => setFormulario({ aberto: true, servico });

  async function ativar(servico) {
    setErroAoAtivar(null);

    try {
      await editar.mutateAsync({ id: servico.id, corpo: { ativo: true } });
      onAviso(S.sucessoAtivado);
    } catch (erro) {
      setErroAoAtivar(erro);
    }
  }

  let conteudo;

  if (servicos.error && !servicos.data) {
    conteudo = (
      <ErroDaSecao erro={servicos.error} onTentar={() => void servicos.refetch()} titulo={S.erro} />
    );
  } else {
    conteudo = (
      <VazioOuLista
        aviso={
          <EmptyState
            action={
              podeEditar &&
              !semRecursos && (
                <Button onClick={() => abrir(null)} type="button">
                  <Plus aria-hidden="true" />
                  {S.novo}
                </Button>
              )
            }
            description={semRecursos ? S.precisaDeRecurso : S.vazioDescricao}
            icon={ClipboardList}
            title={S.vazioTitulo}
          />
        }
        vazio={itens.length === 0}
      >
        <ListaDoCadastro ordem={itens.map((item) => item.id)}>
          {itens.map((servico) => (
            <LinhaDoCadastro
              acoes={
                podeEditar && (
                  <>
                    <Button
                      onClick={() => abrir(servico)}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      {T.editar}
                    </Button>
                    {servico.ativo ? (
                      <Button
                        onClick={() => setConfirmacao({ acao: 'desativar', servico })}
                        size="sm"
                        type="button"
                        variant="outline"
                      >
                        {S.desativar}
                      </Button>
                    ) : (
                      <Button
                        loading={editar.isPending && editar.variables?.id === servico.id}
                        onClick={() => void ativar(servico)}
                        size="sm"
                        type="button"
                        variant="outline"
                      >
                        {S.ativar}
                      </Button>
                    )}
                    <Button
                      onClick={() => setConfirmacao({ acao: 'excluir', servico })}
                      size="sm"
                      type="button"
                      variant="destructive"
                    >
                      {T.excluir}
                    </Button>
                  </>
                )
              }
              inativo={!servico.ativo}
              id={servico.id}
              key={servico.id}
            >
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <TextoCortado className="min-w-0 truncate text-sm font-medium">
                  {servico.nome}
                </TextoCortado>
                {!servico.ativo && <Badge variant="secondary">{T.inativo}</Badge>}
                {servico.recursoIds.length === 0 && servico.ativo && (
                  <Badge variant="warning">{S.atendidoPor(0)}</Badge>
                )}
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {S.duracao(formatarDuracao(servico.duracaoMinutos))} ·{' '}
                {servico.intervaloMinutos > 0
                  ? S.intervalo(formatarDuracao(servico.intervaloMinutos))
                  : S.semIntervalo}
                {servico.recursoIds.length > 0 && ` · ${S.atendidoPor(servico.recursoIds.length)}`}
              </p>
              {servico.descricao && (
                <TextoCortado as="p" className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                  {servico.descricao}
                </TextoCortado>
              )}
            </LinhaDoCadastro>
          ))}
        </ListaDoCadastro>
      </VazioOuLista>
    );
  }

  const confirmar = confirmacao?.acao === 'excluir' ? S.confirmarExcluir : S.confirmarDesativar;
  const algumSemAtendente = itens.some(
    (servico) => servico.ativo && servico.recursoIds.length === 0,
  );

  return (
    <div className="grid gap-4">
      <CabecalhoDaSecao
        acao={
          podeEditar &&
          (servicos.isPending || itens.length > 0) && (
            // Já no carregamento: chegando depois, empurraria a lista.
            <Button disabled={servicos.isPending} onClick={() => abrir(null)} type="button">
              <Plus aria-hidden="true" />
              {S.novo}
            </Button>
          )
        }
        descricao={S.descricao}
        titulo={S.titulo}
      />
      <Recolhivel aberto={algumSemAtendente} className="-mb-4">
        <div className="pb-4">
          <Alert variant="warning">
            <p className="text-foreground">{S.ninguemAtende}</p>
          </Alert>
        </div>
      </Recolhivel>
      <ApiErrorAlert error={erroAoAtivar} title={S.erro} />
      <AsyncContent loading={servicos.isPending} skeleton={<ListaSkeleton linhas={3} />}>
        {conteudo}
      </AsyncContent>

      <ServicoDialog
        aberto={formulario.aberto}
        onAbertoChange={(aberto) => !aberto && setFormulario({ aberto: false, servico: null })}
        onConcluido={onAviso}
        recursos={recursos}
        servico={formulario.servico}
      />

      <ModalPresence>
        {confirmacao && (
          <ConfirmationDialog
            confirmLabel={confirmar.rotulo}
            description={confirmar.descricao}
            onClose={() => setConfirmacao(null)}
            onConfirm={async () => {
              if (confirmacao.acao === 'excluir') {
                await excluir.mutateAsync(confirmacao.servico.id);
                onAviso(S.sucessoExcluido);
              } else {
                await editar.mutateAsync({ id: confirmacao.servico.id, corpo: { ativo: false } });
                onAviso(S.sucessoDesativado);
              }
            }}
            pendingLabel={confirmar.pendente}
            title={confirmar.titulo(confirmacao.servico.nome)}
          />
        )}
      </ModalPresence>
    </div>
  );
}
