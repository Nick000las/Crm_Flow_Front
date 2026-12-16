/**
 * @file Bloco "Comportamento nas conversas" da seção Bot (S2-G09): irritação vai para a equipe,
 * resposta citada, resposta longa dividida e "ainda está aí?". Tudo desligado por padrão; grava as
 * quatro chaves juntas, com a versão lida.
 */
import { useEffect, useId, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';

import {
  useComportamentoDoBot,
  useSalvarComportamentoDoBot,
} from '../../hooks/use-comportamento-do-bot';
import {
  corpoDoComportamento,
  erroDosMinutos,
  erroDoTextoDoAviso,
  LIMITES_DO_COMPORTAMENTO as L,
  mesmoComportamento,
  rascunhoDoValor,
} from '../../lib/comportamento-do-bot';
import { TEXTOS_COMPORTAMENTO as T } from '../../lib/comportamento-do-bot-textos';

const HTTP_CONFLITO = 409;

/** Uma chave com o rótulo e a explicação. */
function Chave({ id, rotulo, ajuda, ligado, desabilitado, aoMudar }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="grid min-w-0 gap-1">
        <Label htmlFor={id}>{rotulo}</Label>
        <p className="text-sm text-muted-foreground" id={`${id}-ajuda`}>
          {ajuda}
        </p>
      </div>
      <Switch
        aria-describedby={`${id}-ajuda`}
        checked={ligado}
        disabled={desabilitado}
        id={id}
        onCheckedChange={aoMudar}
      />
    </div>
  );
}

