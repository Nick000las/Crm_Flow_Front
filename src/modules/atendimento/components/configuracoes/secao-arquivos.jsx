/**
 * @file Seção "Arquivos" das Configurações do Atendimento (S2-D01, RESP-12): a biblioteca de
 * arquivos que a equipe e o bot podem enviar ao cliente. Lista, envio com arrastar e soltar,
 * "quando enviar", arquivar, remover, limites e uso do espaço. Só DONO gerencia (o back confere).
 */
import { useState } from 'react';
import { FolderOpen } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent } from '@/components/loading-skeletons';
import { ListaQueAbre, VazioOuLista } from '@/components/motion/lista-que-abre';
import { ModalPresence } from '@/components/motion/modal-presence';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { StatusToast } from '@/components/status-toast';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { TooltipProvider } from '@/components/ui/tooltip';
import { isAccessError } from '@/services/api-error';

import {
  useAbrirArquivoEnviavel,
  useArquivosEnviaveis,
  useEditarArquivoEnviavel,
  useRemoverArquivoEnviavel,
} from '../../hooks/use-arquivos-enviaveis';
import {
  ARQUIVOS_NO_PROMPT_DO_BOT,
  botNaoEnxergaTodos,
  filtrarArquivos,
  FILTROS,
  limitesEmTexto,
  usoDaBiblioteca,
  validarArquivoEscolhido,
} from '../../lib/arquivos-enviaveis';
import { TEXTOS_ARQUIVOS as T } from '../../lib/arquivos-enviaveis-textos';
import { AreaDeSoltarArquivo } from './area-de-soltar-arquivo';
import { DialogArquivoEnviavel } from './dialog-arquivo-enviavel';
import { ArquivosEsqueleto } from './esqueletos-das-secoes';
import { LinhaDoArquivo } from './linha-do-arquivo';

/** Uso do espaço: barra e texto, com o aviso quando enche. */
function UsoDaBiblioteca({ uso }) {
  return (
    <div className="grid gap-1.5">
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{T.usoRotulo}</span>
        <span className="tabular-nums">{uso.texto}</span>
      </div>
      <div
        aria-label={T.usoRotulo}
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={uso.percentual}
        className="h-1.5 overflow-hidden rounded-full bg-muted"
        role="progressbar"
      >
        <div
          className={`h-full rounded-full ${uso.percentual >= 90 ? 'bg-destructive' : 'bg-primary'}`}
          style={{ width: `${uso.percentual}%` }}
        />
      </div>
    </div>
  );
}

