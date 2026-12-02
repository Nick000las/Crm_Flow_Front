/**
 * @file Organiza a apresentação e os formulários de autenticação com painel institucional
 * sempre escuro, composição editorial e arte geométrica abstrata da marca Matiz.
 */
import { ArrowLeft } from 'lucide-react';

import { MatizLogo } from '@/components/matiz-brand';
import { ContentTransition } from '@/components/motion/content-transition';
import { ThemeToggle } from '@/components/theme-toggle';
import { Badge } from '@/components/ui/badge';
import { PwaStatus } from '@/pwa/pwa-status';

import { AuthShowcaseArt } from './auth-showcase-art';

const TENANT_PILLARS = [
  {
    accent: 'bg-[#2058f8]',
    title: 'CRM & Leads',
    description: 'Funil, histórico e forecast.',
  },
  {
    accent: 'bg-[#f1f5fb]',
    title: 'Kanban ao vivo',
    description: 'Quadros e fluxos em tempo real.',
  },
  {
    accent: 'bg-[#0fb8a5]',
    title: 'Atendimento',
    description: 'Pós-venda e alertas automáticos.',
  },
];

const ADMIN_PILLARS = [
  {
    accent: 'bg-[#2058f8]',
    title: 'Tenants',
    description: 'Empresas e status isolados.',
  },
  {
    accent: 'bg-[#f1f5fb]',
    title: 'Módulos',
    description: 'Flags liberadas por conta.',
  },
  {
    accent: 'bg-[#0fb8a5]',
    title: 'Sessão master',
    description: 'Acesso administrativo dedicado.',
  },
];

function BrandLockup({ isAdmin, theme = 'auto' }) {
  return (
    <div className="flex items-center gap-2.5">
      <MatizLogo layout="horizontal" theme={theme} className="h-8" alt="Matiz" />
      {isAdmin && (
        <Badge variant="outline" className="bg-card text-[10px] tracking-[0.14em] uppercase">
          master
        </Badge>
      )}
    </div>
  );
}

/**
 * Layout de autenticação alinhado ao tema interno do Matiz:
 * painel institucional azul-marinho com arte geométrica plana à esquerda e
 * card limpo de login à direita.
 */
export function AuthShell({
  variant = 'tenant',
  stepKey,
  title,
  description,
  email,
  showEmailContext = false,
  onChangeEmail,
  children,
  footer,
}) {
  const isAdmin = variant === 'admin';
  const items = isAdmin ? ADMIN_PILLARS : TENANT_PILLARS;

  return (
    <>
      <PwaStatus />
      <div className="grid min-h-dvh bg-background text-foreground lg:grid-cols-[1fr_1fr]">
        {/* Painel institucional sempre escuro (#101c31), sem degradês nem sombras pesadas */}
        <aside
          aria-label={isAdmin ? 'Apresentação administrativa Matiz' : 'Apresentação Matiz'}
          className="dark hidden flex-col justify-between border-r border-border bg-surface px-10 py-9 text-foreground lg:flex xl:px-14 xl:py-11"
        >
          <BrandLockup isAdmin={isAdmin} theme="dark" />

          <div className="mx-auto my-auto flex w-full max-w-[36rem] flex-col gap-9 py-6">
            <div className="w-full overflow-hidden">
              <AuthShowcaseArt />
            </div>

            <div className="space-y-6">
              <div className="space-y-2">
                <h2 className="text-2xl leading-[1.15] font-semibold tracking-tight text-foreground xl:text-[2rem]">
                  {isAdmin
                    ? 'Controle centralizado da plataforma.'
                    : 'Do primeiro contato ao pós-venda.'}
                </h2>
                <p className="max-w-lg text-sm leading-relaxed text-muted-foreground">
                  {isAdmin
                    ? 'Empresas, módulos e recursos isolados com rastreabilidade.'
                    : 'CRM, Kanban e atendimento conectados no mesmo ritmo.'}
                </p>
              </div>

              <ul className="grid grid-cols-3 gap-3">
                {items.map(({ accent, title: itemTitle, description: itemDescription }) => (
                  <li
                    key={itemTitle}
                    className="flex flex-col gap-2 rounded-lg border border-border bg-card/70 px-3.5 py-3"
                  >
                    <span className={`h-0.5 w-6 rounded-full ${accent}`} aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground">{itemTitle}</p>
                      <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                        {itemDescription}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
            <span>Sessões isoladas por empresa</span>
          </div>
        </aside>

        {/* Palco de autenticação com card limpo idêntico aos cards internos */}
        <main className="relative flex min-h-svh flex-col items-center justify-center bg-background px-5 py-16 sm:px-10">
          <div className="absolute inset-x-5 top-6 flex items-center justify-between sm:inset-x-10">
            <div className="lg:invisible">
              <BrandLockup isAdmin={isAdmin} />
            </div>

            <ThemeToggle side="bottom" align="end" />
          </div>

          <div className="w-full max-w-[24rem]">
            <div>
              <ContentTransition transitionKey={stepKey}>
                <header className="mb-8">
                  <h1
                    id="login-title"
                    className="text-2xl font-semibold tracking-tight text-foreground sm:text-[1.75rem]"
                  >
                    {title}
                  </h1>
                  {description && (
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {description}
                    </p>
                  )}

                  {showEmailContext && email && (
                    <div className="mt-4 flex items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs">
                      <span className="truncate font-medium text-foreground">{email}</span>
                      {onChangeEmail && (
                        <button
                          type="button"
                          onClick={onChangeEmail}
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1 font-medium text-primary transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-ring"
                        >
                          <ArrowLeft className="size-3" aria-hidden="true" />
                          Trocar
                        </button>
                      )}
                    </div>
                  )}
                </header>

                {children}

                {footer && <div className="mt-8 border-t border-border/70 pt-6">{footer}</div>}
              </ContentTransition>
            </div>
          </div>

          <p className="absolute inset-x-5 bottom-6 text-center text-xs text-muted-foreground">
            © Matiz
          </p>
        </main>
      </div>
    </>
  );
}
