/**
 * @file Cartão "Google Calendar" da página Minha conta: conectar o Google da própria pessoa,
 * escolher o calendário de cada profissional, sala ou unidade e acompanhar a sincronização. Só existe quando
 * o tenant tem o módulo `agenda`.
 */
import { useCallback, useEffect, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Recolhivel } from '@/components/motion/recolhivel';
import { StatusToast } from '@/components/status-toast';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';

import {
  useConectarGoogle,
  useDesconectarGoogle,
  useEstadoGoogle,
} from '../hooks/use-google-calendar';
import {
  AGENDA_FEATURE,
  AGENDA_MODULO,
  avisoDoRetorno,
  dataDaConexao,
  estadoDaTela,
  ESTADOS_DA_TELA,
  leituraIndisponivel,
  naoConfigurado,
  semParametrosDeRetorno,
  textoDaUltimaSincronizacao,
  ultimaLeituraDoGoogle,
} from '../lib/google-calendar';
import { GoogleCalendarVinculos } from './google-calendar-vinculos';

const ID_AVISO = 'google-calendar-aviso';

function ExplicacaoDoQueFazemos() {
  return (
    <div className="grid gap-2 rounded-lg border border-border bg-surface px-3.5 py-3 text-sm">
      <p className="font-medium">O que o Matiz faz com o seu Google Calendar</p>
      <ul className="grid list-disc gap-1.5 pl-5 text-muted-foreground">
        <li>
          <strong className="font-medium text-foreground">O que lemos:</strong> só os intervalos
          ocupados do calendário escolhido, para não oferecer um horário em que você já tem
          compromisso. Não copiamos título, descrição nem convidados dos seus eventos.
        </li>
        <li>
          <strong className="font-medium text-foreground">O que escrevemos:</strong> ao confirmar um
          agendamento no Matiz, criamos o evento no calendário escolhido. Ao remarcar ou cancelar,
          atualizamos ou removemos esse evento.
        </li>
        <li>
          O que vale é a agenda do Matiz. Se o Google estiver fora do ar, o agendamento é feito do
          mesmo jeito e vai para o Google depois.
        </li>
      </ul>
    </div>
  );
}

