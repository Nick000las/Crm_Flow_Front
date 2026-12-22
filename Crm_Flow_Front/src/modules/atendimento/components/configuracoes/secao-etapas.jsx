/**
 * @file Seção "Etapas do funil" das Configurações do Atendimento (S2-A09): por etapa de cada funil,
 * "Parar o bot ao entrar" e a "Rotina preferida". Só o DONO altera (flag `atendimento.ia`); salva a
 * lista inteira com a versão lida e avisa se outra pessoa salvou antes (409).
 */
import { useEffect, useId, useState } from 'react';
import { GitBranch } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent } from '@/components/loading-skeletons';
import { StatusToast } from '@/components/status-toast';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { ApiError, isAccessError } from '@/services/api-error';

import { PAPEIS_GESTAO_BOT, PAPEIS_PERSONA } from '../../constants';
import {
  useGatilhosDeEtapa,
  useSalvarGatilhosDeEtapa,
  useSalvarRascunhoDosGatilhos,
} from '../../hooks/use-gatilhos-de-etapa';
import { lerErroDoFluxo } from '../../lib/fluxo-da-rotina';
import { TEXTOS_FLUXO } from '../../lib/fluxo-da-rotina-textos';
import {
  chaveDaLinha,
  corpoDosGatilhos,
  ehConflito,
  errosPorLinha,
  etapasParaGravar,
  houveMudanca,
  opcoesDeRotina,
  temResiduo,
  valoresDosGatilhos,
} from '../../lib/gatilhos-de-etapa';
import { TEXTOS_GATILHOS as T } from '../../lib/gatilhos-de-etapa-textos';
import { LinhaDeEtapa } from './linha-de-etapa';
import { RascunhoDasEtapas } from './rascunho-das-etapas';

function EtapasSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-4" role="status">
      <span className="sr-only">{T.carregando}</span>
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-40 w-full rounded-xl" />
    </div>
  );
}

/**
 * Montado com os dados já carregados: o rascunho do formulário nasce deles.
 *
 * @param {{
 *   dados: import('../../api/gatilhos-de-etapa.api').GatilhosDeEtapa,
 *   somenteLeitura: boolean,
 *   onSujoChange?: (sujo: boolean) => void,
 *   onSalvo: (mensagem: string) => void,
 *   onRecarregar: () => void,
 *   onPublicado: () => void,
 * }} props
 */
