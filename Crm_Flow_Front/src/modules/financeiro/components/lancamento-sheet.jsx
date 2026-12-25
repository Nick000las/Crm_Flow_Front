/**
 * @file Detalhe do lançamento (`?lancamento=:id`, M7.1): resumo, baixas (ativas e estornadas,
 * riscadas), comprovante (a URL vale 5 minutos: pedida na hora de abrir), estorno, editar, excluir
 * (com escopo na série) e restaurar da lixeira.
 */
import { useEffect, useRef, useState } from 'react';
import { FileText, Paperclip, Pencil, RotateCcw, Trash2, Undo2, Wallet } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { StatusToast } from '@/components/status-toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useAuth } from '@/hooks/useAuth';
import { textoDeCentavos } from '@/lib/dinheiro';
import { formatarMomento } from '@/lib/status-plataforma';
import { cn } from '@/lib/utils';
import { ApiError, toApiError } from '@/services/api-error';

import {
  enviarComprovante,
  estornarBaixa,
  obterComprovante,
  restaurarLancamento,
} from '../api/financeiro.api';
import { useContas, useLancamento, useMutacaoFinanceira } from '../hooks/use-financeiro';
import {
  contraparteDoLancamento,
  descreverSerie,
  FORMAS,
  formatarDia,
  NATUREZAS,
  rotuloDaCategoria,
  STATUS_LANCAMENTO,
  temBaixaAtiva,
} from '../lib/financeiro';
import { BaixaDialog } from './baixa-dialog';
import { AvisoSemRegra } from './comissao/aviso-sem-regra';
import { ComissoesDoLancamento } from './comissao/comissoes-do-lancamento';
import { EstornoDialog } from './estorno-dialog';
import { ExcluirLancamentoDialog } from './excluir-lancamento-dialog';
import { LancamentoDialog } from './lancamento-dialog';

const TIPOS_DE_COMPROVANTE = 'application/pdf,image/jpeg,image/png,image/webp';

function SelosDoLancamento({ lancamento }) {
  const status = STATUS_LANCAMENTO[lancamento.status];

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Badge variant="outline">{NATUREZAS[lancamento.natureza]}</Badge>
      {status && <Badge variant={status.variante}>{status.rotulo}</Badge>}
      {lancamento.atrasado && <Badge variant="destructive">Atrasado</Badge>}
      {lancamento.excluidoEm && <Badge variant="destructive">Na lixeira</Badge>}
    </div>
  );
}

