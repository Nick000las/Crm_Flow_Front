/**
 * @file Organiza a tela de configuracoes page, na área de configurações, e coordena navegação,
 * consultas e ações do usuário.
 */
import { ApiErrorAlert } from '@/components/api-error-alert';
import { AsyncContent } from '@/components/loading-skeletons';
import { ContaSkeleton } from '@/components/loading-skeletons-telas';
import { PageHeader } from '@/components/page-header';
import { useAuth } from '@/hooks/useAuth';
import { InstallAppSection } from '@/pwa/install-app-section';

import { AccountSection } from '../components/account-section';
import { AppearanceSection } from '../components/appearance-section';
import { GoogleCalendarSection } from '../components/google-calendar-section';
import { MfaSection } from '../components/mfa-section';
import { useAuthSettings } from '../hooks/use-auth-settings';

const SETTINGS_ERROR_ID = 'configuracoes-settings-error';

export default function ConfiguracoesPage() {
  const { syncMfaEnabled, authApi } = useAuth();
  const { settings, carregando, erro } = useAuthSettings(authApi);

  return (
    <div className="mx-auto w-full max-w-formulario space-y-6">
      <PageHeader title="Minha conta" />

      <AsyncContent loading={carregando} skeleton={<ContaSkeleton />}>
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

      <AppearanceSection />
      <InstallAppSection />
      {/* Por último: só aparece depois de consultar a integração, e não pode empurrar o resto. */}
      <GoogleCalendarSection />
    </div>
  );
}
