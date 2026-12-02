/**
 * @file Visão inicial limpa do Flow CRM com acesso à busca rápida, tour sob demanda, últimos
 * quadros/funis visitados e cartões de módulos ativos.
 */
import { useMemo } from 'react';
import { ArrowRight, CircleHelp, Clock, Keyboard, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

import { EmptyState } from '@/components/empty-state';
import { InteractiveCard } from '@/components/motion/interactive-card';
import { StaggerItem, StaggerList } from '@/components/motion/stagger-list';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { isMacPlatform } from '@/lib/keyboard-shortcuts';
import { modulosVisiveis } from '@/lib/modules-registry';
import {
  readRecentDestinations,
  requestOpenCommandPalette,
  requestStartTour,
} from '@/lib/recent-destinations';

export default function DashboardPage() {
  const { user } = useAuth();
  const modules = useMemo(
    () => modulosVisiveis(user).filter((entry) => entry.key !== 'dashboard'),
    [user],
  );
  const scopeKey = user ? `${user.tenantId ?? 'global'}:${user.id ?? user.email ?? ''}` : '';
  const recentItems = useMemo(() => readRecentDestinations(scopeKey).slice(0, 4), [scopeKey]);

  const firstName = user?.nome ? String(user.nome).trim().split(/\s+/)[0] : null;
  const greeting = firstName ? `Olá, ${firstName}` : 'Dashboard';
  const shortcutLabel = isMacPlatform() ? '⌘K' : 'Ctrl+K';

  return (
    <div className="space-y-8">
      <PageHeader
        className="theme-dashboard-welcome"
        eyebrow="Visão geral"
        title={greeting}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={requestStartTour}
              className="gap-1.5 text-muted-foreground hover:text-foreground"
            >
              <CircleHelp className="size-3.5" aria-hidden="true" />
              <span>Tour guiado</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={requestOpenCommandPalette}
              className="gap-2 text-muted-foreground hover:text-foreground"
            >
              <Keyboard className="size-3.5" aria-hidden="true" />
              <span>Busca rápida</span>
              <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 text-[10px] font-medium text-foreground">
                {shortcutLabel}
              </kbd>
            </Button>
          </div>
        }
      />

      {recentItems.length > 0 && (
        <section aria-labelledby="dashboard-recent-heading" className="space-y-3">
          <h2
            id="dashboard-recent-heading"
            className="text-xs font-semibold tracking-wide text-muted-foreground uppercase"
          >
            Continue de onde parou
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {recentItems.map((item) => (
              <Link
                key={item.id}
                to={item.path}
                className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left shadow-2xs outline-none transition-colors hover:border-primary/40 hover:bg-accent/40 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Clock
                    className="size-4 shrink-0 text-muted-foreground group-hover:text-primary"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{item.label}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {item.kind === 'pipeline' ? 'Funil comercial' : 'Quadro Kanban'}
                    </p>
                  </div>
                </div>
                <ArrowRight
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </section>
      )}

      {modules.length > 0 ? (
        <section
          aria-labelledby="dashboard-modules-heading"
          data-tour="dashboard-modules"
          className="space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2
              id="dashboard-modules-heading"
              className="text-xs font-semibold tracking-wide text-muted-foreground uppercase"
            >
              Módulos e atalhos
            </h2>
          </div>

          <StaggerList className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {modules.map((entry) => {
              const Icon = entry.icon;
              const pages = entry.pages ?? [];

              return (
                <StaggerItem key={entry.key}>
                  <InteractiveCard
                    data-module={entry.key}
                    className="theme-module-card flex h-full flex-col justify-between gap-4 p-5"
                  >
                    <Link
                      to={entry.path}
                      className="group flex items-start justify-between gap-3 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      <div className="flex items-start gap-3">
                        <div className="theme-module-icon flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-foreground transition-colors group-hover:border-primary/40 group-hover:bg-primary/10 group-hover:text-primary">
                          <Icon className="size-4.5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold tracking-tight text-foreground group-hover:text-primary">
                            {entry.label}
                          </h3>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {entry.subtitle ||
                              `${pages.length} ${pages.length === 1 ? 'área disponível' : 'áreas disponíveis'}`}
                          </p>
                        </div>
                      </div>
                      <ArrowRight
                        className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground"
                        aria-hidden="true"
                      />
                    </Link>

                    {pages.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 border-t border-border/60 pt-3">
                        {pages.map((page) => {
                          const PageIcon = page.icon;

                          return (
                            <Link
                              key={page.key}
                              to={page.path}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-border/80 bg-surface/80 px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-border-strong hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                            >
                              {PageIcon && <PageIcon className="size-3.5" aria-hidden="true" />}
                              <span>{page.label}</span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </InteractiveCard>
                </StaggerItem>
              );
            })}
          </StaggerList>
        </section>
      ) : (
        <EmptyState
          icon={Sparkles}
          title="Nenhum módulo operacional ativo"
          description="Seus módulos aparecerão aqui quando forem ativados."
        />
      )}
    </div>
  );
}