function FormEtapas({ dados, somenteLeitura, onSujoChange, onSalvo, onRecarregar, onPublicado }) {
  const idIntro = useId();
  const [valores, setValores] = useState(() => valoresDosGatilhos(dados));
  const [enviados, setEnviados] = useState([]);
  const gravar = useSalvarGatilhosDeEtapa();
  const guardar = useSalvarRascunhoDosGatilhos();
  const [erroDoRascunho, setErroDoRascunho] = useState(null);
  const [revisao, setRevisao] = useState(0);
  // O que já foi guardado no rascunho não se perde ao sair da seção.
  const [guardado, setGuardado] = useState(null);
  const opcoes = opcoesDeRotina(dados.rotinas);
  const mudou = houveMudanca(dados, valores);
  const semGuardar = mudou && JSON.stringify(valores) !== guardado;
  const podeSalvar = !somenteLeitura && (mudou || temResiduo(dados));
  const conflito = ehConflito(gravar.error);
  const erroDeCampos = gravar.error instanceof ApiError ? gravar.error.fields : undefined;
  const { porLinha, geral } = errosPorLinha(erroDeCampos, enviados);
  const erroGeral = gravar.error && !conflito && Object.keys(porLinha).length === 0;

  useEffect(() => {
    onSujoChange?.(semGuardar);
  }, [semGuardar, onSujoChange]);

  useEffect(() => () => onSujoChange?.(false), [onSujoChange]);

  function alterar(chave, campo, valor) {
    setValores((atuais) => ({ ...atuais, [chave]: { ...atuais[chave], [campo]: valor } }));

    if (gravar.error) {
      gravar.reset();
    }
  }

  function salvar(event) {
    event.preventDefault();

    const corpo = corpoDosGatilhos(dados, valores);

    setEnviados(corpo.etapas);
    gravar.mutate(corpo, { onSuccess: () => onSalvo(T.salvo) });
  }

  function salvarRascunho() {
    setErroDoRascunho(null);

    guardar.mutate(
      { etapas: etapasParaGravar(dados, valores), revisao, versaoLida: dados.versao },
      {
        onSuccess: ({ rascunho }) => {
          setRevisao(rascunho.revisao);
          setGuardado(JSON.stringify(valores));
          onSalvo(TEXTOS_FLUXO.salvo);
        },
        onError: (error) => setErroDoRascunho(lerErroDoFluxo(error)),
      },
    );
  }

  /** Preenche o formulário com o rascunho salvo. */
  function carregarRascunho(rascunho) {
    setErroDoRascunho(null);

    const etapas = new Map(rascunho.etapas.map((e) => [chaveDaLinha(e.pipelineId, e.etapa), e]));

    setValores((atuais) =>
      Object.fromEntries(
        Object.keys(atuais).map((chave) => [
          chave,
          {
            pararBot: Boolean(etapas.get(chave)?.pararBot),
            rotinaId: etapas.get(chave)?.rotinaId ?? null,
          },
        ]),
      ),
    );
  }

  return (
    <Form className="grid min-w-0 gap-5" noValidate onSubmit={salvar}>
      <div className="grid max-w-prose gap-2 text-sm text-muted-foreground" id={idIntro}>
        <p>{T.intro}</p>
        <p>{T.introRotina}</p>
      </div>

      {dados.ignorados > 0 && (
        <Alert variant="warning">
          <p className="text-sm">{T.ignorados(dados.ignorados)}</p>
        </Alert>
      )}

      {!somenteLeitura && (
        <RascunhoDasEtapas
          onCarregar={carregarRascunho}
          onPublicado={onPublicado}
          onRevisao={setRevisao}
        />
      )}
      {erroDoRascunho && (
        <Alert variant="destructive">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <p>
              {erroDoRascunho.codigo === 'RASCUNHO_DESATUALIZADO'
                ? TEXTOS_FLUXO.gatilhosConflito
                : [erroDoRascunho.mensagem, ...erroDoRascunho.campos].join(' ')}
            </p>
            {erroDoRascunho.codigo === 'versao_desatualizada' && (
              <Button onClick={onRecarregar} size="sm" type="button" variant="outline">
                {T.recarregar}
              </Button>
            )}
          </div>
        </Alert>
      )}

      {conflito && (
        <Alert variant="warning">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <p>{T.conflito}</p>
            <Button onClick={onRecarregar} size="sm" type="button" variant="outline">
              {T.recarregar}
            </Button>
          </div>
        </Alert>
      )}
      {erroGeral && <ApiErrorAlert error={gravar.error} title={T.erroSalvarTitulo} />}
      {geral.length > 0 && (
        <Alert variant="destructive">
          <p className="text-sm">{geral.join(' ')}</p>
        </Alert>
      )}

      {dados.funis.length === 0 ? (
        <EmptyState description={T.semFunisDescricao} icon={GitBranch} title={T.semFunisTitulo} />
      ) : (
        dados.funis.map((funil) => (
          <section aria-label={`Funil ${funil.nome}`} className="grid gap-2" key={funil.id}>
            <h3 className="text-sm font-semibold tracking-tight">{funil.nome}</h3>
            <Card as="ul" className="divide-y divide-border p-0" layout="plain">
              {funil.etapas.map((etapa) => {
                const chave = chaveDaLinha(funil.id, etapa.chave);

                return (
                  <LinhaDeEtapa
                    erro={porLinha[chave]}
                    etapa={etapa}
                    funil={funil}
                    key={chave}
                    onAlterar={(campo, valor) => alterar(chave, campo, valor)}
                    opcoes={opcoes}
                    somenteLeitura={somenteLeitura}
                    valor={valores[chave]}
                  />
                );
              })}
            </Card>
          </section>
        ))
      )}

      {!somenteLeitura && dados.funis.length > 0 && (
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            disabled={!mudou}
            loading={guardar.isPending}
            loadingText={T.salvando}
            onClick={salvarRascunho}
            size="sm"
            type="button"
            variant="outline"
          >
            {TEXTOS_FLUXO.salvarComoRascunho}
          </Button>
          <Button
            disabled={!podeSalvar}
            loading={gravar.isPending}
            loadingText={T.salvando}
            size="sm"
            type="submit"
          >
            {T.salvar}
          </Button>
        </div>
      )}
    </Form>
  );
}

/** @param {{ onSujoChange?: (sujo: boolean) => void }} props */
export function SecaoEtapas({ onSujoChange }) {
  const { user } = useAuth();
  const { data, isPending, error, refetch } = useGatilhosDeEtapa();
  const [aviso, setAviso] = useState('');
  const [geracao, setGeracao] = useState(0);
  const podeLer = PAPEIS_PERSONA.includes(user?.role);
  const somenteLeitura = !PAPEIS_GESTAO_BOT.includes(user?.role);

  if (!podeLer) {
    return (
      <p className="text-sm text-muted-foreground" role="note">
        {T.soDono}
      </p>
    );
  }

  async function recarregar() {
    await refetch();
    setGeracao((atual) => atual + 1);
  }

  let conteudo = null;

  if (error && !data) {
    conteudo = (
      <div className="grid gap-3">
        {isAccessError(error) ? (
          <AcessoIndisponivel error={error} />
        ) : (
          <ApiErrorAlert error={error} title={T.erroCarregarTitulo} />
        )}
        {!isAccessError(error) && (
          <div>
            <Button onClick={() => refetch()} size="sm" type="button" variant="outline">
              {T.tentarDeNovo}
            </Button>
          </div>
        )}
      </div>
    );
  } else if (data) {
    conteudo = (
      <>
        {somenteLeitura && (
          <p className="mb-4 text-sm text-muted-foreground" role="note">
            {T.soDono}
          </p>
        )}
        <FormEtapas
          dados={data}
          key={geracao}
          onPublicado={async () => {
            await recarregar();
            setAviso(TEXTOS_FLUXO.gatilhosPublicado);
          }}
          onRecarregar={recarregar}
          onSalvo={setAviso}
          onSujoChange={onSujoChange}
          somenteLeitura={somenteLeitura}
        />
      </>
    );
  }

  return (
    <>
      <AsyncContent loading={isPending && !error} skeleton={<EtapasSkeleton />}>
        {conteudo}
      </AsyncContent>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </>
  );
}
