/**
 * @file Página pública do link de autoagendamento (`/agendar/:token`, S3-B01), sem login: o
 * cliente escolhe o serviço, o dia e depois o horário livre (a lista recolhe ao marcar), informa nome e WhatsApp, aceita o aviso de
 * privacidade e agenda. Sem horário livre na semana, pode entrar na lista de espera (S3-B02) com
 * os dias e a parte do dia, quando a empresa consegue avisar. O token fica só na URL (nada em
 * `localStorage`, nada em log). Pensada para celular (390 px) primeiro, com alvos de toque
 * grandes e erros anunciados.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  CalendarCheck,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  ListPlus,
} from 'lucide-react';
import { useParams } from 'react-router-dom';

import { CampoForm } from '@/components/campo-form';
import { FieldError } from '@/components/field-error';
import { PaginaPublicaSkeleton } from '@/components/loading-skeletons-telas';
import { LoadingState } from '@/components/loading-state';
import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import { salvarBlob } from '@/lib/download';
import { focusFirstInvalidField } from '@/lib/form-validation';
import { cn } from '@/lib/utils';
import { toApiError } from '@/services/api';

import {
  entrarNaEsperaPublica,
  obterAgendamentoPublico,
  reservarPublico,
} from '../api/agendamento-publico.api';
import { useHorariosPublicos } from '../hooks/use-horarios-publicos';
import {
  chaveDoHorario,
  corpoDaEsperaPublica,
  corpoDoPedidoPublico,
  DIAS_POR_SEMANA_PUBLICA,
  esperaInicial,
  hojeNoFuso,
  horariosPorDia,
  lerErroPublico,
  profissionaisDoServico,
  rotuloDaSemanaPublica,
  rotuloDoDiaPublico,
  SEMANAS_PUBLICAS,
  somarDiasPublico,
  TEXTOS_AGENDAMENTO_PUBLICO as T,
  validarEsperaPublica,
  validarPedidoPublico,
} from '../lib/agendamento-publico';
import { arquivoDeCalendario } from '../lib/arquivo-de-calendario';

const novaChave = () => globalThis.crypto.randomUUID();

/** Moldura da página: sem menu, centrada, no visual do app. */
function Moldura({ children }) {
  return (
    <main className="app-safe-area min-h-dvh bg-background [--safe-padding-inline:1rem] [--safe-padding-block:1.5rem] sm:[--safe-padding-block:2.5rem]">
      <Card layout="plain" className="mx-auto grid w-full max-w-2xl gap-6 p-5 shadow-sm sm:p-8">
        {children}
      </Card>
    </main>
  );
}

function Aviso({ icone: Icone, titulo, texto, children }) {
  return (
    <Moldura>
      <div className="flow-entra grid justify-items-center gap-3 py-8 text-center" role="status">
        <Icone aria-hidden="true" className="size-6 text-muted-foreground" />
        <h1 className="text-lg font-semibold">{titulo}</h1>
        {texto && <p className="max-w-sm text-sm text-muted-foreground">{texto}</p>}
        {children}
      </div>
    </Moldura>
  );
}

/** Um botão de escolha (serviço ou horário), com estado anunciado. */
function Opcao({ selecionado, onClick, children, className }) {
  return (
    <Button
      aria-pressed={selecionado}
      className={cn('h-auto min-h-11 justify-start py-2 text-left whitespace-normal', className)}
      onClick={onClick}
      type="button"
      variant={selecionado ? 'default' : 'outline'}
    >
      {children}
    </Button>
  );
}

