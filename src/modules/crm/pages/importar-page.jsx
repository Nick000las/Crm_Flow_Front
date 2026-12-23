/**
 * @file Import de planilha em 4 passos. O estado do wizard é uma máquina de passos explícita
 * (`wizardReducer`); só o `jobId` vai para a URL, para o acompanhamento sobreviver a um F5 — a
 * planilha em si não sobrevive, e nem precisa: depois de confirmar, o back já tem tudo.
 */
import { useEffect, useReducer, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ModalPresence } from '@/components/motion/modal-presence';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { PageHeader } from '@/components/page-header';

import { ImportacaoArquivo } from '../components/importacao-arquivo';
import { ImportacaoMapear } from '../components/importacao-mapear';
import { ImportacaoPassos } from '../components/importacao-passos';
import { ImportacaoProcessar } from '../components/importacao-processar';
import { ImportacaoRevisar } from '../components/importacao-revisar';
import { useConfirmarImportacao, useValidarImportacao } from '../hooks/use-importacao';
import { estadoInicial, mapeamentoParaEnvio, PASSO, wizardReducer } from '../lib/importacao';
import { ROTAS_CRM } from '../rotas';

const PARAM_JOB = 'job';

const ORIENTACAO_PASSO = {
  [PASSO.MAPEAR]: 'Associe as colunas da planilha aos campos do CRM.',
  [PASSO.REVISAR]: 'Confira o resumo antes de confirmar a importação.',
  [PASSO.PROCESSAR]: 'Processando em segundo plano. Pode recarregar sem perder o progresso.',
};

/**
 * Import de planilha em 4 passos. O estado do wizard é uma máquina de
 * passos explícita (`wizardReducer`); só o `jobId` vai para a URL, para o
 * acompanhamento sobreviver a um F5 — a planilha em si não sobrevive, e
 * nem precisa: depois de confirmar, o back já tem tudo.
 */
export default function ImportarPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [estado, dispatch] = useReducer(wizardReducer, searchParams.get(PARAM_JOB), estadoInicial);
  const [confirmandoTroca, setConfirmandoTroca] = useState(false);
  const validar = useValidarImportacao();
  const confirmar = useConfirmarImportacao();
  const temTrabalhoEmMemoria = estado.passo === PASSO.MAPEAR || estado.passo === PASSO.REVISAR;

  useEffect(() => {
    if (!temTrabalhoEmMemoria) {
      return undefined;
    }

    function aoSairDaPagina(event) {
      event.preventDefault();
      event.returnValue = '';
    }

    window.addEventListener('beforeunload', aoSairDaPagina);

    return () => window.removeEventListener('beforeunload', aoSairDaPagina);
  }, [temTrabalhoEmMemoria]);

  function reiniciar() {
    validar.reset();
    confirmar.reset();
    setConfirmandoTroca(false);
    setSearchParams({}, { replace: true });
    dispatch({ tipo: 'reiniciar' });
  }

  function solicitarTrocarArquivo() {
    const temMapeamento =
      Object.values(estado.mapeamento ?? {}).some(Boolean) || Boolean(estado.baseLegalLote);

    if (temMapeamento) {
      setConfirmandoTroca(true);
    } else {
      reiniciar();
    }
  }

  function handleValidar() {
    validar.mutate(
      {
        arquivo: estado.arquivo,
        mapeamento: mapeamentoParaEnvio(estado.mapeamento),
        estrategiaDuplicata: estado.estrategia,
        baseLegalLote: estado.baseLegalLote,
      },
      { onSuccess: (validacao) => dispatch({ tipo: 'validado', validacao }) },
    );
  }

  /** @param {Record<string, string> | null} acoes por linha duplicada */
  function handleConfirmar(acoes) {
    const { jobId } = estado.validacao;

    confirmar.mutate(
      { jobId, acoes },
      {
        onSuccess: () => {
          setSearchParams({ [PARAM_JOB]: jobId }, { replace: true });
          dispatch({ tipo: 'confirmado' });
        },
      },
    );
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-formulario">
      <PageHeader
        trail={[{ label: 'Leads', to: ROTAS_CRM.LISTA }]}
        title="Importar leads"
        description="Importe leads a partir de uma planilha .xlsx."
      />
      <ImportacaoPassos atual={estado.passo} />
      <TrocaDeConteudo chave={estado.passo} deslocar={false}>
        {ORIENTACAO_PASSO[estado.passo] && (
          <p className="mb-4 text-sm text-muted-foreground">{ORIENTACAO_PASSO[estado.passo]}</p>
        )}
      </TrocaDeConteudo>

      <div data-tour="crm-import-stage">
        <TrocaDeConteudo chave={estado.passo}>
          {estado.passo === PASSO.ARQUIVO && (
            <ImportacaoArquivo
              onLido={(arquivo, preview) => dispatch({ tipo: 'arquivoLido', arquivo, preview })}
            />
          )}

          {estado.passo === PASSO.MAPEAR && (
            <ImportacaoMapear
              baseLegalLote={estado.baseLegalLote}
              estrategia={estado.estrategia}
              mapeamento={estado.mapeamento}
              nomeArquivo={estado.arquivo.name}
              onBaseLegalLote={(baseLegalLote) => {
                validar.reset();
                dispatch({ tipo: 'baseLegalLote', baseLegalLote });
              }}
              onEstrategia={(estrategia) => {
                validar.reset();
                dispatch({ tipo: 'estrategia', estrategia });
              }}
              onMapear={(coluna, chave) => {
                validar.reset();
                dispatch({ tipo: 'mapear', coluna, chave });
              }}
              onTrocarArquivo={solicitarTrocarArquivo}
              onValidar={handleValidar}
              preview={estado.preview}
              validacao={validar}
            />
          )}

          {estado.passo === PASSO.REVISAR && (
            <ImportacaoRevisar
              baseLegalLote={estado.baseLegalLote}
              confirmacao={confirmar}
              estrategia={estado.estrategia}
              onConfirmar={handleConfirmar}
              onVoltar={() => {
                confirmar.reset();
                dispatch({ tipo: 'voltar' });
              }}
              validacao={estado.validacao}
            />
          )}

          {estado.passo === PASSO.PROCESSAR && (
            <ImportacaoProcessar jobId={estado.jobId} onNovaImportacao={reiniciar} />
          )}
        </TrocaDeConteudo>
      </div>

      <ModalPresence>
        {confirmandoTroca && (
          <ConfirmationDialog
            cancelLabel="Continuar mapeando"
            confirmLabel="Trocar arquivo"
            description="Ao escolher outro arquivo, o mapeamento das colunas e as opções preenchidas nesta etapa serão descartados."
            onClose={() => setConfirmandoTroca(false)}
            onConfirm={reiniciar}
            pendingLabel="Descartando…"
            title="Trocar arquivo e descartar mapeamento?"
          />
        )}
      </ModalPresence>
    </div>
  );
}
