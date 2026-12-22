/**
 * @file Configurações › Lembretes de tarefa (Negócio M6.2 e M6.3, `crm.atividades`): o e-mail
 * para respostas e as regras por tipo de tarefa, por e-mail ou WhatsApp. O e-mail sai do domínio
 * da Matiz com o nome da empresa no remetente e este e-mail como Reply-To; o WhatsApp manda um
 * template aprovado e a resposta cai no atendimento. Todos leem; só DONO/MASTER alteram (o back
 * barra com 403) e só eles recebem a lista de templates.
 */
import { useState } from 'react';
import { BellRing, Pencil, Plus, Trash2, TriangleAlert } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { LoadingState } from '@/components/loading-state';
import { StatusToast } from '@/components/status-toast';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { getFieldError, isAccessError } from '@/services/api';

import { MENSAGEM_SOMENTE_ADMIN, PAPEIS_GESTAO } from '../../constants';
import { useAssistenteConfiguracao } from '../../hooks/use-assistente-configuracao';
import { useTiposDeAtividade } from '../../hooks/use-exportacao';
import {
  useConfigLembretes,
  useEditarRegraLembrete,
  useSalvarEmailResposta,
} from '../../hooks/use-lembretes';
import { ALVO_LEMBRETES, idDaProposta } from '../../lib/assistente-configuracao';
import { opcaoDoTipo, opcoesDeTipo } from '../../lib/atividades';
import {
  agruparRegrasPorTipo,
  avisoSemEmailResposta,
  ehWhatsapp,
  emailRespostaParaEnvio,
  emailValido,
  LIMITES_LEMBRETE,
  MAX_REGRAS_POR_TIPO,
  MENSAGENS_LEMBRETE,
  podeCriarNoTipo,
  rotuloDaAntecedencia,
  rotuloDoCanal,
  templateDaRegra,
  tituloDaRegra,
} from '../../lib/lembretes';
import { crmKeys } from '../../query-keys';
import { BotaoIcone } from '../botao-icone';
import { CampoForm } from '../campo-form';
import { OpcaoBadge } from '../opcao-badge';
import { AssistenteCard } from './assistente-card';
import { ExcluirRegraDialog } from './excluir-regra-dialog';
import { ReceberProposta } from './receber-proposta';
import { RegraDialog } from './regra-dialog';

function Carregando() {
  return (
    <div className="grid gap-2" aria-busy="true">
      <LoadingState label="Carregando lembretes…" />
      {Array.from({ length: 3 }, (_, indice) => (
        <Skeleton className="h-14" key={indice} />
      ))}
    </div>
  );
}

