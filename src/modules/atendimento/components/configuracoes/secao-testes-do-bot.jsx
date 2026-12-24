/**
 * @file Aba "Testes salvos" das Configurações do Atendimento (S2-A16): os testes do dono (criar, editar,
 * ligar e excluir), rodar todos (com o aviso de custo antes), o resultado por teste, os testes prontos
 * do sistema e a conferência da configuração. Só o DONO, com a flag `atendimento.ia`.
 */
import { useEffect, useState } from 'react';
import { FlaskConical, Play, Plus, ShieldCheck } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { VazioOuLista } from '@/components/motion/lista-que-abre';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Presenca } from '@/components/motion/presenca';
import { Recolhivel } from '@/components/motion/recolhivel';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { StatusToast } from '@/components/status-toast';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';

import { PAPEIS_GESTAO_BOT } from '../../constants';
import { useFerramentasDoBot } from '../../hooks/use-rotinas';
import {
  useApagarCaso,
  useAvaliacoesDosTestes,
  useCasosDeOuro,
  useCasosDeTeste,
  useCriarCaso,
  useDefinirCasoAtivo,
  useDefinirCasoDeOuro,
  useEditarCaso,
  useEstimativaDosTestes,
  useExecutarCasos,
  useSituacaoDosTestes,
} from '../../hooks/use-testes-do-bot';
import { TEXTOS_CONFERENCIA as TC } from '../../lib/conferencia-da-configuracao';
import {
  avisoDeCusto,
  erroDoCasoDoServidor,
  LIMITES_DOS_TESTES,
  mensagemDoErroDosTestes,
  rascunhoDoCasoComRespostaRuim,
  textoDoResumoDeAvaliacoes,
} from '../../lib/testes-do-bot';
import { TEXTOS_TESTES as T } from '../../lib/testes-do-bot-textos';
import { ConferenciaDaConfiguracao } from './conferencia-da-configuracao';
import { FormularioDoCaso } from './formulario-do-caso';
import { TestesDoDono, TestesDoSistema } from './linhas-dos-testes';
import { ResultadoDosTestes } from './resultado-dos-testes';
import { TestarNoWhatsapp } from './testar-no-whatsapp';

function TestesSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-4" role="status">
      <span className="sr-only">{T.carregando}</span>
      <Skeleton className="h-32 w-full rounded-xl" />
      <Skeleton className="h-48 w-full rounded-xl" />
    </div>
  );
}

/** O resultado de cada teste na última vez que rodou: `casoId` para passou ou não. */
function resultadosPorCaso(execucao) {
  return new Map((execucao?.resultados ?? []).map((item) => [item.casoId, item.aprovado === true]));
}

/** Quantas respostas o dono marcou como boas, com a taxa, no pé do último resultado. */
function ResumoDasAvaliacoes({ resumo }) {
  const temAvaliacoes = Boolean(resumo?.total);

  return (
    <p
      className="mt-4 flex min-w-0 flex-wrap gap-x-1.5 border-t border-border/70 pt-3 text-xs text-muted-foreground"
      role={temAvaliacoes ? 'status' : 'note'}
    >
      <span className="font-medium text-foreground">{T.avaliacoesTitulo}:</span>
      <span className="min-w-0">
        {temAvaliacoes ? textoDoResumoDeAvaliacoes(resumo) : T.avaliacoesVazias}
      </span>
    </p>
  );
}

