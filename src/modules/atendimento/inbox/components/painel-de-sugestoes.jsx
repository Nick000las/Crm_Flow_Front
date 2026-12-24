/**
 * @file Sugestões de ação do bot na conversa (S2-A15, SOM-03), acima do campo de resposta: cada
 * ação que espera decisão com Aprovar e "Rejeitar" (que pede o motivo). Nada acontece sem aprovar.
 * Sem sugestão pendente, não ocupa espaço. Quem só lê (MASTER) vê a lista sem os botões.
 */
import { useRef, useState } from 'react';
import { Check, X } from 'lucide-react';

import { Presenca } from '@/components/motion/presenca';
import { ItemRecolhivel, ListaRecolhivel, Recolhivel } from '@/components/motion/recolhivel';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';

import { nomeDaSugestao, sugestoesPendentes } from '../../lib/aprovacoes';
import { TEXTOS_APROVACOES as T } from '../../lib/aprovacoes-textos';
import { PAPEIS_DO_ENVIO } from '../constants';
import { useAprovarSugestao, useRejeitarSugestao, useSugestoes } from '../hooks/use-sugestoes';
import { RejeitarComMotivo } from './rejeitar-com-motivo';

const JA_DECIDIDA = 409;

/** @param {unknown} erro */
const mensagemDoErro = (erro) =>
  erro?.status === JA_DECIDIDA ? T.jaDecidida : (erro?.message ?? T.erroDecidir);

/**
 * @param {{ conversaId: string, onAviso: (aviso: string) => void }} props
 */
export function PainelDeSugestoes({ conversaId, onAviso }) {
  const { user } = useAuth();
  const consulta = useSugestoes(conversaId);
  const aprovar = useAprovarSugestao(conversaId);
  const rejeitar = useRejeitarSugestao(conversaId);
  const ocupado = useRef(false);
  const [rejeitando, setRejeitando] = useState(null);
  const [erro, setErro] = useState('');
  const pendentes = sugestoesPendentes(consulta.data ?? []);
  const podeDecidir = PAPEIS_DO_ENVIO.includes(user?.role);

  function decidir(mutacao, variaveis, aoGravar) {
    if (ocupado.current) {
      return;
    }

    ocupado.current = true;
    setErro('');

    mutacao.mutate(variaveis, {
      onSuccess: (resposta) => {
        setRejeitando(null);
        onAviso(aoGravar(resposta));
      },
      onError: (falha) => setErro(mensagemDoErro(falha)),
      onSettled: () => {
        ocupado.current = false;
      },
    });
  }

  function aprovarSugestao(item) {
    decidir(aprovar, { chamadaId: item.id }, (resposta) =>
      ['recusada', 'falhou'].includes(resposta?.situacao)
        ? T.ficouSemEfeito(nomeDaSugestao(item))
        : T.aprovadaAviso(nomeDaSugestao(item)),
    );
  }

  function rejeitarSugestao(item, corpo) {
    decidir(rejeitar, { chamadaId: item.id, ...corpo }, () =>
      T.rejeitadaAviso(nomeDaSugestao(item)),
    );
  }

  return (
    <Recolhivel aberto={pendentes.length > 0}>
      <section
        aria-label={
          pendentes.length === 1 ? T.painelTitulo : T.painelTituloVarias(pendentes.length)
        }
        className="grid min-w-0 gap-2 border-t border-border bg-surface/60 px-3 py-3 sm:px-4"
        data-sugestoes-do-bot
      >
        <div className="grid gap-0.5">
          <h3 className="text-sm font-semibold">
            {pendentes.length === 1 ? T.painelTitulo : T.painelTituloVarias(pendentes.length)}
          </h3>
          <p className="text-xs text-muted-foreground">
            {podeDecidir ? T.painelAjuda : T.somenteLeitura}
          </p>
        </div>

        {erro && (
          <Alert variant="destructive">
            <p className="text-sm" role="alert">
              {erro}
            </p>
          </Alert>
        )}

        <ul className="-mb-2 min-w-0">
          <ListaRecolhivel ids={pendentes.map((item) => item.id)}>
            {pendentes.map((item) => {
              const nome = nomeDaSugestao(item);
              const abrindo = rejeitando === item.id;

              return (
                <ItemRecolhivel
                  as="li"
                  className="min-w-0"
                  data-sugestao={item.ferramenta}
                  key={item.id}
                >
                  <div className="min-w-0 pb-2">
                    <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                      <p className="min-w-0 flex-1 text-sm font-medium wrap-anywhere">{nome}</p>
                      <Presenca visivel={podeDecidir && !abrindo} deslocar={false}>
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            aria-label={T.aprovarAcao(nome)}
                            disabled={aprovar.isPending || rejeitar.isPending}
                            loading={aprovar.isPending && aprovar.variables?.chamadaId === item.id}
                            loadingText={T.aprovando}
                            onClick={() => aprovarSugestao(item)}
                            size="sm"
                            type="button"
                          >
                            <Check aria-hidden="true" data-icon="inline-start" />
                            {T.aprovar}
                          </Button>
                          <Button
                            aria-label={T.rejeitarAcao(nome)}
                            disabled={aprovar.isPending || rejeitar.isPending}
                            onClick={() => {
                              setErro('');
                              setRejeitando(item.id);
                            }}
                            size="sm"
                            type="button"
                            variant="outline"
                          >
                            <X aria-hidden="true" data-icon="inline-start" />
                            {T.rejeitar}
                          </Button>
                        </div>
                      </Presenca>
                    </div>
                    <Recolhivel aberto={abrindo}>
                      <div className="pt-2">
                        <RejeitarComMotivo
                          enviando={rejeitar.isPending}
                          nome={nome}
                          onCancelar={() => setRejeitando(null)}
                          onConfirmar={(corpo) => rejeitarSugestao(item, corpo)}
                        />
                      </div>
                    </Recolhivel>
                  </div>
                </ItemRecolhivel>
              );
            })}
          </ListaRecolhivel>
        </ul>
      </section>
    </Recolhivel>
  );
}