function Corpo({ user }) {
  const estado = useEstadoGoogle();
  const conectar = useConectarGoogle();
  const desconectar = useDesconectarGoogle();
  const [params, setParams] = useSearchParams();
  const [avisoRetorno, setAvisoRetorno] = useState(() => avisoDoRetorno(params));
  const [mensagem, setMensagem] = useState(null);
  const [erroDeConexao, setErroDeConexao] = useState(null);
  const [reautorizar, setReautorizar] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const aoPedirReautorizar = useCallback(() => setReautorizar(true), []);

  useEffect(() => {
    if (params.has('google') || params.has('motivo')) {
      setParams(semParametrosDeRetorno(params), { replace: true });
    }
  }, [params, setParams]);

  function conectarAgora() {
    setErroDeConexao(null);

    conectar.mutate(undefined, {
      onSuccess: ({ url }) => window.location.assign(url),
      onError: (erro) => {
        if (naoConfigurado(erro)) {
          estado.refetch();

          return;
        }

        setErroDeConexao(erro);
      },
    });
  }

  const botaoConectar = (rotulo) => (
    <Button
      type="button"
      className="self-start justify-self-start"
      loading={conectar.isPending}
      disabled={conectar.isPending}
      onClick={conectarAgora}
    >
      {rotulo}
    </Button>
  );

  if (estado.isError) {
    return (
      <div className="grid gap-3">
        <ApiErrorAlert error={estado.error} title="Não foi possível carregar a integração" />
        <Button
          type="button"
          variant="outline"
          className="self-start justify-self-start"
          onClick={() => estado.refetch()}
        >
          Tentar de novo
        </Button>
      </div>
    );
  }

  const dados = estado.data;
  const tela = reautorizar && dados.conexao ? ESTADOS_DA_TELA.REAUTORIZAR : estadoDaTela(dados);

  return (
    <div className="flex flex-col gap-4">
      {/* A margem anula o `gap` do pai, que sumiria de uma vez; o respiro vai dentro. */}
      <Recolhivel aberto={Boolean(avisoRetorno)} className="-mb-4">
        {avisoRetorno && (
          <div className="pb-4">
            <Alert
              id={ID_AVISO}
              variant={avisoRetorno.tipo === 'sucesso' ? 'success' : 'warning'}
              role={avisoRetorno.tipo === 'sucesso' ? 'status' : 'alert'}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p>{avisoRetorno.texto}</p>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setAvisoRetorno(null)}
                >
                  Dispensar
                </Button>
              </div>
            </Alert>
          </div>
        )}
      </Recolhivel>

      {tela === ESTADOS_DA_TELA.DESCONECTADO && (
        <div className="flow-entra grid gap-4">
          <ExplicacaoDoQueFazemos />
          {botaoConectar('Conectar Google Calendar')}
        </div>
      )}

      {tela === ESTADOS_DA_TELA.REAUTORIZAR && (
        <div className="flow-entra grid gap-4">
          <Alert variant="warning">
            <p className="font-medium">O Google recusou o acesso ao seu calendário</p>
            <p className="mt-0.5 opacity-90">
              Isso acontece quando a senha da conta Google muda ou o acesso é revogado. Enquanto
              você não reconectar, os agendamentos continuam normais e esperam para ir ao Google.
            </p>
          </Alert>
          {botaoConectar('Reconectar Google Calendar')}
        </div>
      )}

      {tela === ESTADOS_DA_TELA.CONECTADO && dados.conexao && (
        <div className="flow-entra grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 text-sm">
              Conectado como{' '}
              <strong className="font-medium break-all">
                {dados.conexao.contaGoogle ?? 'sua conta Google'}
              </strong>
              {dataDaConexao(dados.conexao.conectadaEm)
                ? ` desde ${dataDaConexao(dados.conexao.conectadaEm)}`
                : ''}
              .
              <span className="block text-xs text-muted-foreground" data-ultima-sincronizacao="">
                {textoDaUltimaSincronizacao(ultimaLeituraDoGoogle(dados.vinculos))}
              </span>
            </p>
            <Button type="button" variant="outline" onClick={() => setConfirmando(true)}>
              Desconectar
            </Button>
          </div>
          {leituraIndisponivel(dados.vinculos) && (
            <Alert variant="warning">
              <p className="text-foreground">
                Não conseguimos ler o seu Google Calendar na última tentativa. Enquanto isso, o
                Matiz usa os horários ocupados da última leitura e tenta de novo sozinho.
              </p>
            </Alert>
          )}
          <GoogleCalendarVinculos
            user={user}
            estado={dados}
            onAviso={setMensagem}
            onReautorizar={aoPedirReautorizar}
          />
          <ExplicacaoDoQueFazemos />
        </div>
      )}

      <ApiErrorAlert error={erroDeConexao} title="Não foi possível conectar" />

      <ModalPresence>
        {confirmando && (
          <ConfirmationDialog
            title="Desconectar o Google Calendar?"
            description="O Matiz deixa de ter acesso à sua conta Google e nenhum profissional, sala ou unidade fica ligado a um calendário. Os eventos já criados no Google continuam lá; os novos agendamentos não vão mais para ele."
            confirmLabel="Desconectar"
            pendingLabel="Desconectando…"
            onClose={() => setConfirmando(false)}
            onConfirm={async () => {
              await desconectar.mutateAsync();
              setReautorizar(false);
              setMensagem('Google Calendar desconectado.');
            }}
          />
        )}
      </ModalPresence>

      <StatusToast message={mensagem} onDismiss={() => setMensagem(null)} />
    </div>
  );
}

export function GoogleCalendarSection() {
  const { user } = useAuth();

  if (!podeVer({ moduleKey: AGENDA_MODULO, feature: AGENDA_FEATURE }, user)) {
    return null;
  }

  return <CartaoDoGoogle user={user} />;
}

/** Sem a integração configurada no ambiente o cartão não aparece (nem enquanto se descobre). */
function CartaoDoGoogle({ user }) {
  const estado = useEstadoGoogle();

  if (
    estado.isPending ||
    (estado.data && estadoDaTela(estado.data) === ESTADOS_DA_TELA.NAO_CONFIGURADO)
  ) {
    return null;
  }

  return (
    <Card className="flow-entra" data-tour="settings-google-calendar">
      <CardHeader>
        <div className="grid gap-1">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Integrações
          </p>
          <CardTitle className="flex items-center gap-2">
            <CalendarDays className="size-4" aria-hidden="true" />
            Google Calendar
          </CardTitle>
          <CardDescription>
            Conecte o seu Google para que a agenda respeite os seus compromissos e crie os
            agendamentos como eventos.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <Corpo user={user} />
      </CardContent>
    </Card>
  );
}
