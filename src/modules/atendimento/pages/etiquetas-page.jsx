/**
 * @file Gestão das etiquetas de conversa (`/atendimento/etiquetas`, S2-A07, INB-20): o catálogo
 * da empresa com criar, renomear, trocar a cor e desativar. Só o DONO gerencia; a equipe etiqueta
 * pelo inbox. Estados vazio, carregando e erro explicam o que fazer, e a lista não rola de lado
 * no celular.
 */
import { useState } from 'react';
import { Plus, Tags } from 'lucide-react';
import { Link } from 'react-router-dom';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent, LinhasSkeleton } from '@/components/loading-skeletons';
import { ListaQueAbre, VazioOuLista } from '@/components/motion/lista-que-abre';
import { Presenca } from '@/components/motion/presenca';
import { ItemRecolhivel } from '@/components/motion/recolhivel';
import { PageHeader } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { Button, buttonVariants } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useRecarregarSessaoAoAbrir } from '@/hooks/use-recarregar-sessao';
import { useAuth } from '@/hooks/useAuth';
import { isAccessError } from '@/services/api-error';

import { EtiquetaDialog } from '../components/etiqueta-dialog';
import { ROTAS_ATENDIMENTO } from '../constants';
import { EtiquetaChip } from '../inbox/components/etiqueta-chip';
import { LIMITES_DAS_ETIQUETAS } from '../inbox/constants';
import { useCriarEtiqueta, useEditarEtiqueta, useEtiquetas } from '../inbox/hooks/use-etiquetas';
import { cabeNoCatalogo, podeGerenciarEtiquetas } from '../inbox/lib/etiquetas';
import { TEXTOS_ETIQUETAS as T } from '../inbox/lib/etiquetas-textos';

const numero = new Intl.NumberFormat('pt-BR');

/** Uma etiqueta: selo, conversas abertas, situação e as ações. Empilha no celular. */
function LinhaDaEtiqueta({ etiqueta, onEditar, onAviso }) {
  const editar = useEditarEtiqueta();
  const ativa = etiqueta.ativa;

  function alternar() {
    editar.mutate(
      { id: etiqueta.id, parcial: { ativa: !ativa } },
      {
        onSuccess: () =>
          onAviso(ativa ? T.desativadaAviso(etiqueta.nome) : T.reativadaAviso(etiqueta.nome)),
        onError: (erro) => onAviso(erro?.message || T.erroAoMudar),
      },
    );
  }

  return (
    <ItemRecolhivel as="li" data-item-animado={etiqueta.id} data-etiqueta-id={etiqueta.id}>
      <div className="pb-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-border bg-card px-3 py-2.5">
          <div className="flex min-w-0 flex-1 basis-40 items-center">
            <EtiquetaChip etiqueta={etiqueta} />
          </div>
          <p className="text-xs text-muted-foreground tabular-nums">
            <span className="font-medium text-foreground">
              {numero.format(etiqueta.conversas ?? 0)}
            </span>{' '}
            {etiqueta.conversas === 1 ? T.conversaAberta : T.colunaConversas.toLowerCase()}
          </p>
          <div className="flex items-center gap-2 text-xs">
            <Switch
              aria-label={ativa ? T.desativarAria(etiqueta.nome) : T.reativarAria(etiqueta.nome)}
              checked={ativa}
              disabled={editar.isPending}
              onCheckedChange={alternar}
            />
            <span className={ativa ? 'text-foreground' : 'text-muted-foreground'}>
              {ativa ? T.ativa : T.desativada}
            </span>
          </div>
          <Button
            aria-label={T.editarAria(etiqueta.nome)}
            onClick={() => onEditar(etiqueta)}
            size="sm"
            type="button"
            variant="outline"
          >
            {T.editar}
          </Button>
        </div>
      </div>
    </ItemRecolhivel>
  );
}

