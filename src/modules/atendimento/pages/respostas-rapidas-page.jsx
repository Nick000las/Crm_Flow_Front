/**
 * @file Gestão das respostas rápidas (`/atendimento/respostas-rapidas`, S2-G03, INB-05): o
 * catálogo da empresa com criar, editar, desativar e apagar. Só o DONO gerencia; a equipe usa
 * digitando "/" no campo de resposta do inbox. Estados vazio, carregando e erro explicam o que
 * fazer, e a lista não rola de lado no celular.
 */
import { useState } from 'react';
import { Plus, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent, LinhasSkeleton } from '@/components/loading-skeletons';
import { ListaQueAbre, VazioOuLista } from '@/components/motion/lista-que-abre';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Presenca } from '@/components/motion/presenca';
import { ItemRecolhivel } from '@/components/motion/recolhivel';
import { PageHeader } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { TextoCortado } from '@/components/texto-cortado';
import { Button, buttonVariants } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useRecarregarSessaoAoAbrir } from '@/hooks/use-recarregar-sessao';
import { useAuth } from '@/hooks/useAuth';
import { isAccessError } from '@/services/api-error';

import { AbasDoTitulo } from '../components/abas-da-pagina';
import { RespostaRapidaDialog } from '../components/resposta-rapida-dialog';
import { ROTAS_ATENDIMENTO } from '../constants';
import {
  useApagarRespostaRapida,
  useEditarRespostaRapida,
  useRespostasRapidas,
} from '../inbox/hooks/use-respostas-rapidas';
import { podeGerenciarRespostas } from '../inbox/lib/respostas-rapidas';
import { TEXTOS_RESPOSTAS_RAPIDAS as T } from '../inbox/lib/respostas-rapidas-textos';
import {
  LIMITES_DAS_RESPOSTAS_RAPIDAS,
  PAPEIS_QUE_GERENCIAM_RESPOSTAS,
} from '../inbox/respostas-rapidas-constants';

/** Uma resposta: atalho, título, trecho do texto, situação e as ações. Empilha no celular. */
function LinhaDaResposta({ resposta, onEditar, onApagar, onAviso }) {
  const editar = useEditarRespostaRapida();
  const ativa = resposta.ativa;

  function alternar() {
    editar.mutate(
      { id: resposta.id, parcial: { ativa: !ativa } },
      {
        onSuccess: () =>
          onAviso(ativa ? T.desativadaAviso(resposta.atalho) : T.reativadaAviso(resposta.atalho)),
        onError: (erro) => onAviso(erro?.message || T.erroAoMudar),
      },
    );
  }

  return (
    <ItemRecolhivel as="li" data-item-animado={resposta.id} data-resposta-id={resposta.id}>
      <div className="pb-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-border bg-card px-3 py-2.5">
          <div className="grid min-w-0 flex-1 basis-56 gap-0.5 max-sm:basis-full">
            <p className="flex min-w-0 items-center gap-2 text-sm">
              <span className="font-semibold">/{resposta.atalho}</span>
              <TextoCortado className="truncate text-muted-foreground">
                {resposta.titulo}
              </TextoCortado>
            </p>
            <TextoCortado as="p" className="line-clamp-2 text-xs text-muted-foreground">
              {resposta.texto}
            </TextoCortado>
          </div>
          <div className="flex items-center gap-2 text-xs max-sm:mr-auto">
            <Switch
              aria-label={ativa ? T.desativarAria(resposta.atalho) : T.ativarAria(resposta.atalho)}
              checked={ativa}
              disabled={editar.isPending}
              onCheckedChange={alternar}
            />
            <span className={ativa ? 'text-foreground' : 'text-muted-foreground'}>
              {ativa ? T.ativa : T.desativada}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              aria-label={T.editarAria(resposta.atalho)}
              onClick={() => onEditar(resposta)}
              size="sm"
              type="button"
              variant="outline"
            >
              {T.editar}
            </Button>
            <Button
              aria-label={T.apagarAria(resposta.atalho)}
              onClick={() => onApagar(resposta)}
              size="sm"
              type="button"
              variant="ghost"
            >
              {T.apagar}
            </Button>
          </div>
        </div>
      </div>
    </ItemRecolhivel>
  );
}

