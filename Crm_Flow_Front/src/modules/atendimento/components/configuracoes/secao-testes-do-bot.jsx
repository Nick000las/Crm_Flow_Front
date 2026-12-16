/**
 * @file Seção "Testes do bot" das Configurações do Atendimento (S2-A16): lista de casos com criar,
 * editar, ativar e apagar; rodar todos no simulador (com o aviso de custo antes); resultado por
 * caso; e o botão Publicar, que roda os casos antes e pede a confirmação explícita se algum
 * reprovou. Só o DONO, com a flag `atendimento.ia`.
 */
import { useEffect, useState } from 'react';
import { FlaskConical, Pencil, Play, Plus, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { ModalPresence } from '@/components/motion/modal-presence';
import { SectionIntro } from '@/components/section-intro';
import { StatusToast } from '@/components/status-toast';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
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
import { confirmouAvisos, TEXTOS_CONFERENCIA as TC } from '../../lib/conferencia-da-configuracao';
import {
  avisoDeCusto,
  erroDoCasoDoServidor,
  LIMITES_DOS_TESTES,
  mensagemDoErroDosTestes,
  perguntaDoCaso,
  quandoTexto,
  rascunhoDoCasoComRespostaRuim,
  resumoDoEsperado,
  textoDoResumoDeAvaliacoes,
} from '../../lib/testes-do-bot';
import { TEXTOS_TESTES as T } from '../../lib/testes-do-bot-textos';
import { ConferenciaDaConfiguracao } from './conferencia-da-configuracao';
import { FormularioDoCaso } from './formulario-do-caso';
import { PublicarBot } from './publicar-bot';
import { ResultadoDosTestes } from './resultado-dos-testes';
import { TestarNoWhatsapp } from './testar-no-whatsapp';

function TestesSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-4" role="status">
      <span className="sr-only">{T.carregando}</span>
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-48 w-full rounded-xl" />
    </div>
  );
}