export function SecaoArquivos() {
  const { data: biblioteca, isPending, error } = useArquivosEnviaveis();
  const editar = useEditarArquivoEnviavel();
  const remover = useRemoverArquivoEnviavel();
  const abrir = useAbrirArquivoEnviavel();
  const [aviso, setAviso] = useState('');
  const [avisoDoArquivo, setAvisoDoArquivo] = useState('');
  const [filtro, setFiltro] = useState(FILTROS.TODOS);
  const [dialog, setDialog] = useState({ aberto: false, arquivo: null, item: null, abertura: 0 });
  const [removendo, setRemovendo] = useState(null);

  const itens = biblioteca?.itens ?? [];
  const limites = biblioteca?.limites;
  const uso = usoDaBiblioteca(biblioteca?.uso, limites);
  const noLimite = uso.noLimiteDeArquivos || uso.noLimiteDeEspaco;
  const visiveis = filtrarArquivos(itens, filtro);

  function escolher(arquivo, varios) {
    setAviso('');

    const conferido = validarArquivoEscolhido(arquivo, limites);

    if (!conferido.ok) {
      setAvisoDoArquivo(conferido.motivo);

      return;
    }

    setAvisoDoArquivo(varios ? T.erros.umSo : '');
    setDialog((atual) => ({ aberto: true, arquivo, item: null, abertura: atual.abertura + 1 }));
  }

  function editarItem(item) {
    setAviso('');
    setDialog((atual) => ({ aberto: true, arquivo: null, item, abertura: atual.abertura + 1 }));
  }

  function alternarEstado(item) {
    const arquivando = item.estado === 'ativo';

    editar.mutate(
      { id: item.id, corpo: { estado: arquivando ? 'arquivado' : 'ativo' } },
      { onSuccess: () => setAviso(arquivando ? T.avisos.arquivado : T.avisos.reativado) },
    );
  }

  async function confirmarRemocao() {
    await remover.mutateAsync(removendo.id);
    setAviso(T.avisos.removido);
  }

  const dica = T.soltarAjuda(limitesEmTexto(limites));
  let conteudo = null;

  if (error) {
    conteudo = isAccessError(error) ? (
      <AcessoIndisponivel error={error} />
    ) : (
      <ApiErrorAlert error={error} />
    );
  } else if (biblioteca) {
    conteudo = (
      <Card as="section" aria-label={T.titulo} className="overflow-hidden p-0" layout="plain">
        <div className="grid gap-3 border-b border-border px-5 py-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="grid min-w-0 gap-0.5">
              <h3 className="text-sm font-semibold text-foreground">{T.titulo}</h3>
              <p className="max-w-2xl text-xs text-muted-foreground">{T.descricao}</p>
            </div>
          </div>
          <UsoDaBiblioteca uso={uso} />
          {uso.noLimiteDeArquivos && (
            <Alert variant="warning">{T.limiteDeArquivos(uso.maxArquivos)}</Alert>
          )}
          {!uso.noLimiteDeArquivos && uso.noLimiteDeEspaco && (
            <Alert variant="warning">{T.limiteDeEspaco}</Alert>
          )}
          {botNaoEnxergaTodos(biblioteca.uso.ativos) && (
            <Alert variant="warning">{T.avisoBot(ARQUIVOS_NO_PROMPT_DO_BOT)}</Alert>
          )}
          {avisoDoArquivo && <Alert variant="destructive">{avisoDoArquivo}</Alert>}
          <AreaDeSoltarArquivo
            compacto={itens.length > 0}
            desabilitado={noLimite}
            dica={dica}
            onArquivo={escolher}
          />
        </div>

        <VazioOuLista
          vazio={itens.length === 0}
          aviso={
            <EmptyState
              className="rounded-none border-0 bg-transparent px-5 py-10"
              description={T.vazioDescricao}
              icon={FolderOpen}
              title={T.vazioTitulo}
            />
          }
        >
          <div
            aria-label={T.filtroRotulo}
            className="flex flex-wrap items-center gap-1.5 border-b border-border px-5 py-2.5"
            role="group"
          >
            {Object.values(FILTROS).map((chave) => (
              <Button
                aria-pressed={filtro === chave}
                key={chave}
                onClick={() => setFiltro(chave)}
                size="sm"
                type="button"
                variant={filtro === chave ? 'secondary' : 'ghost'}
              >
                {T.filtros[chave]}
              </Button>
            ))}
          </div>
          <TrocaDeConteudo chave={filtro}>
            <VazioOuLista
              key={filtro}
              vazio={visiveis.length === 0}
              aviso={
                <p className="px-5 py-8 text-center text-sm text-muted-foreground">
                  {T.semResultado}
                </p>
              }
            >
              <ListaQueAbre
                className="divide-y divide-border"
                ordem={visiveis.map((item) => item.id)}
              >
                {visiveis.map((item) => (
                  <LinhaDoArquivo
                    item={item}
                    key={item.id}
                    onAbrir={(alvo) => abrir.mutate(alvo.id)}
                    onAlternarEstado={alternarEstado}
                    onEditar={editarItem}
                    onRemover={setRemovendo}
                  />
                ))}
              </ListaQueAbre>
            </VazioOuLista>
          </TrocaDeConteudo>
        </VazioOuLista>
      </Card>
    );
  }

  return (
    <TooltipProvider>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
      <div className="grid gap-3">
        {editar.error && <ApiErrorAlert error={editar.error} />}
        {abrir.error && <Alert variant="destructive">{T.abrirErro}</Alert>}
        <AsyncContent
          loading={isPending && !error}
          skeleton={<ArquivosEsqueleto label={T.carregando} />}
        >
          {conteudo}
        </AsyncContent>
      </div>

      <DialogArquivoEnviavel
        abertura={dialog.abertura}
        arquivo={dialog.arquivo}
        item={dialog.item}
        limites={limites}
        onOpenChange={(aberto) => setDialog((atual) => ({ ...atual, aberto }))}
        onSalvo={setAviso}
        open={dialog.aberto}
      />

      <ModalPresence>
        {removendo && (
          <ConfirmationDialog
            cancelLabel={T.cancelar}
            confirmLabel={T.confirmarRemocaoAcao}
            description={T.confirmarRemocaoDescricao(removendo.nome)}
            onClose={() => setRemovendo(null)}
            onConfirm={confirmarRemocao}
            pendingLabel={T.removendo}
            title={T.confirmarRemocaoTitulo}
          />
        )}
      </ModalPresence>
    </TooltipProvider>
  );
}
