/**
 * @file Roteiro do assistente (`/roteiro`, Negócio M8.4), só DONO: os passos que o back monta, um por
 * vez, as pendências do checklist e o que o assistente configura hoje. Abre sozinho uma vez; depois,
 * pelo menu. Na sessão de suporte, só leitura.
 */
import { useState } from 'react';
import { PartyPopper, Sparkles } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { FormSkeleton } from '@/components/loading-skeletons';
import { PageHeader } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { PainelDoAssistente } from '@/modules/crm/components/config-lembretes/painel-do-assistente';
import { ALVO_COMISSAO } from '@/modules/crm/lib/assistente-configuracao';
import { ExemploDaComissao } from '@/modules/financeiro/components/comissao/previa-da-comissao';
import { TIPO_COMISSAO } from '@/modules/financeiro/lib/comissao';
import { PreviaDialog } from '@/modules/regras/components/previa-dialog';

import { ListaDePassos } from '../components/lista-de-passos';
import { PassoDoRoteiro } from '../components/passo-do-roteiro';
import { PendenciasDoRoteiro } from '../components/pendencias-do-roteiro';
import { useRegistrarOferta, useRoteiro } from '../hooks/use-roteiro';
import { passoAberto, proximoPendente, resumoDosPassos } from '../lib/roteiro';

const renderExemplo = (exemplo) => <ExemploDaComissao exemplo={exemplo} />;

/** Montado com o roteiro lido: o passo aberto não muda sozinho quando ele é relido. */
function ConteudoDoRoteiro({ roteiro, desatualizado, podeEscrever, onReler }) {
  const { passos, pendencias, assistente } = roteiro;
  const [escolhido, setEscolhido] = useState(() => passoAberto(roteiro, null)?.alvo ?? null);
  const [aviso, setAviso] = useState(null);
  // Regra de comissão salva como rascunho, à espera da confirmação da prévia (M7.4).
  const [rascunho, setRascunho] = useState(null);
  const aberto = passoAberto(roteiro, escolhido);
  const proximo = proximoPendente(passos, aberto?.alvo);

  function aoSalvar(alvo, item) {
    if (alvo === ALVO_COMISSAO) {
      setRascunho(item);

      return;
    }

    setAviso('Configuração salva.');
  }

  return (
    <div className="grid gap-5">
      {passos.length === 0 ? (
        <EmptyState
          description="Os passos aparecem aqui conforme os módulos da sua conta."
          icon={Sparkles}
          title="Nada para configurar com o assistente"
        />
      ) : (
        <>
          <p className="text-sm text-muted-foreground">{resumoDosPassos(passos)}</p>
          <ListaDePassos aberto={aberto.alvo} onAbrir={setEscolhido} passos={passos} />
          {roteiro.proximo === null && (
            <Alert icon={PartyPopper} variant="success">
              <p className="text-sm">
                Você passou por todos os passos. Volte quando quiser: nada aqui impede o uso do
                sistema.
              </p>
            </Alert>
          )}
          {passos.map((passo) => (
            <PassoDoRoteiro
              aberto={passo.alvo === aberto.alvo}
              comIa={assistente.disponivel}
              desatualizado={desatualizado}
              key={passo.alvo}
              onAviso={setAviso}
              onProximo={() => setEscolhido(proximo)}
              onPulado={(alvo) => setEscolhido(proximoPendente(passos, alvo) ?? alvo)}
              onSalvo={aoSalvar}
              passo={passo}
              podeEscrever={podeEscrever}
              temProximo={proximo !== null}
            />
          ))}
        </>
      )}

      <PendenciasDoRoteiro pendencias={pendencias} />
      {assistente.disponivel && <PainelDoAssistente />}

      <PreviaDialog
        onAtivada={() => {
          setRascunho(null);
          setAviso('Regra ativada. Vale para os próximos pagamentos.');
          onReler();
        }}
        onClose={() => {
          setRascunho(null);
          setAviso('A regra ficou como rascunho, sem efeito. Ative-a na tela de Comissões.');
        }}
        regra={rascunho}
        renderExemplo={renderExemplo}
        tipo={TIPO_COMISSAO}
      />
      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />
    </div>
  );
}

export default function RoteiroPage() {
  const { user } = useAuth();
  const roteiro = useRoteiro();

  useRegistrarOferta();

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-2">
      <PageHeader
        description="Responda um passo por vez. Você pode pular, sair e voltar quando quiser."
        title="Configurar com o assistente"
      />
      {roteiro.error && (
        <div className="mb-4 grid justify-items-start gap-3">
          <ApiErrorAlert
            className="w-full"
            error={roteiro.error}
            id="roteiro-erro"
            title="Não foi possível carregar o roteiro"
          />
          <Button
            disabled={roteiro.isFetching}
            onClick={() => roteiro.refetch()}
            size="sm"
            type="button"
            variant="outline"
          >
            Tentar de novo
          </Button>
        </div>
      )}
      {roteiro.data ? (
        <ConteudoDoRoteiro
          desatualizado={roteiro.isFetching || roteiro.isError}
          onReler={() => roteiro.refetch()}
          podeEscrever={!user?.impersonacao}
          roteiro={roteiro.data}
        />
      ) : (
        !roteiro.error && <FormSkeleton fields={4} label="Carregando o roteiro…" />
      )}
    </div>
  );
}
