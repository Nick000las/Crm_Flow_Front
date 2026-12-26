/**
 * @file Padrão do trial (`/admin/trial`): quantos dias a empresa nova ganha e quantos dias antes do
 * fim o DONO é avisado, com motivo e o histórico das mudanças. Só o MASTER.
 */
import { useRef, useState } from 'react';
import { History } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { FormSkeleton } from '@/components/loading-skeletons';
import { PageHeader } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { CampoDeTexto } from '@/modules/financeiro/components/campos';
import { getFieldError, isAbortError, toApiError } from '@/services/api-error';

import { CampoDoMotivo } from '../components/campo-do-motivo';
import { useAdminRecurso } from '../hooks/use-admin-lista';
import { autorDaAlteracao, formatarDataHora } from '../lib/alteracoes';
import {
  AVISO_DIAS_MAX,
  contarDias,
  TRIAL_DIAS_MAX,
  validarPadraoDoTrial,
} from '../lib/trial-padrao';

const PATH = '/admin/trial';
const IDS = Object.freeze({
  trialDias: 'trial-duracao',
  avisoDias: 'trial-aviso',
  motivo: 'trial-motivo',
});
const CAMPOS = Object.keys(IDS);

function FormularioDoTrial({ atual, adminApi, onSalvo }) {
  const enviandoRef = useRef(false);
  const [valores, setValores] = useState(() => ({
    trialDias: String(atual.trialDias),
    avisoDias: String(atual.avisoDias),
    motivo: '',
  }));
  const [errosLocais, setErrosLocais] = useState({});
  const [erroApi, setErroApi] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const erroDo = (campo) => errosLocais[campo] ?? (erroApi ? getFieldError(erroApi, campo) : null);
  const mudou =
    valores.trialDias.trim() !== String(atual.trialDias) ||
    valores.avisoDias.trim() !== String(atual.avisoDias);

  function alterar(parcial) {
    setValores((atuais) => ({ ...atuais, ...parcial }));
    setErrosLocais({});
    setErroApi(null);
  }

  async function enviar(event) {
    event.preventDefault();

    if (enviandoRef.current || !mudou) {
      return;
    }

    const { corpo, erros } = validarPadraoDoTrial(valores);

    setErroApi(null);
    setErrosLocais(erros ?? {});

    if (erros) {
      document.getElementById(IDS[CAMPOS.find((campo) => erros[campo])])?.focus();

      return;
    }

    enviandoRef.current = true;
    setSalvando(true);

    try {
      onSalvo(await adminApi.put(PATH, corpo));

      setValores({
        trialDias: String(corpo.trialDias),
        avisoDias: String(corpo.avisoDias),
        motivo: '',
      });
    } catch (error) {
      if (!isAbortError(error)) {
        setErroApi(toApiError(error));
      }
    } finally {
      enviandoRef.current = false;
      setSalvando(false);
    }
  }

  return (
    <Form className="grid max-w-2xl gap-5" noValidate onSubmit={enviar}>
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoDeTexto
          ajuda={`De 1 a ${TRIAL_DIAS_MAX} dias. Vale só para empresas criadas depois da mudança.`}
          autoComplete="off"
          disabled={salvando}
          erro={erroDo('trialDias')}
          id={IDS.trialDias}
          inputMode="numeric"
          onChange={(trialDias) => alterar({ trialDias })}
          rotulo="Duração do trial (dias)"
          value={valores.trialDias}
        />
        <CampoDeTexto
          ajuda={`De 1 a ${AVISO_DIAS_MAX}, menor que a duração. Vale para todas as empresas em trial.`}
          autoComplete="off"
          disabled={salvando}
          erro={erroDo('avisoDias')}
          id={IDS.avisoDias}
          inputMode="numeric"
          onChange={(avisoDias) => alterar({ avisoDias })}
          rotulo="Avisar quantos dias antes do fim"
          value={valores.avisoDias}
        />
      </div>
      <CampoDoMotivo
        destino="Fica no histórico abaixo."
        disabled={salvando}
        erro={erroDo('motivo')}
        id={IDS.motivo}
        onChange={(motivo) => alterar({ motivo })}
        value={valores.motivo}
      />
      {erroApi && !CAMPOS.some((campo) => getFieldError(erroApi, campo)) && (
        <ApiErrorAlert error={erroApi} title="Não foi possível salvar o padrão" />
      )}
      <div>
        <Button disabled={!mudou} loading={salvando} loadingText="Salvando…" type="submit">
          Salvar padrão
        </Button>
      </div>
    </Form>
  );
}

function Historico({ itens }) {
  if (itens.length === 0) {
    return (
      <EmptyState
        description="Quando alguém mudar a duração ou o aviso, a mudança aparece aqui com o motivo."
        icon={History}
        title="Ninguém mudou o padrão ainda"
      />
    );
  }

  return (
    <div className="theme-data-table overflow-x-auto rounded-xl border border-border">
      <Table aria-label="Mudanças do padrão do trial">
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Data</TableHead>
            <TableHead scope="col">Duração</TableHead>
            <TableHead scope="col">Aviso antes do fim</TableHead>
            <TableHead scope="col">Motivo</TableHead>
            <TableHead scope="col">Autor</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {itens.map((item) => (
            <TableRow key={`${item.criadoEm}-${item.autorId}`}>
              <TableCell className="whitespace-nowrap tabular-nums">
                {formatarDataHora(item.criadoEm)}
              </TableCell>
              <TableCell className="tabular-nums">{contarDias(item.trialDias)}</TableCell>
              <TableCell className="tabular-nums">{contarDias(item.avisoDias)}</TableCell>
              <TableCell className="min-w-64 whitespace-normal">{item.motivo}</TableCell>
              <TableCell className="text-muted-foreground">{autorDaAlteracao(item)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export default function TrialPage() {
  const { authApi } = useAdminAuth();
  const { dados, carregando, erro } = useAdminRecurso(authApi, PATH);
  // O PUT devolve o mesmo formato do GET: a resposta substitui o que foi lido.
  const [salvo, setSalvo] = useState(null);
  const [aviso, setAviso] = useState(null);
  const atual = salvo ?? dados;

  return (
    <>
      <PageHeader
        description="Quanto dura o período de teste das empresas novas e quando o DONO é avisado do fim."
        title="Trial"
      />
      {carregando ? (
        <FormSkeleton fields={3} label="Carregando o padrão do trial…" />
      ) : !atual ? (
        <ApiErrorAlert error={erro} title="Não foi possível carregar o padrão do trial" />
      ) : (
        <div className="grid grid-cols-1 gap-6">
          <Card data-tour="admin-trial-padrao">
            <CardHeader>
              <CardTitle>Padrão do trial</CardTitle>
              <CardDescription>
                Para mudar o prazo de uma empresa que já existe, abra o tenant e altere o fim do
                trial dele.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FormularioDoTrial
                adminApi={authApi}
                atual={atual}
                onSalvo={(resposta) => {
                  setSalvo(resposta);
                  setAviso('Padrão do trial alterado.');
                }}
              />
            </CardContent>
          </Card>
          <section
            aria-labelledby="trial-historico"
            className="grid grid-cols-1 gap-3"
            data-tour="admin-trial-historico"
          >
            <h2 className="text-base font-semibold" id="trial-historico">
              Últimas mudanças
            </h2>
            <Historico itens={atual.historico ?? []} />
          </section>
        </div>
      )}
      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />
    </>
  );
}