/** O editor: o rascunho é `null` até o dono mexer; o que vale é o do cache. */
function EditorDoComportamento({ config, onSujoChange }) {
  const id = useId();
  const gravar = useSalvarComportamentoDoBot();
  const [rascunho, setRascunho] = useState(null);
  const [aviso, setAviso] = useState('');
  const gravado = rascunhoDoValor(config.valor);
  const valor = rascunho ?? gravado;
  const sujo = !mesmoComportamento(valor, gravado);
  const erroMinutos = valor.aindaEstaAi.ligado ? erroDosMinutos(valor.aindaEstaAi.minutos) : null;
  const erroTexto = erroDoTextoDoAviso(valor.aindaEstaAi.texto);
  const conflito = gravar.error?.status === HTTP_CONFLITO;
  const ocupado = gravar.isPending;

  useEffect(() => {
    onSujoChange?.(sujo);
  }, [sujo, onSujoChange]);

  useEffect(() => () => onSujoChange?.(false), [onSujoChange]);

  function alterar(mudanca) {
    setAviso('');

    if (gravar.error) {
      gravar.reset();
    }

    setRascunho({ ...valor, ...mudanca });
  }

  function alterarAviso(mudanca) {
    alterar({ aindaEstaAi: { ...valor.aindaEstaAi, ...mudanca } });
  }

  function descartar() {
    setAviso('');
    gravar.reset();
    setRascunho(null);
  }

  function salvar() {
    if (!sujo || erroMinutos || erroTexto) {
      return;
    }

    gravar.mutate(corpoDoComportamento(valor, config.versao), {
      onSuccess: () => {
        setRascunho(null);
        setAviso(T.salvo);
      },
    });
  }

  return (
    <Card className="grid gap-5 p-5" layout="plain">
      <Chave
        aoMudar={(ligado) => alterar({ irritacaoVaiParaHumano: ligado })}
        ajuda={T.irritacaoAjuda}
        desabilitado={ocupado}
        id={`${id}-irritacao`}
        ligado={valor.irritacaoVaiParaHumano}
        rotulo={T.irritacao}
      />
      <Chave
        aoMudar={(ligado) => alterar({ responderCitando: ligado })}
        ajuda={T.citandoAjuda}
        desabilitado={ocupado}
        id={`${id}-citando`}
        ligado={valor.responderCitando}
        rotulo={T.citando}
      />
      <Chave
        aoMudar={(ligado) => alterar({ dividirRespostaLonga: ligado })}
        ajuda={T.dividirAjuda}
        desabilitado={ocupado}
        id={`${id}-dividir`}
        ligado={valor.dividirRespostaLonga}
        rotulo={T.dividir}
      />
      <Chave
        aoMudar={(ligado) => alterarAviso({ ligado })}
        ajuda={T.aindaEstaAiAjuda}
        desabilitado={ocupado}
        id={`${id}-ainda`}
        ligado={valor.aindaEstaAi.ligado}
        rotulo={T.aindaEstaAi}
      />

      {valor.aindaEstaAi.ligado && (
        <div className="grid gap-4 border-l-2 border-border pl-4">
          <div className="grid max-w-xs gap-1.5">
            <Label htmlFor={`${id}-minutos`}>{T.minutos}</Label>
            <Input
              aria-describedby={`${id}-minutos-ajuda${erroMinutos ? ` ${id}-minutos-erro` : ''}`}
              aria-invalid={erroMinutos ? true : undefined}
              disabled={ocupado}
              id={`${id}-minutos`}
              inputMode="numeric"
              onChange={(evento) => alterarAviso({ minutos: evento.target.value })}
              value={valor.aindaEstaAi.minutos}
            />
            <p className="text-xs text-muted-foreground" id={`${id}-minutos-ajuda`}>
              {T.minutosAjuda(L.minutosMinimo, L.minutosMaximo)}
            </p>
            <FieldError id={`${id}-minutos-erro`} message={erroMinutos} />
          </div>

          <div className="grid gap-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <Label htmlFor={`${id}-texto`}>{T.texto}</Label>
              <span className="text-xs text-muted-foreground tabular-nums">
                {T.contador(valor.aindaEstaAi.texto.trim().length, L.textoMaximo)}
              </span>
            </div>
            <Textarea
              aria-describedby={`${id}-texto-ajuda${erroTexto ? ` ${id}-texto-erro` : ''}`}
              aria-invalid={erroTexto ? true : undefined}
              disabled={ocupado}
              id={`${id}-texto`}
              maxLength={L.textoMaximo}
              onChange={(evento) => alterarAviso({ texto: evento.target.value })}
              placeholder={L.textoPadrao}
              value={valor.aindaEstaAi.texto}
            />
            <p className="text-xs text-muted-foreground" id={`${id}-texto-ajuda`}>
              {T.textoAjuda(L.textoPadrao)}
            </p>
            <FieldError id={`${id}-texto-erro`} message={erroTexto} />
          </div>
        </div>
      )}

      {conflito ? (
        <p className="text-sm text-destructive" role="alert">
          {T.conflito}
        </p>
      ) : (
        gravar.error && <ApiErrorAlert error={gravar.error} />
      )}

      <div className="flex flex-wrap justify-end gap-2">
        <Button disabled={!sujo || ocupado} onClick={descartar} type="button" variant="outline">
          {T.descartar}
        </Button>
        <Button
          disabled={!sujo || ocupado || Boolean(erroMinutos || erroTexto)}
          onClick={salvar}
          type="button"
        >
          {ocupado ? T.salvando : T.salvar}
        </Button>
      </div>

      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </Card>
  );
}

/** Lê a chave do tenant (só DONO) e mostra o editor; erro e carregamento têm estado próprio. */
export function ComportamentoDoBot({ onSujoChange }) {
  const id = useId();
  const { data, isPending, error } = useComportamentoDoBot();

  let conteudo;

  if (error) {
    conteudo = <ApiErrorAlert error={error} />;
  } else if (isPending) {
    conteudo = (
      <div aria-busy="true" role="status">
        <span className="sr-only">{T.carregando}</span>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  } else if (!data || typeof data.valor !== 'object') {
    // Back sem a chave (versão antiga): melhor nada do que uma tela quebrada.
    return null;
  } else {
    conteudo = <EditorDoComportamento config={data} onSujoChange={onSujoChange} />;
  }

  return (
    <section aria-labelledby={`${id}-titulo`} className="grid gap-3" data-comportamento-do-bot="">
      <div className="grid gap-1">
        <h3
          className="flex items-center gap-2 text-sm font-semibold tracking-tight"
          id={`${id}-titulo`}
        >
          <SlidersHorizontal aria-hidden="true" className="size-4 text-muted-foreground" />
          {T.titulo}
        </h3>
        <p className="text-sm text-muted-foreground">{T.descricao}</p>
      </div>
      {conteudo}
    </section>
  );
}
