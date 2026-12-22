/**
 * @file Seção Bot das Configurações do Atendimento: chave geral e uma chave por canal (só DONO,
 * flag `atendimento.ia`). Atualização otimista, com volta se o back recusar. Ligar com bloqueio na
 * conferência ou caso de ouro reprovado é recusado pelo back (409 `BOT_NAO_PODE_LIGAR`), com aviso
 * próprio; desligar sempre passa.
 */
import { useEffect, useId, useState } from 'react';
import { MessageCircle } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent } from '@/components/loading-skeletons';
import { StatusToast } from '@/components/status-toast';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/hooks/useAuth';
import { isAccessError } from '@/services/api-error';

import { PAPEIS_GESTAO_BOT } from '../../constants';
import { useConfiguracaoBot, useDefinirBotDoCanal, useDefinirBotGeral } from '../../hooks/use-bot';
import { canalResponde } from '../../lib/bot';
import { recusaDeLigar } from '../../lib/configuracao-guiada';
import { ComportamentoDoBot } from './comportamento-do-bot';
import { EntenderDocumentos } from './entender-documentos';
import { EntenderImagens } from './entender-imagens';
import { EsperaParaAgrupar } from './espera-para-agrupar';
import { MensagensAutomaticas } from './mensagens-automaticas';
import { PrazoDeAprovacao } from './prazo-de-aprovacao';

const T = Object.freeze({
  carregando: 'Carregando configuração do bot…',
  geral: 'Bot geral',
  geralAjuda: 'Liga ou desliga o bot em todo o atendimento.',
  titulosCanais: 'Canais',
  regra: 'Cada canal só responde se o bot geral estiver ligado.',
  ligadoParado: 'Ligado, mas não responde enquanto o bot geral estiver desligado.',
  respondendo: 'Respondendo agora.',
  vazioTitulo: 'Nenhum canal cadastrado',
  vazioDescricao: 'Cadastre um canal do WhatsApp para ligar o bot nele.',
  soDono: 'Só o proprietário da conta altera a chave do bot.',
  erroSalvar: 'Não foi possível salvar. A chave voltou ao estado anterior.',
  recusadoLigar:
    'O bot não foi ligado: a conferência da configuração tem problema que bloqueia ou há caso de ouro reprovado. Veja em Testes do bot.',
});

/** O aviso do erro ao mudar a chave: a recusa de ligar tem texto próprio. */
const avisoDoErro = (erro) => (recusaDeLigar(erro) ? T.recusadoLigar : T.erroSalvar);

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

export function SecaoBot({ onSujoChange }) {
  const { user } = useAuth();
  const { data, isPending, error } = useConfiguracaoBot();
  const geral = useDefinirBotGeral();
  const canal = useDefinirBotDoCanal();
  const [aviso, setAviso] = useState('');
  const idGeral = useId();
  const idTitulo = useId();
  // Espera, prazo, mensagens e comportamento têm formulários próprios: a página só precisa
  // saber se algum mudou.
  const [prazoSujo, setPrazoSujo] = useState(false);
  const [mensagensSujas, setMensagensSujas] = useState(false);
  const [esperaSuja, setEsperaSuja] = useState(false);
  const [comportamentoSujo, setComportamentoSujo] = useState(false);
  const sujo = esperaSuja || prazoSujo || mensagensSujas || comportamentoSujo;

  useEffect(() => {
    onSujoChange?.(sujo);
  }, [sujo, onSujoChange]);

  useEffect(() => () => onSujoChange?.(false), [onSujoChange]);

  if (!PAPEIS_GESTAO_BOT.includes(user?.role)) {
    return (
      <p className="text-sm text-muted-foreground" role="note">
        {T.soDono}
      </p>
    );
  }

  function alterarGeral(ligado) {
    geral.mutate({ ligado }, { onError: (erro) => setAviso(avisoDoErro(erro)) });
  }

  function alterarCanal(canalId, ligado) {
    canal.mutate({ canalId, ligado }, { onError: (erro) => setAviso(avisoDoErro(erro)) });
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
      <div className="grid gap-6">
        <Card className="flex items-center justify-between gap-4 p-5" layout="plain">
          <div className="grid gap-1">
            <Label htmlFor={idGeral}>{T.geral}</Label>
            <p className="text-sm text-muted-foreground">{T.geralAjuda}</p>
          </div>
          <Switch id={idGeral} checked={data.ligado} onCheckedChange={alterarGeral} />
        </Card>

        <section aria-labelledby={idTitulo} className="grid gap-3">
          <div className="grid gap-1">
            <h3 className="text-sm font-semibold tracking-tight" id={idTitulo}>
              {T.titulosCanais}
            </h3>
            <p className="text-sm text-muted-foreground">{T.regra}</p>
          </div>

          {data.canais.length === 0 ? (
            <EmptyState description={T.vazioDescricao} icon={MessageCircle} title={T.vazioTitulo} />
          ) : (
            <Card as="ul" className="divide-y divide-border p-0" layout="plain">
              {data.canais.map((item) => {
                const idCanal = `${idGeral}-canal-${item.id}`;
                const parado = item.ligado && !data.ligado;

                return (
                  <li className="flex items-center justify-between gap-4 px-5 py-4" key={item.id}>
                    <div className="grid gap-0.5">
                      <Label htmlFor={idCanal}>{item.nome}</Label>
                      {parado && <p className="text-xs text-muted-foreground">{T.ligadoParado}</p>}
                      {canalResponde(data, item) && (
                        <p className="text-xs text-muted-foreground">{T.respondendo}</p>
                      )}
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

        <EsperaParaAgrupar onSujoChange={setEsperaSuja} />

        <PrazoDeAprovacao onSujoChange={setPrazoSujo} />

        <EntenderImagens />

        <EntenderDocumentos />

        <ComportamentoDoBot onSujoChange={setComportamentoSujo} />
      </div>
    );
  }

  return (
    <>
      <AsyncContent loading={isPending && !error} skeleton={<BotSkeleton />}>
        {conteudo}
      </AsyncContent>
      <MensagensAutomaticas onSujoChange={setMensagensSujas} />
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </>
  );
}
