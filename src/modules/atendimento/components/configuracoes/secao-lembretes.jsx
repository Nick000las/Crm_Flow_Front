/**
 * @file Seção "Lembretes" das Configurações do Atendimento (S2-B06 e S2-B07): os lembretes
 * (24 h, 2 h, os dois ou nenhum), a confirmação, os templates da Meta para fora da janela de 24 horas e a
 * anamnese antes da consulta. Uma gravação só, com aviso de alterações não salvas. Só o DONO.
 */
import { useId, useState } from 'react';
import { BellRing, CalendarCheck, ClipboardList } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { AsyncContent } from '@/components/loading-skeletons';
import { StatusToast } from '@/components/status-toast';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Form } from '@/components/ui/form';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { useServicosDaAgenda } from '@/modules/agenda/hooks/use-reservas';
import { useFormulariosDisponiveis } from '@/modules/crm/hooks/use-links-formulario';
import { isAccessError } from '@/services/api-error';

import { PAPEIS_GESTAO_BOT } from '../../constants';
import { useLembretes, useSalvarLembretes } from '../../hooks/use-lembretes';
import { useRascunhoDaSecao } from '../../hooks/use-rascunho-da-secao';
import {
  alternarAntecedencia,
  antecedenciaMarcada,
  corpoDosLembretes,
  mudou,
  validarLembretes,
  valoresDosLembretes,
} from '../../lib/lembretes';
import { TEXTOS_LEMBRETES as T } from '../../lib/lembretes-textos';
import { useTemplates } from '../../templates/hooks/use-templates';
import { LembretesAnamnese } from './lembretes-anamnese';
import { LembretesTemplate } from './lembretes-template';

const SEM_LEMBRETE = 'desligado';
const LEMBRETE_PADRAO = '24h';

function LembretesSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-4" role="status">
      <span className="sr-only">{T.carregando}</span>
      <Skeleton className="h-39 w-full rounded-xl" />
      <Skeleton className="h-64 w-full rounded-xl" />
      <Skeleton className="h-60 w-full rounded-xl" />
    </div>
  );
}

/**
 * Um aviso ao cliente: título, a chave que o liga, o que se ajusta nele e, em "Saiba mais", as
 * explicações longas.
 *
 * @param {{ textos: { titulo: string, descricao: string }, icone: import('lucide-react').LucideIcon,
 *   chave: { rotulo: string, legenda?: string, ligada: boolean, aoMudar: (ligada: boolean) => void },
 *   detalhes?: string[], children: import('react').ReactNode }} props
 */