export default function EtiquetasPage() {
  useRecarregarSessaoAoAbrir();

  const { user } = useAuth();
  const { data, isPending, error, refetch } = useEtiquetas({ incluirDesativadas: true });
  const criar = useCriarEtiqueta();
  const [dialog, setDialog] = useState({ aberto: false, etiqueta: null, abertura: 0 });
  const [aviso, setAviso] = useState('');
  const [criandoExemplos, setCriandoExemplos] = useState(false);
  const etiquetas = data?.itens ?? [];
  const limite = data?.limite || LIMITES_DAS_ETIQUETAS.POR_TENANT;
  const cheio = !cabeNoCatalogo(etiquetas.length);

  if (!podeGerenciarEtiquetas(user?.role)) {
    return (
      <EmptyState description={T.semAcessoDescricao} icon={Tags} title={T.semAcessoTitulo}>
        <Link className={buttonVariants({ variant: 'outline' })} to={ROTAS_ATENDIMENTO.INBOX}>
          {T.irParaInbox}
        </Link>
      </EmptyState>
    );
  }

  function abrir(etiqueta = null) {
    setAviso('');
    setDialog((atual) => ({ aberto: true, etiqueta, abertura: atual.abertura + 1 }));
  }

  async function criarExemplos() {
    setAviso('');
    setCriandoExemplos(true);

    try {
      for (const exemplo of T.exemplos) {
        await criar.mutateAsync(exemplo);
      }

      setAviso(T.exemplosCriados);
    } catch (erro) {
      setAviso(erro?.message || T.erroAoMudar);
    } finally {
      setCriandoExemplos(false);
    }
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
          <ApiErrorAlert error={error} title={T.erroCarregar} />
        )}
        <Button onClick={() => void refetch()} type="button" variant="outline">
          {T.tentarDeNovo}
        </Button>
      </div>
    );
  } else if (data) {
    conteudo = (
      <VazioOuLista
        vazio={etiquetas.length === 0}
        aviso={
          <EmptyState description={T.vazioDescricao} icon={Tags} title={T.vazioTitulo}>
            {botaoNova}
            <Button
              loading={criandoExemplos}
              loadingText={T.salvando}
              onClick={() => void criarExemplos()}
              type="button"
              variant="outline"
            >
              {T.usarExemplo}
            </Button>
          </EmptyState>
        }
      >
        <div className="grid gap-3">
          <p
            className="text-xs text-muted-foreground"
            data-uso-do-catalogo=""
            role={cheio ? 'alert' : undefined}
          >
            {cheio ? T.limiteAtingido(limite) : T.usoDoLimite(etiquetas.length, limite)}
          </p>
          <ListaQueAbre
            aria-label={T.titulo}
            className="-mb-2"
            ordem={etiquetas.map((item) => item.id)}
          >
            {etiquetas.map((etiqueta) => (
              <LinhaDaEtiqueta
                key={etiqueta.id}
                etiqueta={etiqueta}
                onAviso={setAviso}
                onEditar={abrir}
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
          <Presenca deslocar={false} visivel={!error && etiquetas.length > 0}>
            {botaoNova}
          </Presenca>
        }
        description={`${T.subtitulo} ${T.diferencaDaTag}`}
        eyebrow="Atendimento"
        title={T.titulo}
      />

      <StatusToast message={aviso} onDismiss={() => setAviso('')} />

      <AsyncContent
        loading={isPending && !error}
        skeleton={
          <LinhasSkeleton
            controles={['h-3.5 w-28', 'h-5 w-20', 'h-8 w-16']}
            label={T.carregando}
            separadas
            textos={['h-5 w-24 rounded-full']}
          />
        }
      >
        {conteudo}
      </AsyncContent>

      <EtiquetaDialog
        abertura={dialog.abertura}
        catalogo={etiquetas}
        etiqueta={dialog.etiqueta}
        onOpenChange={(aberto) => setDialog((atual) => ({ ...atual, aberto }))}
        onSalvo={(texto) => setAviso(texto ?? '')}
        open={dialog.aberto}
      />
    </>
  );
}