/** Confirma antes de apagar: não dá para desfazer. */
function ConfirmarApagar({ resposta, onFechar, onAviso }) {
  const apagar = useApagarRespostaRapida();

  return (
    <ConfirmationDialog
      cancelLabel={T.cancelar}
      confirmLabel={T.apagar}
      description={T.apagarDescricao(resposta.atalho)}
      error={apagar.error ? apagar.error.message || T.erroAoMudar : ''}
      onClose={onFechar}
      onConfirm={async () => {
        await apagar.mutateAsync(resposta.id);
        onAviso(T.apagadaAviso(resposta.atalho));
      }}
      pendingLabel={T.apagando}
      title={T.apagarTitulo}
    />
  );
}

export default function RespostasRapidasPage() {
  useRecarregarSessaoAoAbrir();

  const { user } = useAuth();
  const podeGerenciar = podeGerenciarRespostas(user?.role, PAPEIS_QUE_GERENCIAM_RESPOSTAS);
  const { data, isPending, error, refetch } = useRespostasRapidas({
    incluirDesativadas: true,
    habilitado: podeGerenciar,
  });
  const [dialog, setDialog] = useState({ aberto: false, resposta: null, abertura: 0 });
  const [apagando, setApagando] = useState(null);
  const [aviso, setAviso] = useState('');
  const respostas = data?.itens ?? [];
  const limite = data?.limite || LIMITES_DAS_RESPOSTAS_RAPIDAS.POR_TENANT;
  const cheio = respostas.length >= limite;

  if (!podeGerenciar) {
    return (
      <EmptyState description={T.semAcessoDescricao} icon={Zap} title={T.semAcessoTitulo}>
        <Link className={buttonVariants({ variant: 'outline' })} to={ROTAS_ATENDIMENTO.INBOX}>
          {T.irParaInbox}
        </Link>
      </EmptyState>
    );
  }

  function abrir(resposta = null) {
    setAviso('');
    setDialog((atual) => ({ aberto: true, resposta, abertura: atual.abertura + 1 }));
  }

  const botaoNova = (
    <Button disabled={cheio} onClick={() => abrir(null)} type="button">
      <Plus aria-hidden="true" data-icon="inline-start" />
      {T.nova}
    </Button>
  );

  let conteudo = null;

  if (error) {
    conteudo = (
      <div className="grid gap-3">
        {isAccessError(error) ? (
          <AcessoIndisponivel error={error} />
        ) : (
          <ApiErrorAlert error={error} title={T.erroCarregarTela} />
        )}
        <Button onClick={() => void refetch()} type="button" variant="outline">
          {T.tentarDeNovo}
        </Button>
      </div>
    );
  } else if (data) {
    conteudo = (
      <VazioOuLista
        vazio={respostas.length === 0}
        aviso={
          <EmptyState description={T.vazioDescricao} icon={Zap} title={T.vazioTitulo}>
            {botaoNova}
          </EmptyState>
        }
      >
        <div className="grid gap-3">
          <p
            className="text-xs text-muted-foreground"
            data-uso-do-catalogo=""
            role={cheio ? 'alert' : undefined}
          >
            {cheio ? T.limiteAtingido(limite) : T.usoDoLimite(respostas.length, limite)}
          </p>
          <ListaQueAbre
            aria-label={T.titulo}
            className="-mb-2"
            ordem={respostas.map((item) => item.id)}
          >
            {respostas.map((resposta) => (
              <LinhaDaResposta
                key={resposta.id}
                onApagar={setApagando}
                onAviso={setAviso}
                onEditar={abrir}
                resposta={resposta}
              />
            ))}
          </ListaQueAbre>
        </div>
      </VazioOuLista>
    );
  }

  return (
    <>
      <PageHeader
        actions={
          <Presenca deslocar={false} visivel={!error && respostas.length > 0}>
            {botaoNova}
          </Presenca>
        }
        description={T.subtitulo}
        eyebrow="Atendimento"
        title={T.titulo}
      />
      <AbasDoTitulo />

      <StatusToast message={aviso} onDismiss={() => setAviso('')} />

      <AsyncContent
        loading={isPending && !error}
        skeleton={
          <LinhasSkeleton
            controles={['h-5 w-20', 'h-8 w-32']}
            label={T.carregandoTela}
            linha="min-h-14.5"
            separadas
          />
        }
      >
        {conteudo}
      </AsyncContent>

      <RespostaRapidaDialog
        abertura={dialog.abertura}
        onOpenChange={(aberto) => setDialog((atual) => ({ ...atual, aberto }))}
        onSalvo={setAviso}
        open={dialog.aberto}
        resposta={dialog.resposta}
      />

      <ModalPresence>
        {apagando && (
          <ConfirmarApagar
            onAviso={setAviso}
            onFechar={() => setApagando(null)}
            resposta={apagando}
          />
        )}
      </ModalPresence>
    </>
  );
}
