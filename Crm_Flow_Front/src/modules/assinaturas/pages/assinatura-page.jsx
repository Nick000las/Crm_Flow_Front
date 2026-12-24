/**
 * @file Detalhe de uma assinatura (`/assinaturas/assinaturas/:assinaturaId`, M9.2 a M9.4, M9.6 e M9.8):
 * atraso, pagamentos fora da cobrança, plano, período, próxima cobrança, cobranças com as operações, histórico e as ações. Só o DONO
 * altera.
 */
import { useState } from 'react';
import { ArrowLeftRight, Ban, Pause, SearchX, TicketPercent } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { FormSkeleton } from '@/components/loading-skeletons';
import { PageHeader } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { Button, buttonVariants } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatarDia } from '@/modules/financeiro/lib/financeiro';
import { toApiError } from '@/services/api-error';

import { atualizarNoAsaas, desfazer } from '../api/assinaturas.api';
import { AvisoDeAtraso } from '../components/aviso-de-atraso';
import { AvisosDaAssinatura } from '../components/avisos-da-assinatura';
import { CancelamentoDialog } from '../components/cancelamento-dialog';
import { BarraDoAsaas } from '../components/cobranca-no-asaas';
import { CupomDaAssinaturaDialog } from '../components/cupom-da-assinatura-dialog';
import { DesfazerMigracaoDialog } from '../components/desfazer-migracao-dialog';
import { ErroAoSalvar } from '../components/erro-ao-salvar';
import { CobrancasDaAssinatura, HistoricoDaAssinatura } from '../components/listas-da-assinatura';
import { OperacaoNaCobranca } from '../components/operacao-na-cobranca';
import { PagamentosForaDaCobranca } from '../components/pagamentos-fora-da-cobranca';
import { PausaDialog } from '../components/pausa-dialog';
import { ResumoDaAssinatura } from '../components/resumo-da-assinatura';
import { SeloDaAssinatura } from '../components/selo-da-assinatura';
import { SeloDeTestes } from '../components/selo-de-testes';
import { TrocaDialog } from '../components/troca-dialog';
import {
  useAcaoDaAssinatura,
  useAssinatura,
  useCliente,
  useOpcoes,
} from '../hooks/use-assinaturas';
import { pagaPeloAsaas, situacaoDoAsaas } from '../lib/asaas';
import { rotaDoCliente, ROTAS_ASSINATURAS } from '../lib/assinaturas';
import { acoesDaAssinatura, estaPausada, temCancelamentoAgendado } from '../lib/ciclo';

const TRILHA = [{ label: 'Assinaturas', to: ROTAS_ASSINATURAS.ASSINATURAS }];
const NAO_ENCONTRADA = 404;

const DESFEITO = Object.freeze({
  troca: 'Troca desfeita.',
  pausa: 'Pausa desfeita.',
  cancelamento: 'Cancelamento desfeito.',
});

/** Pedem confirmação: uma gera cobrança e a outra não devolve o uso do cupom. */
const CONFIRMACOES = Object.freeze({
  retomar: {
    acao: 'pausa',
    title: 'Retomar a assinatura?',
    description: 'Um período novo começa hoje, com uma cobrança nova.',
    confirmLabel: 'Retomar agora',
    pendingLabel: 'Retomando…',
    aviso: 'Assinatura retomada.',
  },
  tirarCupom: {
    acao: 'cupom',
    title: 'Tirar o cupom?',
    description: 'O desconto deixa de valer na próxima cobrança. O uso já contado não volta.',
    confirmLabel: 'Tirar cupom',
    pendingLabel: 'Tirando…',
    aviso: 'Cupom retirado.',
  },
});

function avisoDoCancelamento(assinatura) {
  return temCancelamentoAgendado(assinatura)
    ? `Cancelamento agendado para ${formatarDia(assinatura.cancelamento.em)}.`
    : 'Assinatura cancelada.';
}