function CartaoDoAviso({ textos, icone: Icone, chave, detalhes, children }) {
  const id = useId();

  return (
    <Card aria-labelledby={`${id}-titulo`} as="section" className="grid gap-4 p-5" layout="plain">
      <div className="flex items-start gap-3">
        <Icone aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        <div className="grid min-w-0 flex-1 gap-0.5">
          <h3 className="text-sm leading-snug font-semibold" id={`${id}-titulo`}>
            {textos.titulo}
          </h3>
          <p className="text-xs text-muted-foreground" id={`${id}-descricao`}>
            {textos.descricao}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {chave.legenda && (
            <span aria-hidden="true" className="text-xs text-muted-foreground max-sm:hidden">
              {chave.legenda}
            </span>
          )}
          <Switch
            aria-describedby={`${id}-descricao`}
            aria-label={chave.rotulo}
            checked={chave.ligada}
            onCheckedChange={chave.aoMudar}
          />
        </div>
      </div>

      {children}

      {detalhes && (
        <details className="text-xs text-muted-foreground">
          <summary className="w-fit cursor-pointer rounded-sm font-medium outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50">
            {T.saibaMais}
            <span className="sr-only">: {textos.titulo}</span>
          </summary>
          <ul className="mt-2 grid max-w-prose list-disc gap-1.5 pl-4 leading-relaxed">
            {detalhes.map((texto) => (
              <li key={texto}>{texto}</li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  );
}

/**
 * Montado com a configuração já carregada: o rascunho nasce dela.
 *
 * @param {{
 *   dados: import('../../api/lembretes.api').LembretesDoTenant,
 * }} props
 */
function EditorDosLembretes({ dados }) {
  const prefixo = useId();
  const [valores, setValores] = useState(() => valoresDosLembretes(dados.configuracao));
  const [mostrarErros, setMostrarErros] = useState(false);
  const [aviso, setAviso] = useState('');
  const templates = useTemplates();
  const mensagens = Array.isArray(templates.data) ? templates.data : [];
  const aprovados = [
    ...new Map(
      mensagens
        .filter((template) => template.estado === 'aprovado')
        .map((template) => [`${template.nome}|${template.idioma}`, template]),
    ).values(),
  ];
  const gravar = useSalvarLembretes();
  const servicos = useServicosDaAgenda();
  const formularios = useFormulariosDisponiveis();
  const salvos = valoresDosLembretes(dados.configuracao);
  const sujo = mudou(valores, salvos);
  const todosOsErros = validarLembretes(valores, dados.opcoes, aprovados);
  const erros = mostrarErros ? todosOsErros : {};

  function alterar(parte) {
    setValores((atuais) => ({ ...atuais, ...parte }));

    if (gravar.error) {
      gravar.reset();
    }
  }

  function alterarTemplate(tipo, proximo) {
    alterar({ templates: { ...valores.templates, [tipo]: proximo } });
  }

  function salvar() {
    if (Object.keys(todosOsErros).length > 0) {
      setMostrarErros(true);

      return;
    }

    gravar.mutate(corpoDosLembretes(valores), {
      onSuccess: (resposta) => {
        setValores(valoresDosLembretes(resposta.configuracao));
        setMostrarErros(false);
        setAviso(T.salvo);
      },
    });
  }

  useRascunhoDaSecao({
    sujo,
    salvando: gravar.isPending,
    salvar,
    descartar: () => {
      setValores(salvos);
      setMostrarErros(false);
      gravar.reset();
    },
  });

  function handleSubmit(event) {
    event.preventDefault();
    salvar();
  }

  const listaDeServicos = servicos.data?.itens ?? [];
  const listaDeFormularios = formularios.data ?? [];

  const mensagemAprovada = (tipo) => (
    <LembretesTemplate
      aceitas={dados.opcoes.variaveisPorTipo[tipo] ?? []}
      aprovados={aprovados}
      erros={erros}
      mensagens={mensagens}
      onChange={(proximo) => alterarTemplate(tipo, proximo)}
      sugerido={dados.templatesSugeridos?.[tipo]}
      tipo={tipo}
      valor={valores.templates[tipo]}
    />
  );

  return (
    <>
      <Form className="grid gap-4" noValidate onSubmit={handleSubmit}>
        {gravar.error && <ApiErrorAlert error={gravar.error} />}

        <CartaoDoAviso
          chave={{
            rotulo: T.confirmacao.rotulo,
            ligada: valores.confirmacaoAtiva,
            aoMudar: (confirmacaoAtiva) => alterar({ confirmacaoAtiva }),
          }}
          icone={CalendarCheck}
          textos={T.cartoes.confirmacao}
        >
          {mensagemAprovada('confirmacao')}
        </CartaoDoAviso>

        <CartaoDoAviso
          chave={{
            rotulo: T.janela.ligar,
            ligada: valores.lembrete !== SEM_LEMBRETE,
            aoMudar: (ligado) => alterar({ lembrete: ligado ? LEMBRETE_PADRAO : SEM_LEMBRETE }),
          }}
          detalhes={[T.janela.ajuda, T.janela.marqueAsDuas, T.botoes.confirmo, T.botoes.remarcar]}
          icone={BellRing}
          textos={T.cartoes.lembrete}
        >
          <fieldset className="grid gap-2 sm:grid-cols-2">
            <legend className="sr-only">{T.janela.legenda}</legend>
            {T.janela.opcoes.map((opcao) => {
              const idOpcao = `${prefixo}-janela-${opcao.valor}`;
              const marcada = antecedenciaMarcada(valores.lembrete, opcao.valor);

              return (
                <label
                  className={cn(
                    'flex cursor-pointer items-start gap-3 rounded-lg border px-3.5 py-3 transition-colors',
                    marcada
                      ? 'border-primary/40 bg-primary/5'
                      : 'border-border hover:bg-surface/60',
                  )}
                  htmlFor={idOpcao}
                  key={opcao.valor}
                >
                  <Checkbox
                    aria-describedby={`${idOpcao}-descricao`}
                    checked={marcada}
                    className="mt-0.5"
                    id={idOpcao}
                    onCheckedChange={(proxima) =>
                      alterar({
                        lembrete: alternarAntecedencia(valores.lembrete, opcao.valor, proxima),
                      })
                    }
                  />
                  <span className="grid gap-0.5">
                    <span className="text-sm leading-none font-medium">{opcao.rotulo}</span>
                    <span className="text-xs text-muted-foreground" id={`${idOpcao}-descricao`}>
                      {opcao.descricao}
                    </span>
                  </span>
                </label>
              );
            })}
          </fieldset>
          {mensagemAprovada('lembrete')}
        </CartaoDoAviso>

        <CartaoDoAviso
          chave={{
            rotulo: `${T.anamnese.ligar}: ${T.anamnese.padrao}`,
            legenda: T.anamnese.padrao,
            ligada: valores.anamnesePadrao.ativo,
            aoMudar: (ativo) => alterar({ anamnesePadrao: { ...valores.anamnesePadrao, ativo } }),
          }}
          detalhes={[T.anamnese.explicacao, T.quemEnvia]}
          icone={ClipboardList}
          textos={T.cartoes.anamnese}
        >
          {(servicos.error || formularios.error) && (
            <ApiErrorAlert error={servicos.error ?? formularios.error} />
          )}
          <LembretesAnamnese
            erros={erros}
            formularios={listaDeFormularios}
            limites={dados.opcoes.horasDaAnamnese}
            onPadrao={(anamnesePadrao) => alterar({ anamnesePadrao })}
            onServicos={(servicosComRegra) => alterar({ servicos: servicosComRegra })}
            padrao={valores.anamnesePadrao}
            servicos={listaDeServicos}
            servicosComRegra={valores.servicos}
          />
          {mensagemAprovada('anamnese')}
        </CartaoDoAviso>

        <FieldError
          id={`${prefixo}-erros`}
          message={Object.keys(erros).length > 0 ? T.erroNoCampo : null}
        />
      </Form>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </>
  );
}

export function SecaoLembretes() {
  const { user } = useAuth();
  const { data, isPending, error } = useLembretes();
  // O formulário espera as mensagens aprovadas: sem elas, diria que a escolhida não foi aprovada.
  const { isLoading: lendoMensagens } = useTemplates();

  if (!PAPEIS_GESTAO_BOT.includes(user?.role)) {
    return (
      <p className="text-sm text-muted-foreground" role="note">
        {T.naoEntrou}
      </p>
    );
  }

  let conteudo = null;

  if (data) {
    conteudo = <EditorDosLembretes dados={data} />;
  } else if (error) {
    conteudo = isAccessError(error) ? (
      <AcessoIndisponivel error={error} />
    ) : (
      <ApiErrorAlert error={error} />
    );
  }

  return (
    <div className="grid gap-5">
      <p className="max-w-3xl text-sm text-muted-foreground">{T.descricao}</p>
      <AsyncContent
        loading={(isPending || lendoMensagens) && !error}
        skeleton={<LembretesSkeleton />}
      >
        {conteudo}
      </AsyncContent>
    </div>
  );
}
