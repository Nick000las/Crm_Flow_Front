/**
 * @file Status da plataforma no painel (`/admin/status`, M4): incidentes e manutenções dos últimos
 * 90 dias, com abertura, atualização da linha do tempo e link para a página pública.
 */
import { useState } from 'react';
import { Activity, ExternalLink, Plus } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { FormSkeleton } from '@/components/loading-skeletons';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import {
  COMPONENTES,
  formatarMomento,
  IMPACTOS,
  incidenteEncerrado,
  rotuloDoEstadoDoIncidente,
  TIPOS_INCIDENTE,
} from '@/lib/status-plataforma';
import { cn } from '@/lib/utils';
import { LinhaDoTempo } from '@/modules/status/components/linha-do-tempo';

import { AtualizarIncidenteDialog } from '../components/atualizar-incidente-dialog';
import { NovoIncidenteDialog } from '../components/novo-incidente-dialog';
import { useAdminLista } from '../hooks/use-admin-lista';

export default function StatusAdminPage() {
  const { authApi } = useAdminAuth();
  const { itens, carregando, atualizando, erro, recarregar } = useAdminLista(
    authApi,
    '/admin/status/incidentes',
  );
  const [criando, setCriando] = useState(false);
  const [incidenteEmEdicao, setIncidenteEmEdicao] = useState(null);

  return (
    <>
      <PageHeader
        actions={
          <div className="flex flex-wrap gap-2">
            <a
              className={cn(buttonVariants({ variant: 'outline' }), 'gap-1.5')}
              href="/status"
              rel="noopener"
              target="_blank"
            >
              <ExternalLink aria-hidden="true" className="size-4" />
              Ver página pública
            </a>
            <Button onClick={() => setCriando(true)} type="button">
              <Plus aria-hidden="true" />
              Novo incidente ou manutenção
            </Button>
          </div>
        }
        description="Um incidente aberto aqui sobrepõe o estado automático dos componentes que ele lista."
        title="Status da plataforma"
      />

      {carregando ? (
        <FormSkeleton fields={4} label="Carregando incidentes…" />
      ) : erro && itens.length === 0 ? (
        <ApiErrorAlert error={erro} id="admin-status-erro" />
      ) : itens.length === 0 ? (
        <EmptyState
          description="Os componentes seguem o estado medido automaticamente a cada minuto."
          icon={Activity}
          title="Nenhum incidente nos últimos 90 dias"
        />
      ) : (
        <div aria-busy={atualizando} className="grid max-w-4xl gap-3">
          {itens.map((incidente) => {
            const encerrado = incidenteEncerrado(incidente);

            return (
              <article
                className="grid gap-3 rounded-xl border border-border bg-card p-4"
                key={incidente.id}
              >
                <header className="flex flex-wrap items-start justify-between gap-2">
                  <div className="grid gap-1">
                    <h2 className="text-sm font-semibold">{incidente.titulo}</h2>
                    <p className="text-xs text-muted-foreground">
                      {TIPOS_INCIDENTE[incidente.tipo] ?? incidente.tipo}
                      {' · '}impacto{' '}
                      {(IMPACTOS[incidente.impacto] ?? incidente.impacto).toLowerCase()}
                      {' · '}
                      {(incidente.componentes ?? [])
                        .map((chave) => COMPONENTES[chave] ?? chave)
                        .join(', ')}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Aberto em {formatarMomento(incidente.criadoEm)}
                      {incidente.tipo === 'manutencao' &&
                        ` · previsto de ${formatarMomento(incidente.inicioPrevisto)} a ${formatarMomento(incidente.fimPrevisto)}`}
                      {encerrado &&
                        incidente.resolvidoEm &&
                        ` · encerrado em ${formatarMomento(incidente.resolvidoEm)}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={encerrado ? 'outline' : 'warning'}>
                      {rotuloDoEstadoDoIncidente(incidente.estado)}
                    </Badge>
                    {!encerrado && (
                      <Button
                        onClick={() => setIncidenteEmEdicao(incidente)}
                        size="sm"
                        type="button"
                        variant="outline"
                      >
                        Atualizar
                      </Button>
                    )}
                  </div>
                </header>
                <LinhaDoTempo atualizacoes={incidente.atualizacoes} />
              </article>
            );
          })}
        </div>
      )}

      <NovoIncidenteDialog
        adminApi={authApi}
        onCriado={recarregar}
        onOpenChange={setCriando}
        open={criando}
      />
      <AtualizarIncidenteDialog
        adminApi={authApi}
        incidente={incidenteEmEdicao}
        onAtualizado={recarregar}
        onClose={() => setIncidenteEmEdicao(null)}
      />
    </>
  );
}