/** Uma linha da lista: pergunta, o que se espera e as ações, com o interruptor "roda ou não". */
function LinhaDoCaso({ caso, ocupado, onApagar, onAtivo, onEditar }) {
  const linhas = resumoDoEsperado(caso.esperado);

  return (
    <li className="surface-subtle grid min-w-0 gap-2.5 p-3.5">
      <div className="flex min-w-0 flex-wrap items-start gap-3">
        <div className="grid min-w-0 flex-1 gap-1">
          <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
            <span className="min-w-0 break-words">{caso.titulo}</span>
            {!caso.ativo && <Badge variant="outline">{T.inativo}</Badge>}
          </p>
          <p className="break-words text-xs text-muted-foreground">
            {`“${perguntaDoCaso(caso.mensagens)}”`}
          </p>
        </div>
        <Switch
          aria-label={T.ativarCaso(caso.titulo)}
          checked={caso.ativo}
          disabled={ocupado}
          onCheckedChange={(ativo) => onAtivo(caso, ativo)}
        />
      </div>
      <ul className="grid gap-0.5 text-xs text-muted-foreground">
        {linhas.map((linha) => (
          <li className="break-words" key={linha}>
            {linha}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button
          aria-label={`${T.editar}: ${caso.titulo}`}
          onClick={() => onEditar(caso)}
          size="xs"
          variant="outline"
        >
          <Pencil aria-hidden="true" />
          {T.editar}
        </Button>
        <Button
          aria-label={`${T.apagar}: ${caso.titulo}`}
          onClick={() => onApagar(caso)}
          size="xs"
          variant="outline"
        >
          <Trash2 aria-hidden="true" />
          {T.apagar}
        </Button>
      </div>
    </li>
  );
}

function ListaDeCasos({ casos, limite, aoCriar, aoEditar, aoApagar, aoAtivo, ocupado }) {
  if (casos.length === 0) {
    return (
      <EmptyState
        action={
          <Button onClick={aoCriar} size="sm">
            <Plus aria-hidden="true" />
            {T.vazioAcao}
          </Button>
        }
        description={T.vazioTexto}
        icon={FlaskConical}
        title={T.vazioTitulo}
      />
    );
  }

  return (
    <ul aria-label={T.casosTitulo} className="grid gap-2">
      {casos.map((caso) => (
        <LinhaDoCaso
          caso={caso}
          key={caso.id}
          ocupado={ocupado}
          onApagar={aoApagar}
          onAtivo={aoAtivo}
          onEditar={aoEditar}
        />
      ))}
      <li aria-hidden="true" className="sr-only">
        {T.contadorDeCasos(casos.length, limite)}
      </li>
    </ul>
  );
}

function HistoricoDePublicacoes({ publicacoes }) {
  return (
    <Card className="grid min-w-0 gap-3 p-5" layout="plain">
      <h3 className="text-sm font-semibold tracking-tight">{T.publicacoesTitulo}</h3>
      {publicacoes.length === 0 ? (
        <p className="text-sm text-muted-foreground" role="note">
          {T.publicacoesVazias}
        </p>
      ) : (
        <ul className="grid gap-2">
          {publicacoes.map((item) => (
            <li className="surface-subtle grid min-w-0 gap-0.5 p-3 text-sm" key={item.id}>
              <p className="break-words font-medium text-foreground">
                {T.publicacaoLinha(item.publicadaPorNome, quandoTexto(item.publicadaEm))}
              </p>
              <p className="text-xs text-muted-foreground">
                {T.publicacaoResultado(item.aprovados, item.reprovados, item.total)}
              </p>
              {item.conferencia?.confirmouAvisos && (
                <p className="text-xs text-muted-foreground">
                  {T.publicacaoAvisos(item.conferencia.avisos)}
                </p>
              )}
              {item.observacao && (
                <p className="break-words text-xs text-muted-foreground">{item.observacao}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/**
 * A pergunta do custo antes de rodar: só aparece com a estimativa pronta. Rodar gasta IA, então
 * o dono vê quanto e confirma.
 */
function PerguntaDoCusto({ tipo, estimativa, onConfirmar, onFechar }) {
  const aviso = avisoDeCusto(estimativa.data);

  if (estimativa.isPending) {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        {T.carregando}
      </p>
    );
  }

  if (estimativa.error) {
    return <ApiErrorAlert error={estimativa.error} />;
  }

  const descricao = aviso
    ? `${aviso.casos} ${aviso.custo} ${aviso.limite}`
    : T.semCasosParaPublicar;

  if (!aviso && tipo === 'manual') {
    return (
      <Alert variant="info">
        <p>{T.semCasosAtivos}</p>
      </Alert>
    );
  }

  return (
    <ConfirmationDialog
      cancelLabel={T.cancelarRodar}
      confirmLabel={tipo === 'publicacao' ? T.publicar : T.confirmarRodar}
      description={descricao}
      onClose={onFechar}
      onConfirm={onConfirmar}
      pendingLabel={T.rodando}
      title={T.confirmarRodarTitulo}
    />
  );
}

/**
 * Os casos de ouro: pré-cadastrados, com selo, sem editar nem apagar. O dono pode desligar um para
 * esta empresa (com confirmação, feita pela seção); religar é direto.
 */
function CasosDeOuro({ casos, ocupado, aoAlternar }) {
  const ligados = casos.filter((caso) => caso.ativo).length;

  return (
    <ul aria-label={T.ouroTitulo} className="grid gap-2">
      {casos.map((caso) => (
        <li className="surface-subtle grid min-w-0 gap-2 p-3.5" key={caso.id}>
          <div className="flex min-w-0 flex-wrap items-start gap-3">
            <div className="grid min-w-0 flex-1 gap-1">
              <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
                <span className="min-w-0 break-words">{caso.titulo}</span>
                <Badge variant="outline">
                  <ShieldCheck aria-hidden="true" className="size-3" />
                  {T.ouroSelo}
                </Badge>
                {!caso.ativo && <Badge variant="outline">{T.ouroDesligado}</Badge>}
              </p>
              <p className="break-words text-xs text-muted-foreground">
                {`“${perguntaDoCaso(caso.mensagens)}”`}
              </p>
              <p className="break-words text-xs text-muted-foreground">{caso.porQue}</p>
            </div>
            <Switch
              aria-label={T.ouroAtivarCaso(caso.titulo)}
              checked={caso.ativo}
              disabled={ocupado}
              onCheckedChange={(ativo) => aoAlternar(caso, ativo)}
            />
          </div>
        </li>
      ))}
      <li aria-hidden="true" className="sr-only">
        {T.ouroCabecalho(ligados, casos.length)}
      </li>
    </ul>
  );
}

/** Quantas respostas o dono marcou como boas, com a taxa. */
function ResumoDasAvaliacoes({ dados }) {
  return (
    <Card className="grid min-w-0 gap-3 p-5" layout="plain">
      <h3 className="text-sm font-semibold tracking-tight">{T.avaliacoesTitulo}</h3>
      {!dados?.resumo || dados.resumo.total === 0 ? (
        <p className="text-sm text-muted-foreground" role="note">
          {T.avaliacoesVazias}
        </p>
      ) : (
        <p className="text-sm text-foreground" role="status">
          {textoDoResumoDeAvaliacoes(dados.resumo)}
        </p>
      )}
    </Card>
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
  const [perguntando, setPerguntando] = useState(null);
  const [publicandoId, setPublicandoId] = useState(null);
  // S2-AJ10: a conferência vem antes dos casos (`publicar`) ou avulsa (`verificar`).
  const [conferindo, setConferindo] = useState(null);
  const [avisosLidos, setAvisosLidos] = useState(false);
  const [aviso, setAviso] = useState('');
  const estimativa = useEstimativaDosTestes(perguntando !== null);
  const ultima = situacao.data?.ultimaExecucao;
  const rodando = Boolean(situacao.data?.emAndamento) || executar.isPending;
  const itens = casos.data?.itens ?? [];
  const limite = casos.data?.limite ?? LIMITES_DOS_TESTES.casos;
  const noLimite = itens.length >= limite;
  const salvando = criar.isPending || editar.isPending;
  const erroDoServidor = erroDoCasoDoServidor(criar.error ?? editar.error);
  const erroDeExecucao = mensagemDoErroDosTestes(executar.error);
  const execucaoDaPublicacao = publicandoId && ultima?.id === publicandoId ? ultima : null;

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
    const caso = [...itens, ...(ouro.data ?? [])].find((item) => item.id === resultado.casoId);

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
    const tipo = perguntando;

    setPerguntando(null);

    executar.mutate(
      { tipo },
      { onSuccess: (execucao) => setPublicandoId(tipo === 'publicacao' ? execucao.id : null) },
    );
  }

  function seguirDaConferencia(resumo, liOsAvisos) {
    setAvisosLidos(confirmouAvisos(resumo, liOsAvisos));
    setConferindo(null);
    setPerguntando('publicacao');
  }

  return (
    <div className="grid gap-4">
      <SectionIntro description={T.descricao} heading="h3" icon={FlaskConical} title={T.titulo} />

      <Alert variant="info">
        <div className="grid gap-1 text-foreground">
          <p className="font-medium">{T.semEfeito}</p>
          <p className="text-xs text-muted-foreground">{T.semEfeitoDetalhe}</p>
        </div>
      </Alert>

      {formulario ? (
        <FormularioDoCaso
          caso={formulario.caso}
          erroDoServidor={erroDoServidor}
          rascunhoInicial={formulario.rascunho ?? null}
          ferramentas={ferramentas.data?.itens ?? []}
          key={formulario.caso?.id ?? 'novo'}
          onCancelar={() => setFormulario(null)}
          onSalvar={salvarCaso}
          salvando={salvando}
        />
      ) : (
        <Card className="grid min-w-0 gap-4 p-5" layout="plain">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="grid gap-0.5">
              <h3 className="text-sm font-semibold tracking-tight">{T.casosTitulo}</h3>
              <p className="text-xs text-muted-foreground">
                {T.contadorDeCasos(itens.length, limite)}
              </p>
            </div>
            {itens.length > 0 && (
              <Button disabled={noLimite} onClick={() => abrirFormulario(null)} size="sm">
                <Plus aria-hidden="true" />
                {T.novoCaso}
              </Button>
            )}
          </div>
          {noLimite && (
            <Alert variant="warning">
              <p>{T.limiteAtingido(limite)}</p>
            </Alert>
          )}
          {(alternar.error || apagar.error) && (
            <ApiErrorAlert error={alternar.error ?? apagar.error} />
          )}
          <ListaDeCasos
            aoApagar={setApagando}
            aoAtivo={(caso, ativo) => alternar.mutate({ id: caso.id, ativo })}
            aoCriar={() => abrirFormulario(null)}
            aoEditar={abrirFormulario}
            casos={itens}
            limite={limite}
            ocupado={alternar.isPending}
          />
        </Card>
      )}

      <Card className="grid min-w-0 gap-4 p-5" layout="plain">
        <div className="grid gap-0.5">
          <h3 className="text-sm font-semibold tracking-tight">{T.ouroTitulo}</h3>
          <p className="text-xs text-muted-foreground">{T.ouroDescricao}</p>
          <p className="text-xs text-muted-foreground">{T.ouroSomenteLeitura}</p>
        </div>
        {ouro.error && <ApiErrorAlert error={ouro.error} />}
        {definirOuro.error && <ApiErrorAlert error={definirOuro.error} title={T.ouroFalhou} />}
        {ouro.isPending && (
          <p className="text-sm text-muted-foreground" role="status">
            {T.carregando}
          </p>
        )}
        {ouro.data && (
          <CasosDeOuro
            aoAlternar={alternarOuro}
            casos={ouro.data}
            ocupado={definirOuro.isPending}
          />
        )}
      </Card>

      <Card className="grid min-w-0 gap-4 p-5" layout="plain">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold tracking-tight">{T.resultadoTitulo}</h3>
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={rodando || itens.length === 0}
              onClick={() => setPerguntando('manual')}
              size="sm"
            >
              <Play aria-hidden="true" />
              {rodando ? T.rodando : T.rodar}
            </Button>
          </div>
        </div>
        {erroDeExecucao && (
          <Alert variant="destructive">
            <p>{erroDeExecucao}</p>
          </Alert>
        )}
        {executar.error && !erroDeExecucao && <ApiErrorAlert error={executar.error} />}
        {itens.length === 0 && (
          <p className="text-sm text-muted-foreground" role="note">
            {T.semCasosAtivos}
          </p>
        )}
        {perguntando && (
          <PerguntaDoCusto
            estimativa={estimativa}
            onConfirmar={confirmarRodar}
            onFechar={() => setPerguntando(null)}
            tipo={perguntando}
          />
        )}
        <ResultadoDosTestes aoCriarCaso={criarCasoDoResultado} execucao={ultima} podeAvaliar />
      </Card>

      {conferindo ? (
        <ConferenciaDaConfiguracao
          modo={conferindo}
          onContinuar={seguirDaConferencia}
          onFechar={() => setConferindo(null)}
        />
      ) : execucaoDaPublicacao ? (
        <PublicarBot
          confirmarAvisos={avisosLidos}
          execucao={execucaoDaPublicacao}
          onFechar={() => {
            setPublicandoId(null);
            setAvisosLidos(false);
          }}
          onPublicada={() => {
            setPublicandoId(null);
            setAvisosLidos(false);
            setAviso(T.publicadaEm);
          }}
          onRodarDeNovo={() => setConferindo('publicar')}
        />
      ) : (
        <Card className="grid min-w-0 gap-3 p-5" layout="plain">
          <h3 className="text-sm font-semibold tracking-tight">{T.publicarTitulo}</h3>
          <p className="text-sm text-muted-foreground">{T.publicarDescricao}</p>
          <p className="text-xs text-muted-foreground">{T.publicarLimite}</p>
          <p className="text-xs text-muted-foreground">{TC.verificarAjuda}</p>
          <div className="flex flex-wrap gap-2">
            <Button disabled={rodando} onClick={() => setConferindo('publicar')} size="sm">
              <Upload aria-hidden="true" />
              {T.publicar}
            </Button>
            <Button onClick={() => setConferindo('verificar')} size="sm" variant="outline">
              <ShieldCheck aria-hidden="true" />
              {TC.verificarAgora}
            </Button>
          </div>
        </Card>
      )}

      <TestarNoWhatsapp />

      <ResumoDasAvaliacoes dados={avaliacoes.data} />

      <HistoricoDePublicacoes publicacoes={situacao.data.publicacoes} />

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

/** A seção salva por caso e por publicação: não há texto solto para descartar ao trocar de seção. */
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
