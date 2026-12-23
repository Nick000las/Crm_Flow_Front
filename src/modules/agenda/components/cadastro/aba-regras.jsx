/**
 * @file Aba "Regras" do cadastro da agenda (S3-A01): a regra de antecedência e limite por dia
 * (AG-06) da empresa e as exceções por recurso (que substituem a da empresa).
 */
import { useState } from 'react';
import { Plus } from 'lucide-react';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { AsyncContent, FormSkeleton } from '@/components/loading-skeletons';
import { ListaAnimada } from '@/components/motion/lista-animada';
import { ModalPresence } from '@/components/motion/modal-presence';
import { PresencaDeItens } from '@/components/motion/presenca';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

import {
  useDefinirRegraDaEmpresa,
  useRegras,
  useRemoverRegraDoRecurso,
} from '../../hooks/use-cadastro';
import { resumoDaRegra } from '../../lib/cadastro';
import { TEXTOS_CADASTRO as T } from '../../lib/cadastro-textos';
import { ExcecaoDialog } from './excecao-dialog';
import { FormDaRegra } from './form-da-regra';
import { CabecalhoDaSecao, ErroDaSecao, LinhaDoCadastro } from './secao-do-cadastro';

const R = T.regras;

/**
 * @param {{ recursos: object[], podeEditar: boolean, onAviso: (aviso: string) => void }} props
 */
export function AbaRegras({ recursos, podeEditar, onAviso }) {
  const regras = useRegras();
  const definirEmpresa = useDefinirRegraDaEmpresa();
  const remover = useRemoverRegraDoRecurso();
  const [excecao, setExcecao] = useState({ aberto: false, recurso: null });
  const [remocao, setRemocao] = useState(null);
  const dados = regras.data;
  const comExcecao = new Set((dados?.porRecurso ?? []).map((item) => item.recursoId));
  const recursoPorId = new Map(recursos.map((recurso) => [recurso.id, recurso]));
  const recursosLivres = recursos.filter((recurso) => recurso.ativo && !comExcecao.has(recurso.id));

  async function salvarEmpresa(regra) {
    try {
      await definirEmpresa.mutateAsync(regra);
      onAviso(R.sucesso);
    } catch {
      // O alerta do formulário mostra o motivo.
    }
  }

  let conteudo;

  if (regras.error && !dados) {
    conteudo = (
      <ErroDaSecao erro={regras.error} onTentar={() => void regras.refetch()} titulo={R.erro} />
    );
  } else if (dados) {
    conteudo = (
      <div className="grid gap-6">
        <section
          aria-labelledby="regra-empresa-titulo"
          className="grid gap-3 rounded-lg border border-border bg-card p-4"
        >
          <h3 className="text-sm font-semibold" id="regra-empresa-titulo">
            {R.padraoTitulo}
          </h3>
          {dados.padraoDoSistema && (
            <Alert variant="info">
              <p className="text-foreground">{R.padraoDoSistema}</p>
            </Alert>
          )}
          <FormDaRegra
            barra
            erro={definirEmpresa.error}
            key={JSON.stringify(dados.padrao)}
            onSalvar={salvarEmpresa}
            pendente={definirEmpresa.isPending}
            podeEditar={podeEditar}
            prefixo="empresa"
            regra={dados.padrao}
            salvaSemMudar={dados.padraoDoSistema}
          />
        </section>

        <section aria-labelledby="regra-excecoes-titulo" className="grid gap-3">
          <CabecalhoDaSecao
            acao={
              podeEditar && (
                <Button
                  disabled={recursosLivres.length === 0}
                  onClick={() => setExcecao({ aberto: true, recurso: null })}
                  type="button"
                  variant="outline"
                >
                  <Plus aria-hidden="true" />
                  {R.novaExcecao}
                </Button>
              )
            }
            descricao={
              recursos.length > 0 && recursosLivres.length === 0 && dados.porRecurso.length > 0
                ? `${R.excecoesDescricao} ${R.todosTemExcecao}`
                : R.excecoesDescricao
            }
            titulo={R.excecoesTitulo}
          />
          {dados.porRecurso.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border-strong/70 px-3 py-4 text-center text-sm text-muted-foreground">
              {R.semExcecoes}
            </p>
          ) : (
            <ListaAnimada
              className="relative grid gap-2"
              entrar={false}
              ordem={dados.porRecurso.map((item) => item.recursoId)}
            >
              <PresencaDeItens>
                {dados.porRecurso.map((item) => {
                  const recurso = recursoPorId.get(item.recursoId);

                  return (
                    <LinhaDoCadastro
                      acoes={
                        podeEditar && (
                          <>
                            <Button
                              onClick={() =>
                                setExcecao({
                                  aberto: true,
                                  recurso: recurso ?? { id: item.recursoId, nome: '—' },
                                })
                              }
                              size="sm"
                              type="button"
                              variant="outline"
                            >
                              {T.editar}
                            </Button>
                            <Button
                              onClick={() =>
                                setRemocao(recurso ?? { id: item.recursoId, nome: '—' })
                              }
                              size="sm"
                              type="button"
                              variant="destructive"
                            >
                              {R.removerExcecao}
                            </Button>
                          </>
                        )
                      }
                      id={item.recursoId}
                      key={item.recursoId}
                    >
                      <p className="text-sm font-medium">{recurso?.nome ?? '—'}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{resumoDaRegra(item)}</p>
                    </LinhaDoCadastro>
                  );
                })}
              </PresencaDeItens>
            </ListaAnimada>
          )}
        </section>
      </div>
    );
  }

  const regraDoRecursoAberto = excecao.recurso
    ? dados?.porRecurso.find((item) => item.recursoId === excecao.recurso.id)
    : null;

  return (
    <div className="grid gap-4">
      <CabecalhoDaSecao descricao={R.descricao} titulo={R.titulo} />
      <AsyncContent loading={regras.isPending} skeleton={<FormSkeleton fields={3} />}>
        {conteudo}
      </AsyncContent>

      {dados && (
        <ExcecaoDialog
          aberto={excecao.aberto}
          onAbertoChange={(aberto) => !aberto && setExcecao({ aberto: false, recurso: null })}
          onConcluido={onAviso}
          recursoFixo={excecao.recurso}
          recursosLivres={recursosLivres}
          regraInicial={regraDoRecursoAberto ?? dados.padrao}
        />
      )}

      <ModalPresence>
        {remocao && (
          <ConfirmationDialog
            confirmLabel={R.confirmarRemover.rotulo}
            description={R.confirmarRemover.descricao}
            onClose={() => setRemocao(null)}
            onConfirm={async () => {
              await remover.mutateAsync(remocao.id);
              onAviso(R.sucessoRemovida);
            }}
            pendingLabel={R.confirmarRemover.pendente}
            title={R.confirmarRemover.titulo(remocao.nome)}
          />
        )}
      </ModalPresence>
    </div>
  );
}