function Acoes({ acoes, assinatura, onAbrir }) {
  const { cupom } = assinatura;
  const botoes = [
    acoes.trocar && ['troca', ArrowLeftRight, 'Trocar plano'],
    acoes.cupom && ['cupom', TicketPercent, cupom ? 'Trocar cupom' : 'Aplicar cupom'],
    acoes.tirarCupom && ['tirarCupom', TicketPercent, 'Tirar cupom'],
    acoes.pausar && ['pausa', Pause, 'Pausar'],
    acoes.cancelar && [
      'cancelamento',
      Ban,
      temCancelamentoAgendado(assinatura) ? 'Cancelar agora' : 'Cancelar',
    ],
  ].filter(Boolean);

  if (botoes.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap gap-2" data-tour="assinatura-acoes">
      {botoes.map(([chave, Icone, rotulo]) => (
        <Button
          key={chave}
          onClick={() => onAbrir(chave)}
          size="sm"
          type="button"
          variant="outline"
        >
          <Icone aria-hidden="true" />
          {rotulo}
        </Button>
      ))}
    </div>
  );
}

function Detalhe({ assinatura, onAviso }) {
  const opcoes = useOpcoes();
  // O diálogo aberto: `troca`, `cupom`, `pausa`, `cancelamento`, `migracao`, `retomar` ou `tirarCupom`.
  const [aberto, setAberto] = useState(null);
  // A ação pedida numa cobrança: `{ operacao, cobranca }`.
  const [naCobranca, setNaCobranca] = useState(null);
  const desfazendo = useAcaoDaAssinatura(assinatura.id, desfazer);
  const acoes = acoesDaAssinatura(assinatura, opcoes.permissoes.editarAssinatura);
  const cliente = useCliente(assinatura.cliente.id);
  const lendoAsaas = useAcaoDaAssinatura(assinatura.id, atualizarNoAsaas);
  const { configurado } = situacaoDoAsaas(opcoes.data);
  const podeNoAsaas = configurado && acoes.operarCobranca;
  const noAsaas = {
    configurado,
    atualizando: lendoAsaas.isPending,
    onAtualizar: podeNoAsaas
      ? () =>
          lendoAsaas.mutate(undefined, {
            onSuccess: () => onAviso('Cobranças conferidas no Asaas.'),
          })
      : null,
  };
  const confirmacao = CONFIRMACOES[aberto];
  const fechar = () => setAberto(null);

  function abrir(chave) {
    desfazendo.reset();
    setAberto(chave);
  }

  function concluir(aviso) {
    fechar();
    onAviso(aviso);
  }

  const comum = { assinatura, onClose: fechar };

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <SeloDaAssinatura assinatura={assinatura} />
          <Link
            className="rounded-sm text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
            to={rotaDoCliente(assinatura.cliente.id)}
          >
            Ver ficha do cliente
          </Link>
        </div>
        <Acoes acoes={acoes} assinatura={assinatura} onAbrir={abrir} />
      </div>
      <ApiErrorAlert error={opcoes.error} title="Não foi possível conferir a sua permissão" />
      {!confirmacao && <ErroAoSalvar error={desfazendo.error} title="Não foi possível concluir" />}
      <AvisoDeAtraso assinatura={assinatura} />
      <PagamentosForaDaCobranca
        assinatura={assinatura}
        onAviso={onAviso}
        podeDevolver={podeNoAsaas}
      />
      <AvisosDaAssinatura
        assinatura={assinatura}
        desfazendo={desfazendo.isPending && !confirmacao ? desfazendo.variables : null}
        onDesfazer={(acao) => {
          if (acao === 'migracao') {
            abrir('migracao');
          } else if (acao === 'pausa' && estaPausada(assinatura)) {
            abrir('retomar');
          } else {
            desfazendo.mutate(acao, { onSuccess: () => onAviso(DESFEITO[acao]) });
          }
        }}
        podeDesfazer={(acao) =>
          ({ migracao: acoes.desfazerMigracao, pausa: acoes.desfazerPausa })[acao] ?? acoes.desfazer
        }
      />
      <ResumoDaAssinatura assinatura={assinatura} />
      <Tabs className="gap-4" defaultValue="cobrancas">
        <TabsList data-tour="assinatura-abas">
          <TabsTrigger value="cobrancas">Cobranças</TabsTrigger>
          <TabsTrigger value="historico">Histórico</TabsTrigger>
        </TabsList>
        <TabsContent value="cobrancas">
          {configurado && pagaPeloAsaas(cliente.data) && (
            <BarraDoAsaas acoes={noAsaas}>
              <SeloDeTestes />
            </BarraDoAsaas>
          )}
          <ErroAoSalvar error={lendoAsaas.error} title="Não foi possível conferir no Asaas" />
          <CobrancasDaAssinatura
            assinaturaId={assinatura.id}
            clienteId={assinatura.cliente.id}
            noAsaas={noAsaas}
            onOperar={
              acoes.operarCobranca
                ? (operacao, cobranca) => setNaCobranca({ operacao, cobranca })
                : null
            }
          />
        </TabsContent>
        <TabsContent value="historico">
          <HistoricoDaAssinatura assinaturaId={assinatura.id} />
        </TabsContent>
      </Tabs>

      <OperacaoNaCobranca
        assinatura={assinatura}
        formas={opcoes.data?.formasDoPagamento}
        onAviso={onAviso}
        onCancelarAssinatura={
          acoes.cancelar
            ? () => {
                setNaCobranca(null);
                abrir('cancelamento');
              }
            : null
        }
        onClose={() => setNaCobranca(null)}
        pedido={naCobranca}
      />
      {aberto === 'troca' && (
        <TrocaDialog
          {...comum}
          ciclos={opcoes.data.ciclos}
          onFeito={({ troca }) =>
            concluir(troca ? `Troca agendada para ${formatarDia(troca.em)}.` : 'Troca feita.')
          }
        />
      )}
      {aberto === 'cupom' && (
        <CupomDaAssinaturaDialog {...comum} onFeito={() => concluir('Cupom aplicado.')} />
      )}
      {aberto === 'pausa' && (
        <PausaDialog
          {...comum}
          onFeito={({ pausa }) => concluir(`Pausa agendada para ${formatarDia(pausa?.em)}.`)}
        />
      )}
      {aberto === 'cancelamento' && (
        <CancelamentoDialog
          {...comum}
          onFeito={(atualizada) => concluir(avisoDoCancelamento(atualizada))}
        />
      )}
      {aberto === 'migracao' && (
        <DesfazerMigracaoDialog
          {...comum}
          onFeito={() =>
            concluir('Migração desfeita. A empresa continua ativa e voltou para A migrar.')
          }
        />
      )}
      {confirmacao && (
        <ConfirmationDialog
          cancelLabel="Voltar"
          confirmLabel={confirmacao.confirmLabel}
          description={confirmacao.description}
          onClose={fechar}
          onConfirm={async () => {
            await desfazendo.mutateAsync(confirmacao.acao);
            onAviso(confirmacao.aviso);
          }}
          pendingLabel={confirmacao.pendingLabel}
          title={confirmacao.title}
        />
      )}
    </div>
  );
}