/** O form do e-mail. Montado com `key` pelo valor salvo: depois de salvar, recomeça limpo. */
function FormEmailResposta({ salvo, regras, podeEditar, onSalvo }) {
  const [texto, setTexto] = useState(salvo ?? '');
  const [erroLocal, setErroLocal] = useState(null);
  const salvar = useSalvarEmailResposta();
  const mudou = emailRespostaParaEnvio(texto) !== (salvo ?? null);
  const erro = erroLocal ?? (salvar.error ? getFieldError(salvar.error, 'emailResposta') : null);
  const semEmailComRegraAtiva = avisoSemEmailResposta(texto, regras);

  function enviar(valor) {
    salvar.mutate(valor, {
      onSuccess: () =>
        onSalvo(valor ? 'E-mail para respostas salvo.' : 'E-mail para respostas removido.'),
    });
  }

  function handleSubmit(event) {
    event.preventDefault();

    const valor = emailRespostaParaEnvio(texto);

    if (valor && !emailValido(valor)) {
      setErroLocal(MENSAGENS_LEMBRETE.EMAIL_INVALIDO);
      document.getElementById('lembretes-email-resposta')?.focus();

      return;
    }

    if (mudou) {
      enviar(valor);
    }
  }

  return (
    <Form className="grid gap-3" noValidate onSubmit={handleSubmit}>
      <CampoForm
        ajuda="As respostas dos contatos aos lembretes chegam neste e-mail."
        erro={erro}
        id="lembretes-email-resposta"
        label="E-mail para respostas"
      >
        {(controle) => (
          <Input
            {...controle}
            autoComplete="email"
            className="w-full max-w-md"
            disabled={!podeEditar || salvar.isPending}
            maxLength={LIMITES_LEMBRETE.EMAIL}
            onChange={(event) => {
              setTexto(event.target.value);
              setErroLocal(null);

              if (salvar.error) {
                salvar.reset();
              }
            }}
            placeholder="contato@suaempresa.com"
            type="email"
            value={texto}
          />
        )}
      </CampoForm>

      {semEmailComRegraAtiva && (
        <Alert className="max-w-2xl" icon={TriangleAlert} variant="warning">
          <p>
            Sem o e-mail para respostas, os lembretes ativos não serão enviados. Cada falha gera um
            aviso no sino para quem criou a tarefa.
          </p>
        </Alert>
      )}

      {salvar.error && !getFieldError(salvar.error, 'emailResposta') && (
        <ApiErrorAlert
          error={salvar.error}
          id="lembretes-email-erro"
          title="Não foi possível salvar"
        />
      )}

      {podeEditar && (
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={!mudou || salvar.isPending}
            loading={salvar.isPending}
            loadingText="Salvando…"
            size="sm"
            type="submit"
          >
            {emailRespostaParaEnvio(texto) || !salvo ? 'Salvar e-mail' : 'Remover e-mail'}
          </Button>
          {mudou && (
            <Button
              disabled={salvar.isPending}
              onClick={() => {
                setTexto(salvo ?? '');
                setErroLocal(null);
                salvar.reset();
              }}
              size="sm"
              type="button"
              variant="ghost"
            >
              Descartar
            </Button>
          )}
        </div>
      )}
    </Form>
  );
}

/** Uma regra: assunto ou template, antecedência, canal, ativa e as ações. */
function LinhaRegra({ regra, opcoes, podeEditar, ocupado, onAlternar, onEditar, onExcluir }) {
  const idSwitch = `regra-${regra.id}-ativa`;
  const titulo = tituloDaRegra(regra, opcoes?.templates);
  // Só a gestão recebe os templates: para os outros, a lista vazia não quer dizer que sumiu.
  const templateIndisponivel =
    podeEditar && ehWhatsapp(regra) && !templateDaRegra(regra, opcoes?.templates);

  return (
    <li className="flex flex-wrap items-center gap-3 py-2.5">
      <div className="grid min-w-0 flex-1 gap-0.5">
        <p className="min-w-0 truncate text-sm font-medium">{titulo}</p>
        <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
          <span>
            {rotuloDaAntecedencia(opcoes?.antecedencias, regra.antecedenciaMinutos)} antes ·{' '}
            {rotuloDoCanal(opcoes?.canais, regra.canal)}
          </span>
          {templateIndisponivel && (
            <span className="inline-flex items-center gap-1 text-warning">
              <TriangleAlert aria-hidden="true" className="size-3" />
              Template indisponível
            </span>
          )}
        </p>
      </div>
      <label className="flex items-center gap-2 text-xs text-muted-foreground" htmlFor={idSwitch}>
        <Switch
          aria-busy={ocupado}
          checked={regra.ativo}
          disabled={!podeEditar || ocupado}
          id={idSwitch}
          onCheckedChange={onAlternar}
        />
        {regra.ativo ? 'Ativa' : 'Desligada'}
        <span className="sr-only"> {titulo}</span>
      </label>
      {podeEditar && (
        <div className="flex shrink-0">
          <BotaoIcone icone={Pencil} onClick={onEditar} rotulo={`Editar ${titulo}`} />
          <BotaoIcone icone={Trash2} onClick={onExcluir} rotulo={`Excluir ${titulo}`} />
        </div>
      )}
    </li>
  );
}

