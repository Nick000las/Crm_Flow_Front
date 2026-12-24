/**
 * @file Aba "Início" das Configurações do Atendimento: convida para a configuração guiada enquanto nenhum
 * número responde, liga o bot, escolhe em quais números ele
 * responde e o que fazer com a resposta que ninguém aprovou (só DONO, flag `atendimento.ia`).
 * Atualização otimista, com volta se o back recusar. A recusa de ligar (409 `BOT_NAO_PODE_LIGAR`) leva
 * ao passo final da configuração guiada, que lista o que corrigir; desligar sempre passa.
 */
import { useId, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent } from '@/components/loading-skeletons';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Surge } from '@/components/motion/surge';
import { StatusToast } from '@/components/status-toast';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/hooks/useAuth';
import { isAccessError } from '@/services/api-error';

import { PAPEIS_GESTAO_BOT, ROTAS_ATENDIMENTO } from '../../constants';
import { useConfiguracaoBot, useDefinirBotDoCanal, useDefinirBotGeral } from '../../hooks/use-bot';
import { useCanais } from '../../hooks/use-canais';
import { canalResponde, problemaDoNumero } from '../../lib/bot';
import { botLigado, PASSOS, recusaDeLigar } from '../../lib/configuracao-guiada';
import { ConviteDaGuiada } from '../configuracao-guiada/cartao-de-entrada';
import { PrazoDeAprovacao } from './prazo-de-aprovacao';

const T = Object.freeze({
  carregando: 'Carregando configuração do bot…',
  geral: 'Bot ligado',
  geralLigado: 'Ligado: escreve respostas para a equipe aprovar.',
  geralDesligado: 'Desligado: só a equipe responde.',
  titulosCanais: 'Onde o bot responde',
  ligadoParado: 'Só responde depois que você ligar o bot acima.',
  respondendo: 'Escrevendo respostas para aprovação.',
  problema: Object.freeze({
    sem_token: 'Com erro: falta o token.',
    erro: 'Com erro: o WhatsApp não está respondendo.',
    inativo: 'Inativo: este número não recebe mensagens.',
  }),
  corrigir: 'Corrigir',
  vazioTitulo: 'Nenhum número conectado',
  vazioDescricao: 'Conecte um número de WhatsApp para ligar o bot nele.',
  conectar: 'Conectar número',
  soDono: 'Só o proprietário da conta liga e desliga o bot.',
  erroSalvar: 'Não foi possível salvar. A chave voltou ao estado anterior.',
});

function BotSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-4" role="status">
      <span className="sr-only">{T.carregando}</span>
      <Skeleton className="h-20 w-full rounded-xl" />
      <Skeleton className="h-16 w-full rounded-xl" />
      <Skeleton className="h-16 w-full rounded-xl" />
    </div>
  );
}

export function SecaoBot() {
  const { user } = useAuth();
  const { data, isPending, error } = useConfiguracaoBot();
  const geral = useDefinirBotGeral();
  const canal = useDefinirBotDoCanal();
  const { data: numeros } = useCanais();
  const [aviso, setAviso] = useState('');
  const idGeral = useId();
  const idTitulo = useId();
  const navigate = useNavigate();

  if (!PAPEIS_GESTAO_BOT.includes(user?.role)) {
    return (
      <p className="text-sm text-muted-foreground" role="note">
        {T.soDono}
      </p>
    );
  }

  /** Recusado: o passo final da guiada mostra a lista do que corrigir. */
  function aoFalhar(erro) {
    if (recusaDeLigar(erro)) {
      navigate(`${ROTAS_ATENDIMENTO.CONFIGURACAO_GUIADA}?passo=${PASSOS.LIGAR}`);
    } else {
      setAviso(T.erroSalvar);
    }
  }

  function alterarGeral(ligado) {
    geral.mutate({ ligado }, { onError: aoFalhar });
  }

  function alterarCanal(canalId, ligado) {
    canal.mutate({ canalId, ligado }, { onError: aoFalhar });
  }

  let conteudo = null;

  if (error) {
    conteudo = isAccessError(error) ? (
      <AcessoIndisponivel error={error} />
    ) : (
      <ApiErrorAlert error={error} />
    );
  } else if (data) {
    conteudo = (
      <div className="flex flex-col gap-5">
        {/* Primeiro no conteúdo: o espaço dele fecha junto quando o bot passa a responder. */}
        <Surge gap={5} primeiro visivel={botLigado(data) === false}>
          <ConviteDaGuiada />
        </Surge>

        <Card className="flex items-center justify-between gap-4 p-5" layout="plain">
          <div className="grid gap-1">
            <Label htmlFor={idGeral}>{T.geral}</Label>
            <p className="text-sm text-muted-foreground" id={`${idGeral}-ajuda`}>
              {data.ligado ? T.geralLigado : T.geralDesligado}
            </p>
          </div>
          <Switch
            aria-describedby={`${idGeral}-ajuda`}
            checked={data.ligado}
            id={idGeral}
            onCheckedChange={alterarGeral}
          />
        </Card>

        <section aria-labelledby={idTitulo} className="grid gap-3">
          <h3 className="text-sm font-semibold" id={idTitulo}>
            {T.titulosCanais}
          </h3>

          {data.canais.length === 0 ? (
            <EmptyState description={T.vazioDescricao} icon={MessageCircle} title={T.vazioTitulo}>
              <Link
                className={buttonVariants({ size: 'sm', variant: 'outline' })}
                to={ROTAS_ATENDIMENTO.CANAIS}
              >
                {T.conectar}
              </Link>
            </EmptyState>
          ) : (
            <Card as="ul" className="divide-y divide-border p-0" layout="plain">
              {data.canais.map((item) => {
                const idCanal = `${idGeral}-canal-${item.id}`;
                const problema = problemaDoNumero(
                  Array.isArray(numeros) ? numeros.find((numero) => numero.id === item.id) : null,
                );
                const parado = !problema && item.ligado && !data.ligado;

                return (
                  <li className="flex items-center justify-between gap-4 px-5 py-4" key={item.id}>
                    <div className="grid gap-0.5">
                      <Label htmlFor={idCanal}>{item.nome}</Label>
                      <Recolhivel aberto={Boolean(problema)}>
                        <p className="text-xs text-destructive">
                          {T.problema[problema]}{' '}
                          <Link
                            className="font-medium underline underline-offset-4"
                            to={ROTAS_ATENDIMENTO.CANAIS}
                          >
                            {T.corrigir}
                          </Link>
                        </p>
                      </Recolhivel>
                      <Recolhivel aberto={parado}>
                        <p className="text-xs text-muted-foreground">{T.ligadoParado}</p>
                      </Recolhivel>
                      <Recolhivel aberto={!problema && canalResponde(data, item)}>
                        <p className="text-xs text-muted-foreground">{T.respondendo}</p>
                      </Recolhivel>
                    </div>
                    <Switch
                      id={idCanal}
                      checked={item.ligado}
                      onCheckedChange={(ligado) => alterarCanal(item.id, ligado)}
                    />
                  </li>
                );
              })}
            </Card>
          )}
        </section>

        <PrazoDeAprovacao />
      </div>
    );
  }

  return (
    <>
      <AsyncContent loading={isPending && !error} skeleton={<BotSkeleton />}>
        {conteudo}
      </AsyncContent>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </>
  );
}