/** Os horários livres do serviço, uma semana por vez, a partir da primeira que tem vaga. */
function EscolhaDeHorario({
  token,
  dados,
  servicoId,
  horario,
  onEscolher,
  onEntrarNaEspera,
  erro,
  versao,
}) {
  const [diaEscolhido, setDiaEscolhido] = useState(null);
  const hoje = useMemo(() => hojeNoFuso(dados.fuso), [dados.fuso]);
  const leitura = useHorariosPublicos({ token, servicoId, hoje, versao });
  const { semana, de, ate, procurando } = leitura;
  const dias = procurando ? [] : horariosPorDia(leitura.horarios ?? []);
  const mostrarQuem = dados.escopo.tipo !== 'profissional';
  const diaAberto = dias.find((dia) => dia.data === diaEscolhido) ?? dias[0];

  // Semana, dia, resposta do servidor e horário escolhido mudam a altura.
  const chaveDaAltura = [
    horario?.hora,
    procurando,
    Boolean(leitura.horarios),
    Boolean(leitura.erro),
    leitura.trocando,
    de,
    diaAberto?.data,
  ].join();

  if (horario) {
    return (
      <AlturaNaTroca chave={chaveDaAltura}>
        <fieldset className="grid gap-2" id="escolha-horario">
          <legend className="mb-1 text-base font-semibold">{T.horario}</legend>
          <div className="flow-entra flex items-center justify-between gap-3 rounded-lg border border-primary bg-primary/5 px-3 py-2">
            <p className="min-w-0 text-sm" role="status">
              <span className="block font-medium first-letter:uppercase">
                {rotuloDoDiaPublico(horario.data)} às {horario.hora}
              </span>
              {mostrarQuem && (
                <span className="block text-muted-foreground">
                  {T.com(horario.recursoNome, horario.recursoTipo)}
                </span>
              )}
            </p>
            <Button onClick={() => onEscolher(null)} size="sm" type="button" variant="outline">
              {T.trocarHorario}
            </Button>
          </div>
        </fieldset>
      </AlturaNaTroca>
    );
  }

  return (
    <AlturaNaTroca chave={chaveDaAltura}>
      <fieldset className="grid gap-3" id="escolha-horario">
        <legend className="mb-1 text-base font-semibold">{T.horario}</legend>
        <div className="flex items-center justify-between gap-2">
          <Button
            aria-label={T.semanaAnterior}
            disabled={procurando || semana === 0}
            onClick={() => leitura.irPara(semana - 1)}
            size="icon"
            type="button"
            variant="outline"
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <p aria-live="polite" className="text-center text-sm text-muted-foreground">
            {procurando ? T.procurando : rotuloDaSemanaPublica(de, ate)}
          </p>
          <Button
            aria-label={T.proximaSemana}
            disabled={procurando || semana >= SEMANAS_PUBLICAS - 1}
            onClick={() => leitura.irPara(semana + 1)}
            size="icon"
            type="button"
            variant="outline"
          >
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>

        {!leitura.horarios && !leitura.erro && (
          <div aria-busy="true" className="grid gap-2">
            <LoadingState somenteLeitor label={T.carregando} />
            <Skeleton className="h-11" />
            <Skeleton className="h-11" />
          </div>
        )}

        {leitura.erro && (
          <Alert icon={CircleAlert} role="alert" variant="destructive">
            <div className="grid gap-2">
              <p className="text-sm">
                {lerErroPublico(toApiError(leitura.erro))?.texto ?? T.erroHorarios}
              </p>
              <Button
                className="w-fit"
                onClick={leitura.tentarDeNovo}
                size="sm"
                type="button"
                variant="outline"
              >
                {T.tentarDeNovo}
              </Button>
            </div>
          </Alert>
        )}

        {!procurando && leitura.horarios && dias.length === 0 && (
          <div className="flow-aparece grid gap-3" role="status">
            <p className="text-sm text-muted-foreground">
              {leitura.acabou ? T.semHorariosAdiante : T.semHorarios}
            </p>
            {leitura.procurarAdiante && (
              <Button className="w-full sm:w-fit" onClick={leitura.procurarAdiante} type="button">
                {T.verProximo}
                <ChevronRight aria-hidden="true" />
              </Button>
            )}
            {onEntrarNaEspera && (
              <div className="grid gap-2 rounded-lg border border-border bg-surface px-3 py-3">
                <p className="text-sm">{T.espera.oferta}</p>
                <Button
                  className="w-full sm:w-fit"
                  onClick={() => onEntrarNaEspera({ de, ate })}
                  type="button"
                  variant="outline"
                >
                  <ListPlus aria-hidden="true" />
                  {T.espera.entrar}
                </Button>
              </div>
            )}
          </div>
        )}

        {diaAberto && (
          <div className="flow-aparece grid gap-3">
            {leitura.pulou && (
              <p className="text-sm font-medium" role="status">
                {T.proximoHorario(dias[0].rotulo, dias[0].horarios[0].hora)}
              </p>
            )}
            <div aria-label={T.dia} className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group">
              {dias.map((dia) => (
                <Opcao
                  className="justify-center text-center first-letter:uppercase"
                  key={dia.data}
                  onClick={() => setDiaEscolhido(dia.data)}
                  selecionado={dia.data === diaAberto.data}
                >
                  <span className="first-letter:uppercase">{dia.rotulo.replace('-feira', '')}</span>
                </Opcao>
              ))}
            </div>
            <TrocaDeConteudo
              aria-label={diaAberto.rotulo}
              chave={diaAberto.data}
              className="grid gap-2"
              role="group"
            >
              <p className="text-sm font-medium first-letter:uppercase">{diaAberto.rotulo}</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {diaAberto.horarios.map((item) => (
                  <Opcao
                    key={chaveDoHorario(item)}
                    onClick={() => onEscolher(item)}
                    selecionado={false}
                  >
                    <span className="grid">
                      <span className="font-medium tabular-nums">{item.hora}</span>
                      {mostrarQuem && (
                        <span className="text-xs opacity-80">
                          {T.com(item.recursoNome, item.recursoTipo)}
                        </span>
                      )}
                    </span>
                  </Opcao>
                ))}
              </div>
            </TrocaDeConteudo>
          </div>
        )}
        <FieldError id="escolha-horario-erro" message={erro} />
      </fieldset>
    </AlturaNaTroca>
  );
}

