/**
 * @file Seção "Lembretes" das Configurações do Atendimento (S2-B06 e S2-B07): os lembretes
 * (24 h, 2 h, os dois ou nenhum), a confirmação, os templates da Meta para fora da janela de 24 horas e a
 * anamnese antes da consulta. Uma gravação só, com aviso de alterações não salvas. Só o DONO.
 */
import { useEffect, useId, useState } from 'react';
import { BellRing } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { AsyncContent } from '@/components/loading-skeletons';
import { SectionIntro } from '@/components/section-intro';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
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
import {
  alternarAntecedencia,
  antecedenciaMarcada,
  corpoDosLembretes,
  mudou,
  TIPOS_DE_TEMPLATE,
  validarLembretes,
  valoresDosLembretes,
} from '../../lib/lembretes';
import { TEXTOS_LEMBRETES as T } from '../../lib/lembretes-textos';
import { LembretesAnamnese } from './lembretes-anamnese';
import { LembretesTemplate } from './lembretes-template';

function LembretesSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-4" role="status">
      <span className="sr-only">{T.carregando}</span>
      <Skeleton className="h-40 w-full rounded-xl" />
      <Skeleton className="h-56 w-full rounded-xl" />
    </div>
  );
}

/** Título de um bloco da tela, com a descrição visível. */
function Bloco({ titulo, descricao, children }) {
  const idTitulo = useId();

  return (
    <section aria-labelledby={idTitulo} className="grid gap-3">
      <div className="grid gap-1">
        <h3 className="text-sm font-semibold tracking-tight" id={idTitulo}>
          {titulo}
        </h3>
        {descricao && <p className="max-w-prose text-sm text-muted-foreground">{descricao}</p>}
      </div>
      {children}
    </section>
  );
}

/**
 * Montado com a configuração já carregada: o rascunho nasce dela.
 *
 * @param {{
 *   dados: import('../../api/lembretes.api').LembretesDoTenant,
 *   onSujoChange?: (sujo: boolean) => void,
 * }} props
 */
function EditorDosLembretes({ dados, onSujoChange }) {
  const prefixo = useId();
  const [valores, setValores] = useState(() => valoresDosLembretes(dados.configuracao));
  const [mostrarErros, setMostrarErros] = useState(false);
  const [aviso, setAviso] = useState('');
  const gravar = useSalvarLembretes();
  const servicos = useServicosDaAgenda();
  const formularios = useFormulariosDisponiveis();
  const salvos = valoresDosLembretes(dados.configuracao);
  const sujo = mudou(valores, salvos);
  const todosOsErros = validarLembretes(valores, dados.opcoes);
  const erros = mostrarErros ? todosOsErros : {};

  useEffect(() => {
    onSujoChange?.(sujo);
  }, [sujo, onSujoChange]);

  useEffect(() => () => onSujoChange?.(false), [onSujoChange]);

  useEffect(() => {
    if (!sujo) {
      return undefined;
    }

    function aoSairDaPagina(event) {
      event.preventDefault();
      event.returnValue = '';
    }

    window.addEventListener('beforeunload', aoSairDaPagina);

    return () => window.removeEventListener('beforeunload', aoSairDaPagina);
  }, [sujo]);

  function alterar(parte) {
    setValores((atuais) => ({ ...atuais, ...parte }));

    if (gravar.error) {
      gravar.reset();
    }
  }

  function alterarTemplate(tipo, proximo) {
    alterar({ templates: { ...valores.templates, [tipo]: proximo } });
  }

  function handleSubmit(event) {
    event.preventDefault();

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

  const listaDeServicos = servicos.data?.itens ?? [];
  const listaDeFormularios = formularios.data ?? [];

  return (
    <>
      <Form className="grid gap-8" noValidate onSubmit={handleSubmit}>
        {gravar.error && <ApiErrorAlert error={gravar.error} />}

        <Bloco descricao={T.janela.ajuda} titulo={T.janela.legenda}>
          <fieldset className="grid gap-2">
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
            <p className="max-w-prose text-xs text-muted-foreground">{T.janela.marqueAsDuas}</p>
          </fieldset>

          <div className="surface-subtle grid gap-1 px-4 py-3 text-xs text-muted-foreground">
            <p className="font-medium text-foreground">{T.botoes.titulo}</p>
            <p>{T.botoes.confirmo}</p>
            <p>{T.botoes.remarcar}</p>
          </div>

          <div className="flex items-start gap-3">
            <Switch
              aria-describedby={`${prefixo}-confirmacao-ajuda`}
              aria-label={T.confirmacao.rotulo}
              checked={valores.confirmacaoAtiva}
              onCheckedChange={(confirmacaoAtiva) => alterar({ confirmacaoAtiva })}
            />
            <div className="grid gap-0.5">
              <span aria-hidden="true" className="text-sm leading-none font-medium">
                {T.confirmacao.rotulo}
              </span>
              <span className="text-xs text-muted-foreground" id={`${prefixo}-confirmacao-ajuda`}>
                {T.confirmacao.ajuda}
              </span>
            </div>
          </div>
        </Bloco>

        <Bloco descricao={T.template.descricao} titulo={T.template.titulo}>
          <div className="grid gap-3">
            {TIPOS_DE_TEMPLATE.map((tipo) => (
              <LembretesTemplate
                aceitas={dados.opcoes.variaveisPorTipo[tipo] ?? []}
                erros={erros}
                key={tipo}
                onChange={(proximo) => alterarTemplate(tipo, proximo)}
                sugerido={dados.templatesSugeridos?.[tipo]}
                tipo={tipo}
                valor={valores.templates[tipo]}
              />
            ))}
          </div>
        </Bloco>

        <Bloco descricao={T.anamnese.descricao} titulo={T.anamnese.titulo}>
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
        </Bloco>

        <Card className="overflow-hidden p-0" layout="plain">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-surface/60 px-5 py-3">
            <p className="max-w-prose text-xs text-muted-foreground">
              {mostrarErros && Object.keys(todosOsErros).length > 0 ? T.erroNoCampo : T.quemEnvia}
            </p>
            <Button
              disabled={!sujo}
              loading={gravar.isPending}
              loadingText={T.salvando}
              size="sm"
              type="submit"
            >
              {T.salvar}
            </Button>
          </div>
        </Card>
      </Form>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </>
  );
}

/**
 * @param {{ onSujoChange?: (sujo: boolean) => void }} props  avisa a página quando há rascunho.
 */
export function SecaoLembretes({ onSujoChange }) {
  const { user } = useAuth();
  const { data, isPending, error } = useLembretes();

  if (!PAPEIS_GESTAO_BOT.includes(user?.role)) {
    return (
      <p className="text-sm text-muted-foreground" role="note">
        {T.naoEntrou}
      </p>
    );
  }

  let conteudo = null;

  if (data) {
    conteudo = <EditorDosLembretes dados={data} onSujoChange={onSujoChange} />;
  } else if (error) {
    conteudo = isAccessError(error) ? (
      <AcessoIndisponivel error={error} />
    ) : (
      <ApiErrorAlert error={error} />
    );
  }

  return (
    <div className="grid gap-5">
      <SectionIntro description={T.descricao} heading="h3" icon={BellRing} title={T.titulo} />
      <AsyncContent loading={isPending && !error} skeleton={<LembretesSkeleton />}>
        {conteudo}
      </AsyncContent>
    </div>
  );
}
