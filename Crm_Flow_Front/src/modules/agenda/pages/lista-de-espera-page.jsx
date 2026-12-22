/**
 * @file Tela da lista de espera (S3-B02): a equipe vê quem espera um horário (o pedido, quando
 * entrou, os avisos e quando expira) e remove entradas; o DONO configura os avisos.
 */
import { useState } from 'react';
import { ArrowLeft, Hourglass } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent, TableSkeleton } from '@/components/loading-skeletons';
import { PageHeader } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { SelectSimples } from '@/modules/crm/components/select-simples';

import { ErroDaSecao, LinhaDoCadastro } from '../components/cadastro/secao-do-cadastro';
import { ConfigDaListaDeEspera } from '../components/config-da-lista-de-espera';
import { ROTAS_AGENDA } from '../constants';
import { useListaDeEspera, useRemoverDaListaDeEspera } from '../hooks/use-lista-de-espera';
import { podeEditarNaAgenda } from '../lib/acesso-da-agenda';
import { dataHoraCurta, descricaoDoPedido, podeConfigurarAvisos } from '../lib/lista-de-espera';
import { TEXTOS_LISTA_DE_ESPERA as T } from '../lib/lista-de-espera-textos';

const POR_PAGINA = 50;
const POR_PAGINA_MAXIMO = 100;
const VARIANTE_DO_ESTADO = {
  aguardando: 'info',
  atendida: 'success',
  removida: 'outline',
  expirada: 'secondary',
};
const OPCOES_DO_FILTRO = ['aguardando', 'atendida', 'removida', 'expirada', 'todas'].map(
  (valor) => ({ valor, rotulo: T.estados[valor] }),
);

export default function ListaDeEsperaPage() {
  const { user } = useAuth();
  const podeRemover = podeEditarNaAgenda(user);
  const [estado, setEstado] = useState('aguardando');
  const [porPagina, setPorPagina] = useState(POR_PAGINA);
  const [remocao, setRemocao] = useState(null);
  const [aviso, setAviso] = useState('');
  const lista = useListaDeEspera({ estado, porPagina });
  const remover = useRemoverDaListaDeEspera();
  const fuso = lista.data?.fuso;
  const itens = lista.data?.itens ?? [];
  const total = lista.data?.total ?? 0;

  let conteudo;

  if (lista.error && !lista.data) {
    conteudo = (
      <ErroDaSecao erro={lista.error} onTentar={() => void lista.refetch()} titulo={T.erro} />
    );
  } else if (itens.length === 0) {
    conteudo = <EmptyState description={T.vazioDescricao} icon={Hourglass} title={T.vazioTitulo} />;
  } else {
    conteudo = (
      <div className="grid gap-2">
        <ul className="grid gap-2">
          {itens.map((entrada) => (
            <LinhaDoCadastro
              acoes={
                podeRemover &&
                entrada.estado === 'aguardando' && (
                  <Button
                    onClick={() => setRemocao(entrada)}
                    size="sm"
                    type="button"
                    variant="destructive"
                  >
                    {T.remover}
                  </Button>
                )
              }
              inativo={entrada.estado !== 'aguardando'}
              key={entrada.id}
            >
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="min-w-0 text-sm font-medium">
                  {entrada.pessoaNome || T.clienteSemNome}
                </span>
                <Badge variant={VARIANTE_DO_ESTADO[entrada.estado] ?? 'secondary'}>
                  {T.estados[entrada.estado] ?? entrada.estado}
                </Badge>
              </div>
              <p className="mt-0.5 text-sm">{descricaoDoPedido(entrada)}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {T.entrouEm(dataHoraCurta(entrada.criadaEm, fuso), T.origens[entrada.origem] ?? '')}
                {' · '}
                {T.avisos(entrada.avisos, dataHoraCurta(entrada.ultimoAvisoEm, fuso))}
                {entrada.estado === 'aguardando' &&
                  ` · ${T.expiraEm(dataHoraCurta(entrada.expiraEm, fuso))}`}
              </p>
            </LinhaDoCadastro>
          ))}
        </ul>
        {total > itens.length && (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-xs text-muted-foreground">{T.mostrando(itens.length, total)}</p>
            {porPagina < POR_PAGINA_MAXIMO && (
              <Button
                loading={lista.isFetching}
                onClick={() => setPorPagina(POR_PAGINA_MAXIMO)}
                size="sm"
                type="button"
                variant="outline"
              >
                {T.verMais}
              </Button>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-4" data-lista-de-espera-page="">
      <PageHeader
        actions={
          <Link className={buttonVariants({ variant: 'outline' })} to={ROTAS_AGENDA.RAIZ}>
            <ArrowLeft aria-hidden="true" />
            {T.voltar}
          </Link>
        }
        className="mb-0"
        description={T.descricao}
        eyebrow={T.eyebrow}
        title={T.titulo}
      />

      <StatusToast message={aviso} onDismiss={() => setAviso('')} />

      <div className="grid min-w-0 gap-1.5 sm:w-60">
        <Label htmlFor="lista-de-espera-filtro">{T.filtro}</Label>
        <SelectSimples
          id="lista-de-espera-filtro"
          onChange={(valor) => setEstado(valor || 'aguardando')}
          opcoes={OPCOES_DO_FILTRO}
          value={estado}
        />
      </div>

      <AsyncContent loading={lista.isPending} skeleton={<TableSkeleton columns={2} rows={4} />}>
        {conteudo}
      </AsyncContent>

      {podeConfigurarAvisos(user) && <ConfigDaListaDeEspera onAviso={setAviso} />}

      {remocao && (
        <ConfirmationDialog
          confirmLabel={T.confirmarRemover.rotulo}
          description={T.confirmarRemover.descricao(remocao.pessoaNome || T.clienteSemNome)}
          onClose={() => setRemocao(null)}
          onConfirm={async () => {
            await remover.mutateAsync(remocao.id);
            setAviso(T.removida);
          }}
          pendingLabel={T.confirmarRemover.pendente}
          title={T.confirmarRemover.titulo}
        />
      )}
    </div>
  );
}