/** Os campos da lista de espera: profissional (se houver escolha), dias e parte do dia. */
function CamposDaEspera({ dados, servicoId, espera, onMudar, onVoltar, erros, hoje }) {
  const lista = dados.listaDeEspera;
  const profissionais = profissionaisDoServico(lista.profissionais, servicoId);
  const ultimoDia = somarDiasPublico(hoje, SEMANAS_PUBLICAS * DIAS_POR_SEMANA_PUBLICA - 1);

  return (
    <fieldset className="grid gap-4" id="escolha-espera">
      <legend className="mb-1 text-base font-semibold">{T.espera.titulo}</legend>
      <Button className="w-fit" onClick={onVoltar} size="sm" type="button" variant="ghost">
        <ChevronLeft aria-hidden="true" />
        {T.espera.voltar}
      </Button>
      {profissionais.length > 1 && (
        <CampoForm id="espera-profissional" label={T.espera.profissional}>
          {(controle) => (
            <NativeSelect
              {...controle}
              onChange={(event) => onMudar({ recursoId: event.target.value })}
              value={espera.recursoId}
            >
              <option value="">{T.espera.qualquerProfissional}</option>
              {profissionais.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nome}
                </option>
              ))}
            </NativeSelect>
          )}
        </CampoForm>
      )}
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <CampoForm erro={erros.dataDe} id="espera-data-de" label={T.espera.dataDe} obrigatorio>
          {(controle) => (
            <Input
              {...controle}
              max={ultimoDia}
              min={hoje}
              onChange={(event) => onMudar({ dataDe: event.target.value })}
              type="date"
              value={espera.dataDe}
            />
          )}
        </CampoForm>
        <CampoForm erro={erros.dataAte} id="espera-data-ate" label={T.espera.dataAte} obrigatorio>
          {(controle) => (
            <Input
              {...controle}
              max={somarDiasPublico(espera.dataDe || hoje, lista.diasMaximo)}
              min={espera.dataDe || hoje}
              onChange={(event) => onMudar({ dataAte: event.target.value })}
              type="date"
              value={espera.dataAte}
            />
          )}
        </CampoForm>
      </div>
      <CampoForm erro={erros.periodo} id="espera-periodo" label={T.espera.periodo} obrigatorio>
        {(controle) => (
          <NativeSelect
            {...controle}
            onChange={(event) => onMudar({ periodo: event.target.value })}
            value={espera.periodo}
          >
            {lista.periodos.map((periodo) => (
              <option key={periodo} value={periodo}>
                {T.periodos[periodo] ?? periodo}
              </option>
            ))}
          </NativeSelect>
        )}
      </CampoForm>
      <p className="rounded-lg border border-border bg-surface px-3 py-2 text-sm" id="espera-como">
        {lista.comoFunciona}
      </p>
    </fieldset>
  );
}