function Conteudo({ consulta, onAviso }) {
  const { data: assinatura, error } = consulta;

  if (error && toApiError(error).status === NAO_ENCONTRADA) {
    return (
      <EmptyState
        action={
          <Link
            className={buttonVariants({ variant: 'outline' })}
            to={ROTAS_ASSINATURAS.ASSINATURAS}
          >
            Voltar para a lista
          </Link>
        }
        description="Confira o endereço ou procure pelo cliente na lista."
        icon={SearchX}
        title="Assinatura não encontrada"
      />
    );
  }

  if (consulta.isPending) {
    return <FormSkeleton fields={6} label="Carregando a assinatura…" />;
  }

  if (!assinatura) {
    return <ApiErrorAlert error={error} title="Não foi possível carregar a assinatura" />;
  }

  return <Detalhe assinatura={assinatura} key={assinatura.id} onAviso={onAviso} />;
}

export default function AssinaturaPage() {
  const { assinaturaId } = useParams();
  const consulta = useAssinatura(assinaturaId);
  const [aviso, setAviso] = useState(null);

  return (
    <>
      <PageHeader title={consulta.data?.cliente.nome ?? 'Assinatura'} trail={TRILHA} />
      <Conteudo consulta={consulta} onAviso={setAviso} />
      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />
    </>
  );
}
