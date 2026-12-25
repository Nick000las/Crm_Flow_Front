/**
 * @file Conciliação do extrato (M7.2): importa o extrato (OFX ou CSV) de uma conta e confirma, linha
 * a linha, o par com um lançamento ou uma baixa. Nada é conciliado sozinho. A conta e a situação
 * ficam na URL (`?conta=&situacao=`).
 */
import { useRef, useState } from 'react';
import { FileUp, Landmark } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { TableSkeleton } from '@/components/loading-skeletons';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { textoDeCentavos } from '@/lib/dinheiro';
import { cn } from '@/lib/utils';
import { toApiError } from '@/services/api-error';

import {
  conciliarLinha,
  desconciliarLinha,
  ignorarLinha,
  importarExtrato,
  reabrirLinha,
} from '../api/financeiro.api';
import { CampoDeSelect } from '../components/campos';
import { AvisoSemRegra } from '../components/comissao/aviso-sem-regra';
import { ConciliarDialog } from '../components/conciliar-dialog';
import { EscolherLancamentoDialog } from '../components/escolher-lancamento-dialog';
import { useContas, useLinhasDoExtrato, useMutacaoFinanceira } from '../hooks/use-financeiro';
import {
  EXTENSOES_DO_EXTRATO,
  LAYOUT_CSV,
  linhaMudou,
  queryDasLinhas,
  resumoDaImportacao,
  situacaoValida,
  SITUACOES,
} from '../lib/conciliacao';
import { formatarDia, ROTAS_FINANCEIRO, TAMANHO_LISTA } from '../lib/financeiro';

const FORMA_INICIAL = 'pix';
// A descrição do lançamento pode ser longa: o texto quebra em vez de alargar a página.
const BOTAO_DE_SUGESTAO =
  'h-auto min-h-8 max-w-full py-1.5 text-left wrap-anywhere whitespace-normal';
const AVISO_DA_LINHA = 'A linha mudou enquanto você respondia. A lista foi atualizada.';

function Sugestoes({ linha, ocupado, onLancamento, onBaixa }) {
  const { lancamentos = [], baixas = [] } = linha.sugestoes ?? {};

  if (lancamentos.length === 0 && baixas.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        Sem sugestão de par. Escolha o lançamento ou ignore a linha.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {lancamentos.map((lancamento) => (
        <Button
          className={BOTAO_DE_SUGESTAO}
          disabled={ocupado}
          key={lancamento.id}
          onClick={() => onLancamento(lancamento)}
          size="sm"
          type="button"
          variant="outline"
        >
          Conciliar com {lancamento.descricao} (venc.{' '}
          {formatarDia(lancamento.vencimento).slice(0, 5)})
        </Button>
      ))}
      {baixas.map((baixa) => (
        <Button
          className={BOTAO_DE_SUGESTAO}
          disabled={ocupado}
          key={baixa.id}
          onClick={() => onBaixa(baixa)}
          size="sm"
          type="button"
          variant="outline"
        >
          Ligar à baixa de {baixa.descricao} ({formatarDia(baixa.data).slice(0, 5)})
        </Button>
      ))}
    </div>
  );
}

function ItemDaLinha({ linha, ocupado, acoes }) {
  const entrada = linha.valorCentavos >= 0;
  const situacao = SITUACOES[linha.situacao];

  return (
    <li className="grid min-w-0 gap-2 rounded-xl border border-border bg-card p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="grid min-w-0 gap-0.5 wrap-anywhere">
          <span className="font-medium">{linha.descricao}</span>
          <span className="text-xs text-muted-foreground tabular-nums">
            {formatarDia(linha.data)}
            {linha.arquivoNome ? ` · ${linha.arquivoNome}` : ''}
          </span>
        </div>
        <span
          className={cn(
            'font-semibold tabular-nums',
            entrada ? 'text-success' : 'text-destructive',
          )}
        >
          {entrada ? '+' : '−'} {textoDeCentavos(Math.abs(linha.valorCentavos))}
        </span>
      </div>

      {linha.situacao === 'pendente' && (
        <>
          <Sugestoes
            linha={linha}
            ocupado={ocupado}
            onBaixa={(baixa) => acoes.ligar(linha, baixa)}
            onLancamento={(lancamento) => acoes.conciliar(linha, lancamento)}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={ocupado}
              onClick={() => acoes.escolher(linha)}
              size="sm"
              type="button"
              variant="ghost"
            >
              Escolher outro lançamento
            </Button>
            <Button
              disabled={ocupado}
              onClick={() => acoes.ignorar(linha)}
              size="sm"
              type="button"
              variant="ghost"
            >
              Ignorar
            </Button>
          </div>
        </>
      )}

      {linha.situacao === 'conciliada' && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant={situacao.variante}>Conciliada com uma baixa</Badge>
          <Button
            disabled={ocupado}
            onClick={() => acoes.desfazer(linha)}
            size="sm"
            type="button"
            variant="ghost"
          >
            Desfazer
          </Button>
        </div>
      )}

      {linha.situacao === 'ignorada' && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant={situacao.variante}>Ignorada</Badge>
          <Button
            disabled={ocupado}
            onClick={() => acoes.reabrir(linha)}
            size="sm"
            type="button"
            variant="ghost"
          >
            Reabrir
          </Button>
        </div>
      )}
    </li>
  );
}