/** O formulário inteiro, com os dados da página já lidos. */
function Agendamento({ token, dados, onAgendado, onNaLista, onFechou }) {
  const [servicoId, setServicoId] = useState(
    dados.servicos.length === 1 ? dados.servicos[0].id : null,
  );
  const [horario, setHorario] = useState(null);
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [aceite, setAceite] = useState(false);
  const [isca, setIsca] = useState('');
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState(null);
  const [versaoDosHorarios, setVersaoDosHorarios] = useState(0);
  const [espera, setEspera] = useState(null);
  const chave = useRef(novaChave());
  const reservar = useMutation({ mutationFn: (corpo) => reservarPublico(token, corpo) });
  const entrarNaEspera = useMutation({
    mutationFn: (corpo) => entrarNaEsperaPublica(token, corpo),
  });
  const enviando = reservar.isPending || entrarNaEspera.isPending;
  const servico = dados.servicos.find((item) => item.id === servicoId) ?? null;
  const hoje = useMemo(() => hojeNoFuso(dados.fuso), [dados.fuso]);
  const naEspera = espera !== null && Boolean(dados.listaDeEspera);
  const aviso = naEspera ? dados.listaDeEspera.aviso : dados.aviso;

  function escolherServico(id) {
    setServicoId(id);
    setHorario(null);
    setEspera(null);
    chave.current = novaChave();
  }

  function abrirEspera(semana) {
    setEspera(esperaInicial(semana));
    setHorario(null);
    setErros({});
    setErroGeral(null);
    chave.current = novaChave();
  }

  function fecharEspera() {
    setEspera(null);
    setErros({});
    setErroGeral(null);
    chave.current = novaChave();
  }

  function mudarEspera(parte) {
    setEspera((atual) => ({ ...atual, ...parte }));
    setErros((atuais) => ({ ...atuais, dataDe: undefined, dataAte: undefined }));
    chave.current = novaChave();
  }

  function tratarErro(error) {
    const lido = lerErroPublico(toApiError(error));

    if (lido?.fecha) {
      onFechou(lido.texto);

      return;
    }

    if (lido?.horarioTomado && !naEspera) {
      setHorario(null);
      setVersaoDosHorarios((atual) => atual + 1);
      chave.current = novaChave();
    }

    // Nos outros erros a chave fica: tentar de novo repete o mesmo pedido (idempotente).
    setErros(lido?.campos ?? {});
    setErroGeral(lido?.texto ?? null);
  }

  function enviarEspera(form) {
    const locais = validarEsperaPublica({
      ...espera,
      nome,
      telefone,
      aceite,
      hoje,
      diasMaximo: dados.listaDeEspera.diasMaximo,
    });

    if (Object.keys(locais).length > 0) {
      setErros(locais);
      setErroGeral(null);

      focusFirstInvalidField(form, [
        ...(locais.dataDe ? ['espera-data-de'] : []),
        ...(locais.dataAte ? ['espera-data-ate'] : []),
        ...(locais.nome ? ['agendar-nome'] : []),
        ...(locais.telefone ? ['agendar-telefone'] : []),
        ...(locais.aceite ? ['agendar-aceite'] : []),
      ]);

      return;
    }

    setErros({});
    setErroGeral(null);

    entrarNaEspera.mutate(
      corpoDaEsperaPublica({ servicoId, espera, nome, telefone, chave: chave.current, isca }),
      { onSuccess: () => onNaLista({ servico, espera }), onError: tratarErro },
    );
  }

  // Marcado o horário, a lista recolhe e a tela segue para "Seus dados".
  useEffect(() => {
    if (!horario) {
      return;
    }

    const campo = document.getElementById('agendar-nome');

    campo?.focus({ preventScroll: true });
    campo?.closest('fieldset')?.scrollIntoView({ block: 'start' });
  }, [horario]);

  function escolherHorario(item) {
    setHorario(item);
    setErros((atuais) => ({ ...atuais, horario: undefined }));
    setErroGeral(null);
    chave.current = novaChave();
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (naEspera) {
      enviarEspera(event.currentTarget);

      return;
    }

    const locais = validarPedidoPublico({ horario, nome, telefone, aceite });

    if (Object.keys(locais).length > 0) {
      setErros(locais);
      setErroGeral(null);

      focusFirstInvalidField(event.currentTarget, [
        ...(locais.horario ? ['escolha-horario'] : []),
        ...(locais.nome ? ['agendar-nome'] : []),
        ...(locais.telefone ? ['agendar-telefone'] : []),
        ...(locais.aceite ? ['agendar-aceite'] : []),
      ]);

      return;
    }

    setErros({});
    setErroGeral(null);

    reservar.mutate(
      corpoDoPedidoPublico({ servicoId, horario, nome, telefone, chave: chave.current, isca }),
      { onSuccess: () => onAgendado({ servico, horario }), onError: tratarErro },
    );
  }

  if (dados.servicos.length === 0) {
    return <p className="text-sm text-muted-foreground">{T.semServicos}</p>;
  }

  return (
    <Form className="flow-entra grid gap-6" noValidate onSubmit={handleSubmit}>
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-base font-semibold">{T.servico}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {dados.servicos.map((item) => (
            <Opcao
              key={item.id}
              onClick={() => escolherServico(item.id)}
              selecionado={item.id === servicoId}
            >
              <span className="grid">
                <span className="font-medium">{item.nome}</span>
                <span className="text-xs opacity-80">{T.duracao(item.duracaoMinutos)}</span>
              </span>
            </Opcao>
          ))}
        </div>
      </fieldset>

      <AlturaNaTroca chave={`${servicoId}-${naEspera}`}>
        <TrocaDeConteudo
          chave={!servicoId ? 'servico' : naEspera ? 'espera' : 'horario'}
          className="min-w-0"
        >
          {' '}
          {servicoId && naEspera && (
            <CamposDaEspera
              dados={dados}
              erros={erros}
              espera={espera}
              hoje={hoje}
              onMudar={mudarEspera}
              onVoltar={fecharEspera}
              servicoId={servicoId}
            />
          )}
          {servicoId && !naEspera && (
            <EscolhaDeHorario
              dados={dados}
              erro={erros.horario}
              horario={horario}
              key={servicoId}
              onEntrarNaEspera={dados.listaDeEspera ? abrirEspera : null}
              onEscolher={escolherHorario}
              servicoId={servicoId}
              token={token}
              versao={versaoDosHorarios}
            />
          )}
          {!servicoId && (
            <p className="text-sm text-muted-foreground" id="escolha-horario" tabIndex={-1}>
              {T.escolhaServico}
            </p>
          )}
        </TrocaDeConteudo>
      </AlturaNaTroca>

      <fieldset className="grid gap-4 border-t border-border pt-5">
        <legend className="mb-1 text-base font-semibold">{T.seusDados}</legend>
        <CampoForm erro={erros.nome} id="agendar-nome" label={T.nome} obrigatorio>
          {(controle) => (
            <Input
              {...controle}
              autoComplete="name"
              maxLength={120}
              onChange={(event) => setNome(event.target.value)}
              value={nome}
            />
          )}
        </CampoForm>
        <CampoForm
          ajuda={naEspera ? T.espera.telefoneAjuda : T.telefoneAjuda}
          erro={erros.telefone}
          id="agendar-telefone"
          label={T.telefone}
          obrigatorio
        >
          {(controle) => (
            <Input
              {...controle}
              autoComplete="tel"
              inputMode="tel"
              maxLength={25}
              onChange={(event) => setTelefone(event.target.value)}
              type="tel"
              value={telefone}
            />
          )}
        </CampoForm>
        {/* Campo-isca: invisível para gente e para leitor de tela; robô que preenche não agenda. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <Input
            autoComplete="off"
            name="site"
            onChange={(event) => setIsca(event.target.value)}
            tabIndex={-1}
            value={isca}
          />
        </div>
      </fieldset>

      <div className="grid gap-2">
        <p
          className="rounded-lg border border-border bg-surface px-3 py-2 text-sm"
          id="agendar-aviso"
        >
          {aviso.texto}
        </p>
        <label className="flex min-h-11 items-start gap-2 text-sm" htmlFor="agendar-aceite">
          <Checkbox
            aria-describedby={erros.aceite ? 'agendar-aceite-erro agendar-aviso' : 'agendar-aviso'}
            aria-invalid={erros.aceite ? true : undefined}
            checked={aceite}
            id="agendar-aceite"
            onCheckedChange={(marcado) => setAceite(Boolean(marcado))}
          />
          {T.aceite}
        </label>
        <FieldError id="agendar-aceite-erro" message={erros.aceite} />
      </div>

      {erroGeral && (
        <Alert icon={CircleAlert} role="alert" variant="destructive">
          <p className="text-sm">{erroGeral}</p>
        </Alert>
      )}

      <Button
        aria-busy={enviando}
        className="w-full sm:w-auto"
        disabled={enviando}
        loading={enviando}
        loadingText={naEspera ? T.espera.enviando : T.agendando}
        type="submit"
      >
        {naEspera ? T.espera.enviar : T.agendar}
      </Button>
    </Form>
  );
}

/** @param {{ servico: object, horario: object }} agendado @param {string | null} [empresa] */
function baixarParaOCalendario({ servico, horario }, empresa) {
  const arquivo = arquivoDeCalendario({
    titulo: T.tituloNoCalendario(servico.nome, empresa),
    descricao: T.descricaoNoCalendario(
      servico.nome,
      T.com(horario.recursoNome, horario.recursoTipo),
    ),
    inicio: horario.inicio,
    duracaoMinutos: servico.duracaoMinutos,
    id: `${horario.recursoId}-${Date.parse(horario.inicio)}@matiz`,
  });

  salvarBlob(new Blob([arquivo], { type: 'text/calendar;charset=utf-8' }), T.arquivoDoCalendario);
}

/**
 * Página pública do link de autoagendamento (`/agendar/:token`), sem login.
 */
export default function AgendamentoPublicoPage() {
  const { token } = useParams();
  const [agendado, setAgendado] = useState(null);
  const [naLista, setNaLista] = useState(null);
  const [fechou, setFechou] = useState(null);
  const pagina = useQuery({
    queryKey: ['agendamento-publico', token],
    queryFn: ({ signal }) => obterAgendamentoPublico(token, { signal }),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    retry: false,
  });

  if (agendado) {
    return (
      <Aviso icone={CalendarCheck} titulo={T.sucessoTitulo}>
        <p className="text-sm font-medium">
          {T.anote(
            agendado.servico.nome,
            rotuloDoDiaPublico(agendado.horario.data),
            agendado.horario.hora,
            T.com(agendado.horario.recursoNome, agendado.horario.recursoTipo),
          )}
        </p>
        <Button
          className="mt-1"
          onClick={() => baixarParaOCalendario(agendado, pagina.data?.empresa.nome)}
          type="button"
          variant="outline"
        >
          <CalendarPlus aria-hidden="true" />
          {T.calendario}
        </Button>
        <p className="max-w-sm text-sm text-muted-foreground">{T.sucessoTexto}</p>
      </Aviso>
    );
  }

  if (naLista) {
    const { espera, servico } = naLista;

    return (
      <Aviso
        icone={ListPlus}
        texto={pagina.data?.listaDeEspera?.comoFunciona}
        titulo={T.espera.sucessoTitulo}
      >
        <p className="text-sm font-medium">
          {T.espera.resumo(
            servico.nome,
            rotuloDoDiaPublico(espera.dataDe),
            rotuloDoDiaPublico(espera.dataAte),
            T.periodos[espera.periodo] ?? espera.periodo,
          )}
        </p>
      </Aviso>
    );
  }

  const erro = pagina.error ? lerErroPublico(toApiError(pagina.error)) : null;

  if (fechou || erro) {
    return (
      <Aviso
        icone={CircleAlert}
        texto={fechou ?? erro?.texto ?? T.erros.CARREGAR}
        titulo={T.indisponivelTitulo}
      >
        {!fechou && !erro?.fecha && (
          <Button className="mt-2" onClick={() => pagina.refetch()} type="button" variant="outline">
            {T.tentarDeNovo}
          </Button>
        )}
      </Aviso>
    );
  }

  if (pagina.isPending) {
    return (
      <Moldura>
        <PaginaPublicaSkeleton opcoes={2} label={T.carregando} />
      </Moldura>
    );
  }

  const { data: dados } = pagina;

  return (
    <Moldura>
      <header className="flow-entra grid gap-1">
        {dados.empresa.nome && (
          <p className="text-sm text-muted-foreground">{dados.empresa.nome}</p>
        )}
        <h1 className="text-xl font-semibold">{T.titulo}</h1>
        {dados.escopo.nome && <p className="text-sm text-muted-foreground">{dados.escopo.nome}</p>}
      </header>
      <Agendamento
        dados={dados}
        key={token}
        onAgendado={setAgendado}
        onFechou={setFechou}
        onNaLista={setNaLista}
        token={token}
      />
    </Moldura>
  );
}
