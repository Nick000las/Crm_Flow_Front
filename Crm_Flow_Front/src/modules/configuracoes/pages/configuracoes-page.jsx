/**
 * @file Organiza a tela de configuracoes page, na área de configurações, e coordena navegação,
 * consultas e ações do usuário.
 */
import { ApiErrorAlert } from '@/components/api-error-alert';
import { AsyncContent, FormSkeleton } from '@/components/loading-skeletons';
import { PageHeader } from '@/components/page-header';
import { useAuth } from '@/hooks/useAuth';
import { podeVerAcessosDoSuporte } from '@/lib/impersonacao';
import { ResumoDiarioSection } from '@/modules/alertas/components/resumo-diario-section';
import { temPreferenciaDeResumo } from '@/modules/alertas/lib/alertas';
import { EquipeSection } from '@/modules/equipe/components/equipe-section';
import { podeVerEquipe } from '@/modules/equipe/lib/equipe';
import { InstallAppSection } from '@/pwa/install-app-section';

import { AccountSection } from '../components/account-section';
import { AcessosDoSuporteSection } from '../components/acessos-do-suporte-section';
import { AppearanceSection } from '../components/appearance-section';
import { FaturasDaContaSection } from '../components/faturas-da-conta-section';
import { MfaSection } from '../components/mfa-section';
import { PagamentosDaContaSection } from '../components/pagamentos-da-conta-section';
import { PixAutomaticoSection } from '../components/pix-automatico-section';
import { useAuthSettings } from '../hooks/use-auth-settings';
import { podeVerPagamentosDaConta } from '../lib/pagamentos-da-conta';
import { podeVerPixAutomatico } from '../lib/pix-automatico';

const SETTINGS_ERROR_ID = 'configuracoes-settings-error';

export default function ConfiguracoesPage() {
  const { user, syncMfaEnabled, authApi } = useAuth();
  const { settings, carregando, erro } = useAuthSettings(authApi);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Preferências" title="Minha conta" />

      <AsyncContent
        loading={carregando}
        skeleton={
          <div className="grid gap-6">
            <FormSkeleton fields={3} label="Carregando dados da conta…" />
            <FormSkeleton fields={2} label="Carregando configurações de segurança…" />
          </div>
        }
      >
        {erro ? (
          <ApiErrorAlert error={erro} id={SETTINGS_ERROR_ID} />
        ) : settings ? (
          <div className="grid gap-6">
            <AccountSection nome={settings.nome} email={settings.email} role={settings.role} />
            <MfaSection
              initialEnabled={settings.mfaAtivo}
              syncMfaEnabled={syncMfaEnabled}
              authApi={authApi}
            />
          </div>
        ) : null}
      </AsyncContent>

      {podeVerEquipe(user) && <EquipeSection />}
      {temPreferenciaDeResumo(user) && <ResumoDiarioSection />}
      {podeVerPixAutomatico(user) && <PixAutomaticoSection />}
      {podeVerPagamentosDaConta(user) && <FaturasDaContaSection />}
      {podeVerPagamentosDaConta(user) && <PagamentosDaContaSection />}
      {podeVerAcessosDoSuporte(user) && <AcessosDoSuporteSection />}
      <AppearanceSection />
      <InstallAppSection />
    </div>
  );
}