/**
 * O 400 ao ligar pelo switch: no e-mail, falta o e-mail para respostas (`ativo`); no WhatsApp, o
 * back confere o template de novo ao reativar (`templateId`/`variaveis`).
 */
function erroDoSwitch(erro) {
  if (!erro) {
    return null;
  }

  if (getFieldError(erro, 'ativo')) {
    return MENSAGENS_LEMBRETE.SEM_EMAIL_RESPOSTA;
  }

  return getFieldError(erro, 'templateId') || getFieldError(erro, 'variaveis')
    ? MENSAGENS_LEMBRETE.TEMPLATE_NAO_SERVE
    : null;
}

/**
 * Configurações › Lembretes de tarefa (`crm.atividades`). Todos leem; só DONO/MASTER alteram.
 */
export function SecaoLembretes() {
  const { user } = useAuth();
  const podeEditar = podeVer({ roles: PAPEIS_GESTAO }, user);
  const configQuery = useConfigLembretes();
  const tiposQuery = useTiposDeAtividade();
  const alternar = useEditarRegraLembrete();
  // `undefined` = fechado; `null` = nova; objeto = editando.
  const [emEdicao, setEmEdicao] = useState(undefined);
  const [aExcluir, setAExcluir] = useState(null);
  const [aviso, setAviso] = useState(null);
  // Proposta do assistente aberta no formulário ("Ajustar").
  const [sugestao, setSugestao] = useState(null);
  const assistente = useAssistenteConfiguracao({
    alvo: ALVO_LEMBRETES,
    chaveDosDados: crmKeys.lembretes(),
    onAviso: setAviso,
  });

  if (isAccessError(configQuery.error)) {
    return <AcessoIndisponivel error={configQuery.error} />;
  }

  if (configQuery.error) {
    return <ApiErrorAlert error={configQuery.error} id="lembretes-carregar-erro" />;
  }

  if (configQuery.isPending || tiposQuery.isPending) {
    return <Carregando />;
  }

  const { emailResposta, regras, opcoes } = configQuery.data;
  const tipos = tiposQuery.data;
  const grupos = agruparRegrasPorTipo(regras, tipos);
  const podeCriar = opcoesDeTipo(tipos).some((opcao) => podeCriarNoTipo(regras, opcao.valor));
  const erroAoAlternar = erroDoSwitch(alternar.error);

  function abrir(acao) {
    setAviso(null);
    alternar.reset();
    acao();
  }

  function ajustar(proposta) {
    const id = idDaProposta(proposta);
    const regra = id ? regras.find((item) => item.id === id) : null;

    if (regra === undefined) {
      setAviso('Esta regra não existe mais. Comece uma conversa nova.');
      configQuery.refetch();

      return;
    }

    abrir(() => {
      setSugestao(proposta);
      setEmEdicao(regra);
    });
  }

  function fecharFormulario() {
    setEmEdicao(undefined);
    setSugestao(null);
  }

  function aoSalvarRegra(texto) {
    if (!texto) {
      return;
    }

    setAviso(texto);

    // Salvo pelo formulário: a conversa que gerou a proposta acabou.
    if (sugestao) {
      assistente.recomecar();
    }
  }

  function alternarRegra(regra, ativo) {
    setAviso(null);

    alternar.mutate(
      { id: regra.id, parcial: { ativo } },
      { onSuccess: () => setAviso(ativo ? 'Regra ativada.' : 'Regra desligada.') },
    );
  }

  return (
    <div className="grid gap-4">
      <div className="grid max-w-2xl gap-1 text-sm text-muted-foreground">
        <p>
          Quando uma tarefa com data se aproxima, o contato da tarefa recebe um lembrete por e-mail
          ou pelo WhatsApp. O e-mail sai em nome da sua empresa, com um link para o contato deixar
          de receber. O WhatsApp usa um template aprovado pela Meta, e a resposta chega na caixa de
          entrada do atendimento.
        </p>
        {!podeEditar && <p>{MENSAGEM_SOMENTE_ADMIN}</p>}
      </div>

      <ReceberProposta alvo={ALVO_LEMBRETES} onProposta={ajustar} />
      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />

      <Card>
        <CardHeader>
          <CardTitle>Respostas</CardTitle>
          <CardDescription>
            Obrigatório para ativar regras de e-mail. Os contatos respondem para este endereço. As
            regras de WhatsApp não usam este e-mail.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FormEmailResposta
            key={emailResposta ?? ''}
            onSalvo={setAviso}
            podeEditar={podeEditar}
            regras={regras}
            salvo={emailResposta}
          />
        </CardContent>
      </Card>

      {assistente.visivel && <AssistenteCard assistente={assistente} onAjustar={ajustar} />}

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="grid gap-1">
              <CardTitle>Regras por tipo de tarefa</CardTitle>
              <CardDescription>
                Até {MAX_REGRAS_POR_TIPO} regras por tipo. Se mais de uma estiver no prazo ao mesmo
                tempo, só a mais próxima da data é enviada.
              </CardDescription>
            </div>
            {podeEditar && (
              <Button
                disabled={!podeCriar}
                onClick={() => abrir(() => setEmEdicao(null))}
                size="sm"
                title={podeCriar ? undefined : MENSAGENS_LEMBRETE.LIMITE_DO_TIPO}
              >
                <Plus aria-hidden="true" />
                Nova regra
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="grid gap-4">
          {tiposQuery.error && (
            <ApiErrorAlert
              error={tiposQuery.error}
              id="lembretes-tipos-erro"
              title="Não foi possível carregar os tipos de tarefa"
            />
          )}
          {erroAoAlternar ? (
            <Alert icon={TriangleAlert} variant="warning">
              <p>{erroAoAlternar}</p>
            </Alert>
          ) : (
            <ApiErrorAlert
              error={alternar.error}
              id="lembretes-alternar-erro"
              title="Não foi possível mudar a regra"
            />
          )}

          {grupos.length === 0 ? (
            <EmptyState
              description="Crie uma regra para lembrar os contatos das tarefas por e-mail ou WhatsApp."
              icon={BellRing}
              title="Nenhuma regra ainda"
            />
          ) : (
            grupos.map((grupo) => (
              <section className="grid gap-1.5" key={grupo.tipo}>
                <h3 className="flex items-center gap-2">
                  <OpcaoBadge opcao={opcaoDoTipo(tipos, grupo.tipo)} />
                  <span className="text-xs text-muted-foreground">
                    {grupo.regras.length} de {MAX_REGRAS_POR_TIPO}
                  </span>
                </h3>
                <ul className="divide-y divide-border/60 rounded-xl border border-border/80 bg-surface/40 px-3.5">
                  {grupo.regras.map((regra) => (
                    <LinhaRegra
                      key={regra.id}
                      ocupado={alternar.isPending && alternar.variables?.id === regra.id}
                      onAlternar={(ativo) => alternarRegra(regra, ativo)}
                      onEditar={() => abrir(() => setEmEdicao(regra))}
                      onExcluir={() => abrir(() => setAExcluir(regra))}
                      opcoes={opcoes}
                      podeEditar={podeEditar}
                      regra={regra}
                    />
                  ))}
                </ul>
              </section>
            ))
          )}
        </CardContent>
      </Card>

      <RegraDialog
        onOpenChange={(aberto) => !aberto && fecharFormulario()}
        onSalvo={aoSalvarRegra}
        opcoes={opcoes}
        regra={emEdicao}
        regras={regras}
        sugestao={sugestao}
        temEmailResposta={Boolean(emailResposta)}
        tipos={tipos}
      />
      <ExcluirRegraDialog
        onExcluida={() => setAviso('Regra excluída.')}
        onOpenChange={(aberto) => !aberto && setAExcluir(null)}
        regra={aExcluir}
      />
    </div>
  );
}