function Testes() {
  const navegar = useNavigate();
  const localizacao = useLocation();
  const situacao = useSituacaoDosTestes();
  const ouro = useCasosDeOuro();
  const definirOuro = useDefinirCasoDeOuro();
  const avaliacoes = useAvaliacoesDosTestes();
  const casos = useCasosDeTeste();
  const ferramentas = useFerramentasDoBot();
  const criar = useCriarCaso();
  const editar = useEditarCaso();
  const alternar = useDefinirCasoAtivo();
  const apagar = useApagarCaso();
  const executar = useExecutarCasos();
  const [formulario, setFormulario] = useState(() => {
    // O Simulador manda um rascunho de caso: abre o formulário preenchido, sem salvar.
    const rascunho = localizacao.state?.rascunhoDoCaso;

    return rascunho ? { caso: null, rascunho } : null;
  });
  const [desligando, setDesligando] = useState(null);
  const [apagando, setApagando] = useState(null);
  const [perguntando, setPerguntando] = useState(false);
  const [conferindo, setConferindo] = useState(false);
  const [aviso, setAviso] = useState('');
  const estimativa = useEstimativaDosTestes(perguntando);
  const custo = perguntando && !estimativa.isPending ? avisoDeCusto(estimativa.data) : null;
  const ultima = situacao.data?.ultimaExecucao;
  const rodando = Boolean(situacao.data?.emAndamento) || executar.isPending;
  const itens = casos.data?.itens ?? [];
  const limite = casos.data?.limite ?? LIMITES_DOS_TESTES.casos;
  const noLimite = itens.length >= limite;
  const salvando = criar.isPending || editar.isPending;
  const erroDoServidor = erroDoCasoDoServidor(criar.error ?? editar.error);
  const erroDeExecucao = mensagemDoErroDosTestes(executar.error);
  const titulos = ferramentas.data?.itens ?? [];
  // Os testes do sistema rodam junto: dá para rodar sem nenhum teste próprio.
  const casosDeOuro = ouro.data ?? [];
  const resultados = resultadosPorCaso(ultima);
  const temOQueRodar = [...itens, ...casosDeOuro].some((caso) => caso.ativo);

  useEffect(() => {
    // Limpa o rascunho da rota: recarregar a página não reabre o formulário.
    if (localizacao.state?.rascunhoDoCaso) {
      navegar(localizacao.pathname, { replace: true, state: null });
    }
  }, [localizacao.pathname, localizacao.state, navegar]);

  if (situacao.error || casos.error) {
    return <ApiErrorAlert error={situacao.error ?? casos.error} title={T.erroCarregarTitulo} />;
  }

  if (situacao.isPending || casos.isPending) {
    return <TestesSkeleton />;
  }

  function abrirFormulario(caso) {
    criar.reset();
    editar.reset();
    setFormulario({ caso });
  }

  /** Uma resposta ruim de um resultado vira rascunho de caso NOVO (não salva). */
  function criarCasoDoResultado(resultado) {
    const caso = [...itens, ...casosDeOuro].find((item) => item.id === resultado.casoId);

    if (!caso) {
      return;
    }

    criar.reset();
    editar.reset();
    setFormulario({ caso: null, rascunho: rascunhoDoCasoComRespostaRuim(caso, resultado.trecho) });
  }

  function alternarOuro(caso, ativo) {
    if (!ativo) {
      setDesligando(caso);

      return;
    }

    definirOuro.mutate(
      { id: caso.id, ativo: true, confirmaDesligar: false },
      { onSuccess: () => setAviso(T.ouroSalvo(caso.titulo, true)) },
    );
  }

  function salvarCaso(corpo) {
    const { caso } = formulario;
    const aoSalvar = {
      onSuccess: () => {
        setFormulario(null);
        setAviso(T.casoSalvo);
      },
    };

    if (caso) {
      editar.mutate({ id: caso.id, corpo }, aoSalvar);
    } else {
      criar.mutate(corpo, aoSalvar);
    }
  }

  function confirmarRodar() {
    setPerguntando(false);
    executar.mutate({ tipo: 'manual' });
  }

  return (
    <div className="flow-entra grid">
      <p className="max-w-prose pb-4 text-sm text-muted-foreground">{T.descricao}</p>

      <Card className="grid min-w-0 p-5" layout="plain">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
          <h3 className="text-sm font-semibold">{T.resultadoTitulo}</h3>
          <div className="flex flex-wrap gap-2">
            <Button
              aria-expanded={conferindo}
              onClick={() => setConferindo(true)}
              size="sm"
              variant="outline"
            >
              <ShieldCheck aria-hidden="true" />
              {TC.verificarAgora}
            </Button>
            <Button
              disabled={rodando || !temOQueRodar}
              loading={perguntando && estimativa.isPending}
              loadingText={T.calculandoCusto}
              onClick={() => setPerguntando(true)}
              size="sm"
            >
              <Play aria-hidden="true" />
              {rodando ? T.rodando : T.rodar}
            </Button>
          </div>
        </div>
        <Recolhivel aberto={Boolean(executar.error)}>
          <div className="pb-4">
            {erroDeExecucao ? (
              <Alert variant="destructive">
                <p>{erroDeExecucao}</p>
              </Alert>
            ) : (
              <ApiErrorAlert error={executar.error} />
            )}
          </div>
        </Recolhivel>
        <Recolhivel aberto={perguntando && Boolean(estimativa.error)}>
          <ApiErrorAlert className="mb-4" error={estimativa.error} />
        </Recolhivel>
        <Recolhivel
          aberto={
            (Boolean(ouro.data) && Boolean(ultima) && !temOQueRodar) ||
            (perguntando && Boolean(estimativa.data) && !custo)
          }
        >
          <p className="pb-4 text-sm text-muted-foreground" role="note">
            {T.semCasosAtivos}
          </p>
        </Recolhivel>
        <ResultadoDosTestes
          temOQueRodar={temOQueRodar || !ouro.data}
          aoCriarCaso={criarCasoDoResultado}
          execucao={ultima}
          podeAvaliar
          titulos={titulos}
        />
        <ResumoDasAvaliacoes resumo={avaliacoes.data?.resumo} />
      </Card>

      <Recolhivel aberto={conferindo}>
        <div className="pt-4">
          <ConferenciaDaConfiguracao onFechar={() => setConferindo(false)} />
        </div>
      </Recolhivel>

      <TrocaDeConteudo
        chave={formulario ? 'formulario' : 'lista'}
        className="grid min-w-0 scroll-mt-4 pt-4"
      >
        {formulario ? (
          <FormularioDoCaso
            caso={formulario.caso}
            erroDoServidor={erroDoServidor}
            rascunhoInicial={formulario.rascunho ?? null}
            ferramentas={titulos}
            key={formulario.caso?.id ?? 'novo'}
            onCancelar={() => setFormulario(null)}
            onSalvar={salvarCaso}
            salvando={salvando}
          />
        ) : (
          <Card className="grid min-w-0 p-5" layout="plain">
            <div className="flex min-h-8 flex-wrap items-center justify-between gap-3 pb-3">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <h3 className="text-sm font-semibold">{T.casosTitulo}</h3>
                <p className="text-xs text-muted-foreground">
                  {T.contadorDeCasos(itens.length, limite)}
                </p>
              </div>
              <Presenca deslocar={false} visivel={itens.length > 0}>
                <Button
                  disabled={noLimite}
                  onClick={() => abrirFormulario(null)}
                  size="sm"
                  variant="outline"
                >
                  <Plus aria-hidden="true" />
                  {T.novoCaso}
                </Button>
              </Presenca>
            </div>
            <Recolhivel aberto={noLimite}>
              <Alert className="mb-3" variant="warning">
                <p>{T.limiteAtingido(limite)}</p>
              </Alert>
            </Recolhivel>
            <Recolhivel aberto={Boolean(alternar.error ?? apagar.error)}>
              <ApiErrorAlert className="mb-3" error={alternar.error ?? apagar.error} />
            </Recolhivel>
            <VazioOuLista
              aviso={
                <EmptyState
                  action={
                    <Button onClick={() => abrirFormulario(null)} size="sm">
                      <Plus aria-hidden="true" />
                      {T.vazioAcao}
                    </Button>
                  }
                  description={T.vazioTexto}
                  icon={FlaskConical}
                  title={T.vazioTitulo}
                />
              }
              vazio={itens.length === 0}
            >
              <TestesDoDono
                aoAlternar={(caso, ativo) => alternar.mutate({ id: caso.id, ativo })}
                aoApagar={setApagando}
                aoEditar={abrirFormulario}
                casos={itens}
                ocupado={alternar.isPending}
                resultados={resultados}
                titulos={titulos}
              />
            </VazioOuLista>
          </Card>
        )}
      </TrocaDeConteudo>

      <Card className="mt-4 grid min-w-0 p-5" layout="plain">
        <div className="grid gap-0.5 pb-3">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <h3 className="text-sm font-semibold">{T.ouroTitulo}</h3>
            {casosDeOuro.length > 0 && (
              <p className="flow-aparece text-xs text-muted-foreground">
                {T.ouroCabecalho(
                  casosDeOuro.filter((caso) => caso.ativo).length,
                  casosDeOuro.length,
                )}
              </p>
            )}
          </div>
          <p className="text-xs text-muted-foreground">{T.ouroDescricao}</p>
        </div>
        <Recolhivel aberto={Boolean(ouro.error)}>
          <ApiErrorAlert className="mb-3" error={ouro.error} />
        </Recolhivel>
        <Recolhivel aberto={Boolean(definirOuro.error)}>
          <ApiErrorAlert className="mb-3" error={definirOuro.error} title={T.ouroFalhou} />
        </Recolhivel>
        {ouro.isPending && (
          <div className="grid gap-2" role="status">
            <span className="sr-only">{T.carregando}</span>
            <Skeleton className="h-12 w-full rounded-lg" />
            <Skeleton className="h-12 w-full rounded-lg" />
          </div>
        )}
        {ouro.data && (
          <div className="flow-aparece">
            <TestesDoSistema
              aoAlternar={alternarOuro}
              casos={casosDeOuro}
              ocupado={definirOuro.isPending}
              resultados={resultados}
            />
          </div>
        )}
      </Card>

      <TestarNoWhatsapp />

      <ModalPresence>
        {custo && (
          <ConfirmationDialog
            cancelLabel={T.cancelarRodar}
            confirmLabel={T.confirmarRodar}
            confirmVariant="default"
            description={`${custo.casos} ${custo.custo} ${custo.limite}`}
            onClose={() => setPerguntando(false)}
            onConfirm={confirmarRodar}
            pendingLabel={T.rodando}
            title={T.confirmarRodarTitulo}
          />
        )}
      </ModalPresence>
      <ModalPresence>
        {apagando && (
          <ConfirmationDialog
            confirmLabel={T.apagarConfirmar}
            description={T.apagarDescricao(apagando.titulo)}
            onClose={() => setApagando(null)}
            onConfirm={async () => {
              try {
                await apagar.mutateAsync(apagando.id);
                setApagando(null);
                setAviso(T.casoApagado);
              } catch {
                return false;
              }

              return true;
            }}
            pendingLabel={T.apagando}
            title={T.apagarTitulo}
          />
        )}
      </ModalPresence>
      <ModalPresence>
        {desligando && (
          <ConfirmationDialog
            cancelLabel={T.cancelarRodar}
            confirmLabel={T.ouroDesligarConfirmar}
            confirmVariant="default"
            description={T.ouroDesligarDescricao(desligando.porQue)}
            onClose={() => setDesligando(null)}
            onConfirm={async () => {
              try {
                await definirOuro.mutateAsync({
                  id: desligando.id,
                  ativo: false,
                  confirmaDesligar: true,
                });

                setAviso(T.ouroSalvo(desligando.titulo, false));
                setDesligando(null);
              } catch {
                return false;
              }

              return true;
            }}
            pendingLabel={T.ouroDesligando}
            title={T.ouroDesligarTitulo(desligando.titulo)}
          />
        )}
      </ModalPresence>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </div>
  );
}

/** Salva teste a teste: não há texto solto para descartar ao trocar de seção. */
export function SecaoTestesDoBot() {
  const { user } = useAuth();

  if (!PAPEIS_GESTAO_BOT.includes(user?.role)) {
    return (
      <p className="text-sm text-muted-foreground" role="note">
        {T.soDono}
      </p>
    );
  }

  return <Testes />;
}
