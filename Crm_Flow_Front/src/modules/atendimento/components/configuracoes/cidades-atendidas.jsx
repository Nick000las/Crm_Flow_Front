/**
 * @file Bloco "Cidades atendidas" da tela "Sobre a empresa" (S2-AJ05): limita o atendimento às cidades
 * da lista e, se o dono quiser, convida quem é de fora para uma visita. Grava junto com a chave do
 * próximo passo (mesmo PUT), que segue como está gravada, e mostra o erro do back no campo.
 */
import { useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { StatusToast } from '@/components/status-toast';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

import { usePoliticas, useSalvarPoliticas } from '../../hooks/use-politicas';
import { useRascunhoDaSecao } from '../../hooks/use-rascunho-da-secao';
import {
  corpoDasPoliticas,
  erroDasPoliticas,
  mesmasPoliticas,
  previaDasPoliticas,
} from '../../lib/politicas';
import { TEXTOS_POLITICAS as T } from '../../lib/politicas-textos';
import { ChaveComAjuda } from './chave-com-ajuda';
import { PoliticasCidades } from './politicas-cidades';

/**
 * O editor: o rascunho é `null` (sem edição) ou a política que o dono está mexendo; o que vale é
 * sempre o do cache, até ele mudar algo.
 */
function EditorDasCidades({ config }) {
  const prefixo = useId();
  // Só a parte das cidades: a chave do próximo passo mora em Jeito de conversar.
  const [rascunho, setRascunho] = useState(null);
  const [aviso, setAviso] = useState('');
  const gravar = useSalvarPoliticas();
  const valor = { ...config.politicas, geografia: rascunho ?? config.politicas.geografia };
  const sujo = !mesmasPoliticas(valor, config.politicas);
  const semCidadeComGeografia = valor.geografia.ligada && valor.geografia.cidades.length === 0;
  const erroDoServidor = erroDasPoliticas(gravar.error);
  const previa = previaDasPoliticas(valor);

  function alterar(mudanca) {
    setAviso('');

    if (gravar.error) {
      gravar.reset();
    }

    setRascunho({ ...valor.geografia, ...mudanca });
  }

  function descartar() {
    setAviso('');
    gravar.reset();
    setRascunho(null);
  }

  function salvar() {
    if (semCidadeComGeografia || !sujo) {
      return;
    }

    setAviso('');

    gravar.mutate(corpoDasPoliticas(valor), {
      onSuccess: () => {
        setRascunho(null);
        setAviso(T.salvas);
      },
    });
  }

  useRascunhoDaSecao({
    sujo,
    salvando: gravar.isPending,
    podeSalvar: !semCidadeComGeografia,
    salvar,
    descartar,
  });

  return (
    <>
      {gravar.error && !erroDoServidor && <ApiErrorAlert error={gravar.error} />}
      <Card className="grid gap-5 p-5" layout="plain">
        <ChaveComAjuda
          ajuda={valor.geografia.ligada ? T.geografiaLigadaAjuda : T.geografiaDesligadaAjuda}
          aoMudar={(ligada) => alterar({ ligada })}
          desabilitado={gravar.isPending}
          id={`${prefixo}-geografia`}
          ligado={valor.geografia.ligada}
          rotulo={T.geografiaRotulo}
        />
        {semCidadeComGeografia && (
          <FieldError id={`${prefixo}-sem-cidade`} message={T.geografiaAviso} />
        )}

        {(valor.geografia.ligada || valor.geografia.cidades.length > 0) && (
          <div className="grid gap-5 border-t border-border pt-5">
            <PoliticasCidades
              cidades={valor.geografia.cidades}
              desabilitado={gravar.isPending}
              onChange={(cidades) => alterar({ cidades })}
            />
            <FieldError id={`${prefixo}-erro`} message={erroDoServidor} />
            <ChaveComAjuda
              ajuda={T.convitePresencialAjuda}
              aoMudar={(convite) => alterar({ convitePresencial: convite })}
              desabilitado={gravar.isPending || !valor.geografia.ligada}
              id={`${prefixo}-convite`}
              ligado={valor.geografia.convitePresencial}
              rotulo={T.convitePresencialRotulo}
            />
          </div>
        )}

        {previa.length > 0 && (
          <details className="text-xs text-muted-foreground">
            <summary className="w-fit cursor-pointer font-medium">{T.previaTitulo}</summary>
            <ul className="mt-2 grid gap-2 rounded-lg border border-border bg-surface/60 p-3 font-mono break-words">
              {previa.map((linha) => (
                <li key={linha}>{linha}</li>
              ))}
            </ul>
          </details>
        )}
      </Card>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </>
  );
}

/** Quem monta já conferiu que é o DONO. */
export function CidadesAtendidas() {
  const id = useId();
  const { data, isPending, error } = usePoliticas();

  return (
    <section aria-labelledby={id} className="grid gap-3" data-cidades-atendidas="">
      <h3 className="text-sm font-semibold tracking-tight" id={id}>
        {T.geografiaTitulo}
      </h3>
      {error && <ApiErrorAlert error={error} title={T.erroCarregarTitulo} />}
      {isPending && !error && (
        <div aria-busy="true" role="status">
          <span className="sr-only">{T.carregando}</span>
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      )}
      {data?.politicas && <EditorDasCidades config={data} />}
    </section>
  );
}
