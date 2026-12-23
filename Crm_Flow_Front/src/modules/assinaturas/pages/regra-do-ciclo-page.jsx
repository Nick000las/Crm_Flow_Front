/**
 * @file Regra "Troca de plano e cancelamento" (`/assinaturas/regras`, M9.2, só DONO), com o ciclo das
 * regras: rascunho → prévia → confirmação → versões → arquivar. Só uma fica ativa; sem nenhuma, vale o
 * padrão. No suporte, só lê.
 */
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Navigate } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { TableSkeleton } from '@/components/loading-skeletons';
import { PageHeader } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { arquivarRegra } from '@/modules/regras/api/regras.api';
import { LinhaDaRegra } from '@/modules/regras/components/linha-da-regra';
import { PreviaDialog } from '@/modules/regras/components/previa-dialog';
import { VersoesDialog } from '@/modules/regras/components/versoes-dialog';
import { useMutacaoDeRegra, useRegras } from '@/modules/regras/hooks/use-regras';

import { ExemploDoCiclo } from '../components/exemplo-do-ciclo';
import { RegraDoCicloDialog } from '../components/regra-do-ciclo-dialog';
import { PORTAO_REGRA_DO_CICLO, ROTAS_ASSINATURAS } from '../lib/assinaturas';
import { descreverRegra, REGRA_PADRAO, TIPO_CICLO } from '../lib/regra-do-ciclo';

const renderExemplo = (exemplo) => <ExemploDoCiclo exemplo={exemplo} />;

function Conteudo({ somenteLeitura, onAviso }) {
  const consulta = useRegras(TIPO_CICLO.tipo);
  const [formulario, setFormulario] = useState(null);
  const [previa, setPrevia] = useState(null);
  const [versoes, setVersoes] = useState(null);
  const [arquivando, setArquivando] = useState(null);
  const arquivar = useMutacaoDeRegra((api, regraId) => arquivarRegra(api, regraId));

  if (consulta.isPending) {
    return <TableSkeleton columns={2} label="Carregando a regra…" rows={2} />;
  }

  if (!consulta.data) {
    return <ApiErrorAlert error={consulta.error} title="Não foi possível carregar a regra" />;
  }

  const regras = consulta.data;

  return (
    <div className="grid gap-4" data-tour="assinaturas-regras">
      {!regras.some(({ versaoAtiva }) => versaoAtiva) && (
        <section className="grid gap-1 rounded-xl border border-border bg-surface/60 p-4 text-sm">
          <h2 className="font-semibold">Valendo agora: o padrão</h2>
          <p className="text-muted-foreground">{descreverRegra(REGRA_PADRAO)}</p>
        </section>
      )}
      {regras.length > 0 ? (
        <ul className="grid gap-3">
          {regras.map((regra) => (
            <LinhaDaRegra
              descrever={descreverRegra}
              key={regra.id}
              onArquivar={() => setArquivando(regra)}
              onAtivar={() => setPrevia(regra)}
              onEditar={() => setFormulario({ regra })}
              onVersoes={() => setVersoes(regra)}
              regra={regra}
              somenteLeitura={somenteLeitura}
            />
          ))}
        </ul>
      ) : (
        !somenteLeitura && (
          <div>
            <Button onClick={() => setFormulario({})} type="button">
              <Plus aria-hidden="true" />
              Mudar o padrão
            </Button>
          </div>
        )
      )}

      <RegraDoCicloDialog
        aberto={formulario}
        onClose={() => setFormulario(null)}
        onSalva={(regra) => {
          setFormulario(null);
          setPrevia(regra);
        }}
      />
      <PreviaDialog
        onAtivada={() => {
          setPrevia(null);
          onAviso('Regra ativada. Vale para as próximas trocas e cancelamentos.');
        }}
        onClose={() => {
          setPrevia(null);
          onAviso('A regra ficou como rascunho, sem efeito até você ativar.');
        }}
        regra={previa}
        renderExemplo={renderExemplo}
        tipo={TIPO_CICLO}
      />
      <VersoesDialog
        descrever={descreverRegra}
        onClose={() => setVersoes(null)}
        onRestaurada={(regra) => {
          setVersoes(null);
          setPrevia(regra);
        }}
        regra={versoes}
        somenteLeitura={somenteLeitura}
        tipo={TIPO_CICLO}
      />
      {arquivando && (
        <ConfirmationDialog
          confirmLabel="Arquivar"
          description="Volta a valer o padrão nas próximas trocas e cancelamentos. O que já foi feito não muda."
          onClose={() => setArquivando(null)}
          onConfirm={async () => {
            await arquivar.mutateAsync(arquivando.id);
            onAviso('Regra arquivada. Vale o padrão.');
          }}
          pendingLabel="Arquivando…"
          title={`Arquivar “${arquivando.nome}”?`}
        />
      )}
    </div>
  );
}

export default function RegraDoCicloPage() {
  const { user } = useAuth();
  const [aviso, setAviso] = useState(null);

  if (!podeVer(PORTAO_REGRA_DO_CICLO, user)) {
    return <Navigate replace to={ROTAS_ASSINATURAS.ASSINATURAS} />;
  }

  return (
    <>
      <PageHeader
        description="Quando valem a troca de plano e o cancelamento, e se a diferença é acertada."
        eyebrow="Assinaturas"
        title="Regras"
      />
      <Conteudo onAviso={setAviso} somenteLeitura={Boolean(user?.impersonacao)} />
      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />
    </>
  );
}