export default function ConciliacaoPage() {
  const [params, setParams] = useSearchParams();
  const contaId = params.get('conta') ?? '';
  const situacao = situacaoValida(params.get('situacao'));
  const [pagina, setPagina] = useState(1);
  const [aviso, setAviso] = useState(null);
  // Quem ficou sem comissão na última conciliação (M7.4).
  const [semRegra, setSemRegra] = useState(null);
  const [escolhendo, setEscolhendo] = useState(null);
  const [conciliando, setConciliando] = useState(null);
  const [desfazendo, setDesfazendo] = useState(null);
  const arquivoRef = useRef(null);
  const contasQuery = useContas();
  const contas = (contasQuery.data ?? []).filter((conta) => !conta.arquivada);
  const linhasQuery = useLinhasDoExtrato(queryDasLinhas({ contaId, situacao, page: pagina }), {
    enabled: Boolean(contaId),
  });
  const itens = linhasQuery.data?.itens ?? [];
  const total = Number(linhasQuery.data?.total) || 0;
  const paginas = Math.max(1, Math.ceil(total / TAMANHO_LISTA));
  const resumo = linhasQuery.data?.resumo;

  const importar = useMutacaoFinanceira((api, arquivo) => importarExtrato(api, contaId, arquivo));
  const conciliar = useMutacaoFinanceira((api, { linhaId, corpo }) =>
    conciliarLinha(api, linhaId, corpo),
  );
  const mudar = useMutacaoFinanceira((api, { fazer, linhaId }) => fazer(api, linhaId));
  const ocupado = importar.isPending || conciliar.isPending || mudar.isPending;

  function mudarParametros(parcial) {
    setPagina(1);
    setAviso(null);

    setParams(
      (atuais) => {
        const proximos = new URLSearchParams(atuais);

        for (const [chave, valor] of Object.entries(parcial)) {
          if (valor) {
            proximos.set(chave, valor);
          } else {
            proximos.delete(chave);
          }
        }

        return proximos;
      },
      { replace: true },
    );
  }

  /** O erro de uma ação sobre a linha: se ela mudou, avisa (a lista já foi relida). */
  function aoFalhar(error) {
    if (linhaMudou(toApiError(error))) {
      setAviso(AVISO_DA_LINHA);
    }
  }

  function enviarArquivo(arquivo) {
    if (!arquivo || !contaId) {
      return;
    }

    setAviso(null);

    importar.mutate(arquivo, {
      onSuccess: (resposta) => {
        setAviso(`Extrato importado: ${resumoDaImportacao(resposta)}.`);
        setPagina(1);
      },
    });
  }

  function rodar(fazer, linha, mensagem) {
    setAviso(null);

    mudar.mutate(
      { fazer, linhaId: linha.id },
      { onSuccess: () => setAviso(mensagem), onError: aoFalhar },
    );
  }

  const acoes = {
    conciliar: (linha, lancamento) => setConciliando({ linha, lancamento }),
    escolher: (linha) => setEscolhendo(linha),
    ligar: (linha, baixa) => {
      setAviso(null);

      conciliar.mutate(
        { linhaId: linha.id, corpo: { baixaId: baixa.id } },
        { onSuccess: () => setAviso('Linha ligada à baixa.'), onError: aoFalhar },
      );
    },
    ignorar: (linha) => rodar(ignorarLinha, linha, 'Linha ignorada.'),
    reabrir: (linha) => rodar(reabrirLinha, linha, 'Linha reaberta.'),
    desfazer: (linha) => setDesfazendo(linha),
  };

  const erroDaAcao = importar.error ?? conciliar.error ?? mudar.error;

  return (
    <>
      <PageHeader
        actions={
          contaId && (
            <Button disabled={ocupado} onClick={() => arquivoRef.current?.click()}>
              <FileUp aria-hidden="true" />
              Importar extrato
            </Button>
          )
        }
        description="Importe o extrato do banco e confirme cada par com um lançamento ou uma baixa."
        eyebrow="Financeiro"
        title="Conciliação"
      />

      <div className="mb-4 max-w-sm">
        <CampoDeSelect
          id="conciliacao-conta"
          onChange={(valor) => mudarParametros({ conta: valor || null })}
          opcoes={contas.map((conta) => ({ valor: conta.id, rotulo: conta.nome }))}
          placeholder="Escolha a conta"
          rotulo="Conta"
          value={contaId}
        />
      </div>

      <details className="mb-4 rounded-xl border border-border bg-card p-3 text-sm">
        <summary className="cursor-pointer font-medium">Como deve ser o arquivo</summary>
        <ul className="mt-2 grid list-disc gap-1 pl-5 text-muted-foreground">
          {LAYOUT_CSV.map((linha) => (
            <li key={linha}>{linha}</li>
          ))}
        </ul>
      </details>

      <Input
        accept={EXTENSOES_DO_EXTRATO}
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

      {aviso && (
        <p className="mb-3 text-sm text-success" role="status">
          {aviso}
        </p>
      )}
      <AvisoSemRegra className="mb-3" onFechar={() => setSemRegra(null)} semRegra={semRegra} />
      <ApiErrorAlert
        className="mb-3"
        error={erroDaAcao}
        title={importar.error ? 'Não foi possível importar o extrato' : 'Não foi possível concluir'}
      />

      {!contaId ? (
        <EmptyState
          description={
            contas.length === 0 && !contasQuery.isPending
              ? 'Crie uma conta para importar o extrato.'
              : 'O extrato é importado e conciliado conta a conta.'
          }
          icon={Landmark}
          title="Escolha uma conta"
        >
          {contas.length === 0 && !contasQuery.isPending && (
            <Button
              nativeButton={false}
              render={<Link to={ROTAS_FINANCEIRO.CONTAS} />}
              variant="outline"
            >
              Ir para Contas
            </Button>
          )}
        </EmptyState>
      ) : (
        <>
          <Tabs
            className="mb-4"
            onValueChange={(valor) => mudarParametros({ situacao: valor })}
            value={situacao}
          >
            <TabsList>
              {Object.entries(SITUACOES).map(([valor, { rotulo }]) => (
                <TabsTrigger key={valor} value={valor}>
                  {rotulo}
                  {resumo ? ` (${resumo[`${valor}s`] ?? 0})` : ''}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          {linhasQuery.isPending ? (
            <TableSkeleton columns={3} label="Carregando o extrato…" rows={4} />
          ) : linhasQuery.error && itens.length === 0 ? (
            <ApiErrorAlert error={linhasQuery.error} title="Não foi possível carregar o extrato" />
          ) : itens.length === 0 ? (
            <EmptyState
              description={
                situacao === 'pendente'
                  ? 'Importe um extrato ou veja as outras abas.'
                  : 'Nada por aqui.'
              }
              icon={Landmark}
              title={`Nenhuma linha ${SITUACOES[situacao].rotulo.toLowerCase()}`}
            />
          ) : (
            <div aria-busy={linhasQuery.isFetching} className="grid gap-3">
              <ul
                aria-label={`Linhas do extrato: ${SITUACOES[situacao].rotulo}`}
                className="grid gap-2"
              >
                {itens.map((linha) => (
                  <ItemDaLinha acoes={acoes} key={linha.id} linha={linha} ocupado={ocupado} />
                ))}
              </ul>
              {paginas > 1 && (
                <div className="flex items-center justify-end gap-2 text-xs text-muted-foreground">
                  <span className="tabular-nums">
                    Página {pagina} de {paginas}
                  </span>
                  <Button
                    disabled={pagina <= 1}
                    onClick={() => setPagina((atual) => atual - 1)}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    Anterior
                  </Button>
                  <Button
                    disabled={pagina >= paginas}
                    onClick={() => setPagina((atual) => atual + 1)}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    Próxima
                  </Button>
                </div>
              )}
            </div>
          )}
        </>
      )}

      <EscolherLancamentoDialog
        linha={escolhendo}
        onClose={() => setEscolhendo(null)}
        onEscolher={(lancamento) => {
          setConciliando({ linha: escolhendo, lancamento });
          setEscolhendo(null);
        }}
      />
      <ConciliarDialog
        formaInicial={FORMA_INICIAL}
        lancamento={conciliando?.lancamento ?? null}
        linha={conciliando?.linha ?? null}
        onClose={() => setConciliando(null)}
        onConfirm={async (corpo) => {
          try {
            const resposta = await conciliar.mutateAsync({
              linhaId: conciliando.linha.id,
              corpo,
            });

            setSemRegra(resposta?.baixa?.semRegra ?? null);
            setAviso('Linha conciliada: a baixa foi criada.');
          } catch (error) {
            aoFalhar(error);

            throw error;
          }
        }}
      />
      {desfazendo && (
        <ConfirmationDialog
          confirmLabel="Desfazer"
          description="A linha volta às pendentes, mas a baixa continua valendo. Para desfazer a baixa, estorne-a no lançamento: a linha volta sozinha."
          onClose={() => setDesfazendo(null)}
          onConfirm={async () => {
            rodar(desconciliarLinha, desfazendo, 'Conciliação desfeita. A baixa continua valendo.');

            return true;
          }}
          pendingLabel="Desfazendo…"
          title="Desfazer a conciliação?"
        />
      )}
    </>
  );
}