function Linha({ rotulo, children }) {
  return (
    <div className="grid grid-cols-[8rem_1fr] gap-2 py-1.5">
      <dt className="text-muted-foreground">{rotulo}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

function ItemDaBaixa({ baixa, nomeDaConta, ocupado, onComprovante, onAnexar, onEstornar }) {
  const estornada = Boolean(baixa.estornadaEm);

  return (
    <li className="grid gap-2 rounded-lg border border-border p-3">
      <div
        className={cn(
          'flex flex-wrap items-baseline justify-between gap-2',
          estornada && 'line-through opacity-70',
        )}
      >
        <span className="font-medium tabular-nums">{textoDeCentavos(baixa.valorCentavos)}</span>
        <span className="text-xs text-muted-foreground">
          {formatarDia(baixa.data)} · {nomeDaConta ?? 'Conta'} ·{' '}
          {FORMAS[baixa.forma] ?? baixa.forma}
        </span>
      </div>
      {(baixa.jurosCentavos > 0 || baixa.descontoCentavos > 0) && (
        <p className={cn('text-xs text-muted-foreground', estornada && 'line-through')}>
          {[
            baixa.jurosCentavos > 0 && `Juros/multa ${textoDeCentavos(baixa.jurosCentavos)}`,
            baixa.descontoCentavos > 0 && `Desconto ${textoDeCentavos(baixa.descontoCentavos)}`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      )}
      {estornada && (
        <p className="text-xs text-destructive">
          Estornada em {formatarMomento(baixa.estornadaEm)}
          {baixa.estornadaPor ? ` por ${baixa.estornadaPor}` : ''}
          {baixa.motivoEstorno ? `: ${baixa.motivoEstorno}` : ''}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {baixa.temComprovante && (
          <Button
            disabled={ocupado}
            onClick={onComprovante}
            size="sm"
            type="button"
            variant="outline"
          >
            <FileText aria-hidden="true" />
            Ver comprovante
          </Button>
        )}
        {!estornada && (
          <>
            <Button disabled={ocupado} onClick={onAnexar} size="sm" type="button" variant="ghost">
              <Paperclip aria-hidden="true" />
              {baixa.temComprovante ? 'Trocar comprovante' : 'Anexar comprovante'}
            </Button>
            <Button disabled={ocupado} onClick={onEstornar} size="sm" type="button" variant="ghost">
              <Undo2 aria-hidden="true" />
              Estornar
            </Button>
          </>
        )}
      </div>
    </li>
  );
}

/** O que acontece com as comissões que a baixa gerou quando ela é estornada. */
function efeitoNasComissoes(lancamento, baixaId) {
  const gerou = (lancamento.comissoes ?? []).some(
    (comissao) => comissao.baixaId === baixaId && comissao.estado === 'gerada',
  );

  return gerou
    ? ' A comissão que ela gerou é cancelada; se já foi paga, fica pendente em Comissões.'
    : '';
}

function ConteudoDoLancamento({ lancamento, onFechar, onAbrir }) {
  const { authApi } = useAuth();
  const [baixando, setBaixando] = useState(false);
  const [editando, setEditando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [aEstornar, setAEstornar] = useState(null);
  const [erro, setErro] = useState(null);
  const [abrindo, setAbrindo] = useState(false);
  const [semRegra, setSemRegra] = useState(null);
  const [baixaFeita, setBaixaFeita] = useState(null);
  const arquivoRef = useRef(null);
  const baixaDoArquivoRef = useRef(null);
  const baixasRef = useRef(null);
  const contasQuery = useContas();
  const nomeDaConta = new Map((contasQuery.data ?? []).map((conta) => [conta.id, conta.nome]));
  const estornar = useMutacaoFinanceira((api, { baixaId, motivo }) =>
    estornarBaixa(api, baixaId, motivo),
  );
  const anexar = useMutacaoFinanceira((api, { baixaId, arquivo }) =>
    enviarComprovante(api, baixaId, arquivo),
  );
  const restaurar = useMutacaoFinanceira((api) => restaurarLancamento(api, lancamento.id));
  const naLixeira = Boolean(lancamento.excluidoEm);
  const comBaixa = temBaixaAtiva(lancamento);
  const baixas = lancamento.baixas ?? [];
  const serie = descreverSerie(lancamento.serie);
  const contraparte = contraparteDoLancamento(lancamento);

  async function abrirComprovante(baixaId) {
    // A aba abre já no clique (bloqueador de pop-up); a URL, que vale 5 minutos, chega depois.
    const janela = window.open('', '_blank');

    setAbrindo(true);
    setErro(null);

    try {
      const { url } = await obterComprovante(authApi, baixaId);

      if (janela) {
        janela.opener = null;
        janela.location.href = url;
      } else {
        window.location.assign(url);
      }
    } catch (error) {
      janela?.close();
      setErro(toApiError(error));
    } finally {
      setAbrindo(false);
    }
  }

  function escolherArquivo(baixaId) {
    baixaDoArquivoRef.current = baixaId;
    arquivoRef.current?.click();
  }

  function enviarArquivo(arquivo) {
    const baixaId = baixaDoArquivoRef.current;

    if (!arquivo || !baixaId) {
      return;
    }

    setErro(null);

    anexar.mutate(
      { baixaId, arquivo },
      {
        onError: (error) => {
          const apiError = toApiError(error);

          setErro(
            apiError.code === 'EXTERNAL_SERVICE_UNAVAILABLE'
              ? new ApiError('Não deu para guardar o comprovante. Tente de novo.', {
                  status: apiError.status,
                })
              : apiError,
          );
        },
      },
    );
  }

  return (
    <>
      <SheetHeader className="gap-2 pr-10">
        <SheetTitle>{lancamento.descricao}</SheetTitle>
        <SheetDescription className="sr-only">Detalhe do lançamento</SheetDescription>
        <SelosDoLancamento lancamento={lancamento} />
      </SheetHeader>

      <div className="grid gap-5 overflow-y-auto px-4 pb-6">
        <div className="grid grid-cols-3 gap-2 rounded-lg border border-border p-3 text-center">
          <div>
            <p className="text-xs text-muted-foreground">Valor</p>
            <p className="font-semibold tabular-nums">
              {textoDeCentavos(lancamento.valorCentavos)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Abatido</p>
            <p className="font-semibold tabular-nums">
              {textoDeCentavos(lancamento.abatidoCentavos)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Saldo</p>
            <p className="font-semibold tabular-nums">
              {textoDeCentavos(lancamento.saldoCentavos)}
            </p>
          </div>
        </div>

        <dl className="divide-y divide-border text-sm">
          <Linha rotulo="Vencimento">{formatarDia(lancamento.vencimento)}</Linha>
          {serie && <Linha rotulo="Série">{serie}</Linha>}
          <Linha rotulo="Categoria">{rotuloDaCategoria(lancamento)}</Linha>
          <Linha rotulo={lancamento.natureza === 'pagar' ? 'Fornecedor' : 'Cliente'}>
            {contraparte ?? '—'}
          </Linha>
          {lancamento.observacao && <Linha rotulo="Observação">{lancamento.observacao}</Linha>}
          <Linha rotulo="Criado em">{formatarMomento(lancamento.criadoEm)}</Linha>
          {naLixeira && (
            <Linha rotulo="Excluído em">{formatarMomento(lancamento.excluidoEm)}</Linha>
          )}
        </dl>

        <div className="flex flex-wrap gap-2">
          {naLixeira ? (
            <Button
              loading={restaurar.isPending}
              loadingText="Restaurando…"
              onClick={() => restaurar.mutate(undefined, { onError: setErro })}
              type="button"
            >
              <RotateCcw aria-hidden="true" />
              Restaurar
            </Button>
          ) : (
            <>
              {lancamento.saldoCentavos > 0 && (
                <Button onClick={() => setBaixando(true)} type="button">
                  <Wallet aria-hidden="true" />
                  Registrar baixa
                </Button>
              )}
              <Button onClick={() => setEditando(true)} type="button" variant="outline">
                <Pencil aria-hidden="true" />
                Editar
              </Button>
              <Button onClick={() => setExcluindo(true)} type="button" variant="ghost">
                <Trash2 aria-hidden="true" />
                Excluir
              </Button>
            </>
          )}
        </div>

        <ApiErrorAlert error={erro ?? restaurar.error} title="Não foi possível concluir" />
        <AvisoSemRegra onFechar={() => setSemRegra(null)} semRegra={semRegra} />

        <section
          aria-labelledby="baixas-titulo"
          className="grid gap-2"
          ref={baixasRef}
          tabIndex={-1}
        >
          <h3 className="text-sm font-semibold" id="baixas-titulo">
            Baixas
          </h3>
          {anexar.isPending && <LoadingState inline label="Enviando comprovante…" />}
          {baixas.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma baixa registrada.</p>
          ) : (
            <ul className="grid gap-2">
              {baixas.map((baixa) => (
                <ItemDaBaixa
                  baixa={baixa}
                  key={baixa.id}
                  nomeDaConta={nomeDaConta.get(baixa.contaId)}
                  ocupado={abrindo || anexar.isPending}
                  onAnexar={() => escolherArquivo(baixa.id)}
                  onComprovante={() => abrirComprovante(baixa.id)}
                  onEstornar={() => setAEstornar(baixa)}
                />
              ))}
            </ul>
          )}
          <Input
            accept={TIPOS_DE_COMPROVANTE}
            aria-hidden="true"
            className="hidden"
            onChange={(event) => {
              enviarArquivo(event.target.files?.[0]);
              event.target.value = '';
            }}
            ref={arquivoRef}
            tabIndex={-1}
            type="file"
          />
          <p className="text-xs text-muted-foreground">
            Comprovante em PDF, JPEG, PNG ou WebP, até 16 MB. Um por baixa: enviar outro troca o
            anterior.
          </p>
        </section>

        <ComissoesDoLancamento lancamento={lancamento} onAbrir={onAbrir} />
      </div>

      <BaixaDialog
        lancamento={baixando ? lancamento : null}
        onOpenChange={setBaixando}
        onRegistrada={(baixa) => {
          setSemRegra(baixa?.semRegra ?? null);
          setBaixaFeita(baixa?.id ?? 'registrada');
        }}
      />
      {/* A `key` refaz o aviso: a segunda baixa parcial tem o mesmo texto da primeira. */}
      <StatusToast
        key={baixaFeita}
        message={
          baixaFeita &&
          (lancamento.natureza === 'pagar' ? 'Pagamento registrado.' : 'Recebimento registrado.')
        }
        onDismiss={() => setBaixaFeita(null)}
      />
      <LancamentoDialog
        lancamento={lancamento}
        natureza={lancamento.natureza}
        onOpenChange={setEditando}
        onVerBaixas={() => baixasRef.current?.focus()}
        open={editando}
      />
      <ExcluirLancamentoDialog
        comBaixa={comBaixa}
        lancamento={excluindo ? lancamento : null}
        onExcluido={onFechar}
        onOpenChange={setExcluindo}
        onVerBaixas={() => baixasRef.current?.focus()}
      />
      <EstornoDialog
        descricao={
          aEstornar
            ? `A baixa de ${textoDeCentavos(aEstornar.valorCentavos)} fica no histórico, riscada, e o saldo volta.${efeitoNasComissoes(lancamento, aEstornar.id)}`
            : ''
        }
        onConfirm={(motivo) => estornar.mutateAsync({ baixaId: aEstornar.id, motivo })}
        onOpenChange={(aberto) => !aberto && setAEstornar(null)}
        open={Boolean(aEstornar)}
        titulo="Estornar baixa?"
      />
    </>
  );
}

/**
 * @param {{ lancamentoId: string | null, onClose: () => void, onAbrir?: (id: string) => void }} props
 *   `lancamentoId` nulo = fechado; `onAbrir` troca para outro lançamento (a comissão gerada)
 */
export function LancamentoSheet({ lancamentoId, onClose, onAbrir }) {
  const query = useLancamento(lancamentoId);
  const naoExiste = Boolean(query.error) && toApiError(query.error).status === 404;

  // 404: o lançamento não existe mais (ou é de outro tenant) — volta para a lista.
  useEffect(() => {
    if (naoExiste) {
      onClose();
    }
  }, [naoExiste, onClose]);

  return (
    <Sheet onOpenChange={(aberto) => !aberto && onClose()} open={Boolean(lancamentoId)}>
      <SheetContent size="lg">
        {query.data ? (
          <ConteudoDoLancamento
            key={query.data.id}
            lancamento={query.data}
            onAbrir={onAbrir}
            onFechar={onClose}
          />
        ) : query.error ? (
          <div className="p-4">
            <SheetTitle className="sr-only">Lançamento</SheetTitle>
            <ApiErrorAlert error={query.error} title="Não foi possível abrir o lançamento" />
          </div>
        ) : (
          <div className="p-4">
            <SheetTitle className="sr-only">Lançamento</SheetTitle>
            <LoadingState label="Carregando lançamento…" />
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
