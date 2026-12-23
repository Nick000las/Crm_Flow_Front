/**
 * @file Bloco "Durante a conversa" da tela Jeito de conversar (S2-G09): cliente irritado vai para a
 * equipe, resposta citada e terminar com um próximo passo. Cada chave salva na hora. Dividir resposta
 * e "ainda está aí?" só agem no modo automático, que não existe na tela: seguem como estão gravados.
 */
import { useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { StatusToast } from '@/components/status-toast';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

import {
  useComportamentoDoBot,
  useSalvarComportamentoDoBot,
} from '../../hooks/use-comportamento-do-bot';
import { usePoliticas, useSalvarPoliticas } from '../../hooks/use-politicas';
import { corpoDoComportamento, valorDoComportamento } from '../../lib/comportamento-do-bot';
import { TEXTOS_COMPORTAMENTO as T } from '../../lib/comportamento-do-bot-textos';
import { corpoDasPoliticas } from '../../lib/politicas';
import { TEXTOS_POLITICAS } from '../../lib/politicas-textos';
import { ChaveComAjuda } from './chave-com-ajuda';

const HTTP_CONFLITO = 409;

const avisoDoErro = (erro) => (erro?.status === HTTP_CONFLITO ? T.conflito : T.erroSalvar);

function ChavesDoComportamento({ config, id, onAviso }) {
  const gravar = useSalvarComportamentoDoBot();
  const valor = valorDoComportamento(config.valor);

  function mudar(mudanca) {
    gravar.mutate(corpoDoComportamento({ ...valor, ...mudanca }, config.versao), {
      onSuccess: () => onAviso(T.salvo),
      onError: (erro) => onAviso(avisoDoErro(erro)),
    });
  }

  return (
    <>
      <ChaveComAjuda
        ajuda={T.irritacaoAjuda}
        aoMudar={(ligado) => mudar({ irritacaoVaiParaHumano: ligado })}
        desabilitado={gravar.isPending}
        id={`${id}-irritacao`}
        ligado={valor.irritacaoVaiParaHumano}
        rotulo={T.irritacao}
      />
      <ChaveComAjuda
        ajuda={T.citandoAjuda}
        aoMudar={(ligado) => mudar({ responderCitando: ligado })}
        desabilitado={gravar.isPending}
        id={`${id}-citando`}
        ligado={valor.responderCitando}
        rotulo={T.citando}
      />
    </>
  );
}

function ChaveDoProximoPasso({ politicas, id, onAviso }) {
  const gravar = useSalvarPoliticas();

  return (
    <ChaveComAjuda
      ajuda={TEXTOS_POLITICAS.fechamentoAjuda}
      aoMudar={(ligado) =>
        gravar.mutate(
          corpoDasPoliticas({ ...politicas, fechamento: { conduzirProximoPasso: ligado } }),
          {
            onSuccess: () => onAviso(T.salvo),
            onError: (erro) => onAviso(avisoDoErro(erro)),
          },
        )
      }
      desabilitado={gravar.isPending}
      id={`${id}-proximo-passo`}
      ligado={politicas.fechamento.conduzirProximoPasso}
      rotulo={TEXTOS_POLITICAS.fechamentoRotulo}
    />
  );
}

/** Lê as chaves do tenant (só DONO). Back sem uma delas: a chave some, sem quebrar a tela. */
export function ComportamentoDoBot() {
  const id = useId();
  const [aviso, setAviso] = useState('');
  const comportamento = useComportamentoDoBot();
  const politicas = usePoliticas();
  const erro = comportamento.error ?? politicas.error;
  const temComportamento = Boolean(comportamento.data?.valor);
  const temPoliticas = Boolean(politicas.data?.politicas);
  const carregando =
    (comportamento.isPending && !comportamento.error) || (politicas.isPending && !politicas.error);

  if (!carregando && !erro && !temComportamento && !temPoliticas) {
    return null;
  }

  return (
    <section aria-labelledby={`${id}-titulo`} className="grid gap-3" data-comportamento-do-bot="">
      <h3 className="text-sm font-semibold tracking-tight" id={`${id}-titulo`}>
        {T.titulo}
      </h3>
      {erro && <ApiErrorAlert error={erro} />}
      {carregando ? (
        <div aria-busy="true" role="status">
          <span className="sr-only">{T.carregando}</span>
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      ) : (
        (temComportamento || temPoliticas) && (
          <Card className="grid gap-5 p-5" layout="plain">
            {temPoliticas && (
              <ChaveDoProximoPasso
                id={id}
                onAviso={setAviso}
                politicas={politicas.data.politicas}
              />
            )}
            {temComportamento && (
              <ChavesDoComportamento config={comportamento.data} id={id} onAviso={setAviso} />
            )}
          </Card>
        )
      )}
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </section>
  );
}
