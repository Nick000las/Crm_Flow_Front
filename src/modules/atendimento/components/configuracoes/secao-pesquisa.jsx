/**
 * @file Seção "Pesquisa de satisfação" das Configurações do Atendimento (S2-F04): liga ou desliga a
 * pergunta de 1 a 5 enviada quando a conversa é encerrada (desligada por padrão), o texto da
 * pergunta e o resultado do período (média, respostas e notas). Só o DONO (flag do inbox).
 */
import { useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { StatusToast } from '@/components/status-toast';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';

import { PAPEIS_GESTAO_BOT } from '../../constants';
import { useChaveExibida } from '../../hooks/use-chave-exibida';
import {
  usePesquisaConfig,
  useResumoDaPesquisa,
  useSalvarPesquisa,
} from '../../hooks/use-pesquisa-de-satisfacao';
import { useRascunhoDaSecao } from '../../hooks/use-rascunho-da-secao';
import {
  corpoDaPesquisa,
  erroDoTexto,
  erroDoTextoNoServidor,
  LIMITES_DA_PESQUISA,
  mediaFormatada,
  mesmaPesquisa,
  NOTAS_DA_PESQUISA,
  PERIODO_PADRAO_DA_PESQUISA,
  PERIODOS_DA_PESQUISA,
} from '../../lib/pesquisa-de-satisfacao';
import { TEXTOS_PESQUISA as T } from '../../lib/pesquisa-de-satisfacao-textos';
import { PesquisaEsqueleto, ResumoDaPesquisaEsqueleto } from './esqueletos-das-secoes';

const HTTP_CONFLITO = 409;

/** O editor: o rascunho é `null` até o dono mexer; o que vale é o do cache. */
function EditorDaPesquisa({ config }) {
  const id = useId();
  // `null` = sem edição: vale o texto gravado. A chave salva sozinha.
  const [rascunho, setRascunho] = useState(null);
  const [aviso, setAviso] = useState('');
  const [tentou, setTentou] = useState(false);
  const gravar = useSalvarPesquisa();
  const valor = { ativo: config.ativo, texto: rascunho ?? config.texto };
  const sujo = !mesmaPesquisa(valor, config);
  const erroLocal = erroDoTexto(valor.texto);
  const erroDoCampo = erroDoTextoNoServidor(gravar.error) ?? (tentou ? erroLocal : null);
  const conflito = gravar.error?.status === HTTP_CONFLITO;

  function alterar(texto) {
    setAviso('');

    if (gravar.error) {
      gravar.reset();
    }

    setRascunho(texto);
  }

  function descartar() {
    setAviso('');
    setTentou(false);
    gravar.reset();
    setRascunho(null);
  }

  function salvar() {
    setTentou(true);

    if (!sujo || erroLocal) {
      return;
    }

    setAviso('');

    gravar.mutate(corpoDaPesquisa(valor, config.versao), {
      onSuccess: () => {
        setRascunho(null);
        setTentou(false);
        setAviso(T.salvo);
      },
    });
  }

  /** Só a chave mudou: salva na hora, sem levar o texto em edição. */
  function alternar(ativo) {
    setAviso('');

    gravar.mutate(corpoDaPesquisa({ ativo, texto: config.texto }, config.versao), {
      onSuccess: () => setAviso(T.salvo),
    });
  }

  useRascunhoDaSecao({ sujo, salvando: gravar.isPending, salvar, descartar });

  return (
    <Card className="grid gap-5 p-5" layout="plain">
      <div className="flex items-start justify-between gap-4">
        <div className="grid min-w-0 gap-1">
          <Label htmlFor={`${id}-ativo`}>{T.chave}</Label>
          <p className="text-sm text-muted-foreground" id={`${id}-estado`}>
            {valor.ativo ? T.ligada : T.desligada}
          </p>
        </div>
        <Switch
          aria-describedby={`${id}-estado`}
          checked={valor.ativo}
          disabled={gravar.isPending}
          id={`${id}-ativo`}
          onCheckedChange={alternar}
        />
      </div>

      <div className="grid gap-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <Label htmlFor={`${id}-texto`}>{T.textoRotulo}</Label>
          <span className="text-xs text-muted-foreground tabular-nums">
            {T.contador(valor.texto.trim().length, LIMITES_DA_PESQUISA.textoMaximo)}
          </span>
        </div>
        <Textarea
          aria-describedby={`${id}-texto-ajuda${erroDoCampo ? ` ${id}-texto-erro` : ''}`}
          aria-invalid={erroDoCampo ? true : undefined}
          disabled={gravar.isPending}
          id={`${id}-texto`}
          maxLength={LIMITES_DA_PESQUISA.textoMaximo}
          onChange={(evento) => alterar(evento.target.value)}
          value={valor.texto}
        />
        <p className="text-xs text-muted-foreground" id={`${id}-texto-ajuda`}>
          {T.textoAjuda(LIMITES_DA_PESQUISA.textoMinimo, LIMITES_DA_PESQUISA.textoMaximo)}
        </p>
        <FieldError id={`${id}-texto-erro`} message={erroDoCampo} />
      </div>

      <ul className="grid list-disc gap-1.5 pl-5 text-sm text-muted-foreground">
        {T.regras.map((regra) => (
          <li key={regra}>{regra}</li>
        ))}
      </ul>

      {conflito ? (
        <p className="flow-aparece text-sm text-destructive" role="alert">
          {T.conflito}
        </p>
      ) : (
        gravar.error &&
        !erroDoTextoNoServidor(gravar.error) && <ApiErrorAlert error={gravar.error} />
      )}

      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </Card>
  );
}

/** Um número do resumo, com o rótulo. */
function Numero({ rotulo, valor, detalhe }) {
  return (
    <div className="surface-subtle grid gap-0.5 p-3">
      <p className="text-xs text-muted-foreground">{rotulo}</p>
      <p className="text-xl font-semibold tabular-nums">{valor}</p>
      {detalhe && <p className="text-xs text-muted-foreground">{detalhe}</p>}
    </div>
  );
}

/** O resultado do período: média, respostas, perguntas enviadas e quantas de cada nota. */
function ResumoDaPesquisa() {
  const id = useId();
  const [dias, setDias] = useState(PERIODO_PADRAO_DA_PESQUISA);
  const { data, isPending, error, isPlaceholderData } = useResumoDaPesquisa(dias);
  const diasExibidos = useChaveExibida(dias, isPlaceholderData);
  const [veioDoEsqueleto] = useState(isPending);

  return (
    <section aria-labelledby={`${id}-titulo`} className="grid gap-3" data-pesquisa-resumo="">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h3 className="text-sm font-semibold" id={`${id}-titulo`}>
          {T.resumoTitulo}
        </h3>
        <div className="grid gap-1">
          <Label htmlFor={`${id}-periodo`}>{T.periodoRotulo}</Label>
          <NativeSelect
            id={`${id}-periodo`}
            onChange={(evento) => setDias(Number(evento.target.value))}
            value={String(dias)}
          >
            {PERIODOS_DA_PESQUISA.map((opcao) => (
              <option key={opcao} value={opcao}>
                {T.periodo(opcao)}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>

      {error ? (
        <ApiErrorAlert error={error} />
      ) : isPending || !data ? (
        <ResumoDaPesquisaEsqueleto label={T.carregandoResumo} />
      ) : (
        <TrocaDeConteudo
          chave={diasExibidos}
          className={veioDoEsqueleto ? 'flow-aparece' : undefined}
        >
          <Card className="grid gap-4 p-5" layout="plain">
            <div className="grid gap-3 sm:grid-cols-3">
              <Numero rotulo={T.media} valor={mediaFormatada(data.media)} />
              <Numero
                detalhe={T.taxa(data.taxaDeResposta)}
                rotulo={T.respondidas}
                valor={data.respondidas}
              />
              <Numero rotulo={T.enviadas} valor={data.enviadas} />
            </div>

            {data.respondidas === 0 ? (
              <p className="text-sm text-muted-foreground">{T.semRespostas}</p>
            ) : (
              <ul className="grid gap-1.5" aria-label={T.resumoTitulo}>
                {NOTAS_DA_PESQUISA.map((nota) => {
                  const quantas = data.distribuicao?.[nota] ?? 0;
                  const largura = Math.round((quantas / data.respondidas) * 100);

                  return (
                    <li
                      className="grid grid-cols-[4.5rem_1fr_2.5rem] items-center gap-2"
                      key={nota}
                    >
                      <span className="text-xs text-muted-foreground">{T.notaRotulo(nota)}</span>
                      <span
                        aria-hidden="true"
                        className="h-2 overflow-hidden rounded-full bg-muted"
                      >
                        <span
                          className="block h-full rounded-full bg-primary"
                          style={{ width: `${largura}%` }}
                        />
                      </span>
                      <span className="text-right text-xs tabular-nums">{quantas}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </TrocaDeConteudo>
      )}
    </section>
  );
}

/** Lê a configuração (só DONO) e mostra o editor e o resultado. */
export function SecaoPesquisa() {
  const { user } = useAuth();
  const { data, isPending, error } = usePesquisaConfig();
  const somenteDono = !PAPEIS_GESTAO_BOT.includes(user?.role);

  if (somenteDono) {
    return (
      <p className="text-sm text-muted-foreground" role="note">
        {T.soDono}
      </p>
    );
  }

  if (error) {
    return <ApiErrorAlert error={error} title={T.erroCarregarTitulo} />;
  }

  if (isPending || typeof data?.ativo !== 'boolean') {
    return <PesquisaEsqueleto label={T.carregando} />;
  }

  return (
    <div className="flow-entra grid gap-6" data-secao-pesquisa="">
      <p className="text-sm text-muted-foreground">{T.descricao}</p>
      <EditorDaPesquisa config={data} />
      <ResumoDaPesquisa />
    </div>
  );
}
