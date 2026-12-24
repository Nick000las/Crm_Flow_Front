/**
 * @file Renderiza app shell, na área de navegação, expondo os estados e eventos necessários à
 * interface.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CircleHelp, Menu } from 'lucide-react';

import { ConteudoDaRota } from '@/components/conteudo-da-rota';
import { PageTransition } from '@/components/page-transition';
import { SkipLink } from '@/components/skip-link';
import { TextoCortado } from '@/components/texto-cortado';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useDestino } from '@/hooks/use-destino';
import { useGlobalShortcuts } from '@/hooks/use-global-shortcuts';
import { useAdiantarDados, useIntencaoDeAbrir, usePrecargaOciosa } from '@/hooks/use-precarga';
import { useTour } from '@/hooks/use-tour';
import { useAuth } from '@/hooks/useAuth';
import { buildNavigationCommands } from '@/lib/keyboard-shortcuts';
import { CONSULTA_MENU_FIXO } from '@/lib/menu-fixo';
import { findActiveModule, modulosVisiveis, UTILITY_ITEMS } from '@/lib/modules-registry';
import { SHELL_EVENT_OPEN_PALETTE, SHELL_EVENT_START_TOUR } from '@/lib/recent-destinations';
import { NotificadorDoInbox } from '@/modules/atendimento/inbox/components/notificador-do-inbox';
import { SinoNotificacoes } from '@/modules/notificacoes/components/sino-notificacoes';
import { PwaStatus } from '@/pwa/pwa-status';

import { usePreferenciasMenu } from '../hooks/use-preferencias-menu';
import { AppSidebar } from './app-sidebar';
import { CommandPalette, ShortcutsHelpDialog } from './command-palette';

export function AppShell({ children }) {
  // O destino, não a rota montada: menu e título respondem no clique.
  const { pathname } = useDestino();
  const { user } = useAuth();
  const { startTour, hasTour } = useTour();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const {
    recolhido: collapsed,
    alternarRecolhido: toggleCollapsed,
    gruposAbertos,
    definirGruposAbertos,
  } = usePreferenciasMenu();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const modules = useMemo(() => modulosVisiveis(user), [user]);

  const adiantarDados = useAdiantarDados(modules);

  useIntencaoDeAbrir(adiantarDados);
  usePrecargaOciosa(modules, adiantarDados);

  const activeModule = findActiveModule(pathname, modules);
  // Minha conta não é módulo, mas a barra do celular mostra o nome dela como nas outras telas.
  const tituloDaBarra =
    activeModule?.label ??
    UTILITY_ITEMS.find((item) => pathname.startsWith(item.path))?.label ??
    'Matiz';
  const commands = useMemo(() => buildNavigationCommands(modules, UTILITY_ITEMS), [modules]);
  const togglePalette = useCallback(() => {
    setHelpOpen(false);
    setPaletteOpen((current) => !current);
  }, []);
  const openHelp = useCallback(() => {
    setPaletteOpen(false);
    setHelpOpen(true);
  }, []);
  const startTourAfterOverlay = useCallback(() => {
    setPaletteOpen(false);
    setHelpOpen(false);
    setMobileNavOpen(false);

    window.setTimeout(() => {
      startTour();
    }, 150);
  }, [startTour]);

  useEffect(() => {
    const onOpenPalette = () => {
      setHelpOpen(false);
      setPaletteOpen(true);
    };
    const onStartTourEvent = () => {
      if (hasTour) {
        startTour();
      }
    };

    window.addEventListener(SHELL_EVENT_OPEN_PALETTE, onOpenPalette);
    window.addEventListener(SHELL_EVENT_START_TOUR, onStartTourEvent);

    return () => {
      window.removeEventListener(SHELL_EVENT_OPEN_PALETTE, onOpenPalette);
      window.removeEventListener(SHELL_EVENT_START_TOUR, onStartTourEvent);
    };
  }, [hasTour, startTour]);

  // Girar o tablet com a gaveta aberta não pode deixá-la sobre o menu fixo.
  useEffect(() => {
    const media = window.matchMedia?.(CONSULTA_MENU_FIXO);
    const aoMudar = () => setMobileNavOpen(false);

    media?.addEventListener('change', aoMudar);

    return () => media?.removeEventListener('change', aoMudar);
  }, []);

  useGlobalShortcuts({
    commands,
    activeModule,
    onTogglePalette: togglePalette,
    onOpenHelp: openHelp,
    onToggleMenu: toggleCollapsed,
  });

  return (
    <TooltipProvider>
      {/* `relative`: textos `sr-only` (absolute) sem ancestral posicionado escapariam do
          overflow-hidden e alargariam a página, como nas colunas fora da tela dos quadros. */}
      <div className="app-safe-area relative flex h-dvh min-h-0 w-full flex-col overflow-hidden bg-background text-foreground">
        <SkipLink />
        <PwaStatus />
        <NotificadorDoInbox />
        <div className="flex min-h-0 min-w-0 flex-1">
          <AppSidebar
            modules={modules}
            collapsed={collapsed}
            gruposAbertos={gruposAbertos}
            onChangeGruposAbertos={definirGruposAbertos}
            onToggleCollapsed={toggleCollapsed}
            onOpenPalette={() => setPaletteOpen(true)}
            onOpenShortcuts={openHelp}
            onStartTour={hasTour ? startTourAfterOverlay : undefined}
            className="flow-aparece hidden menu-fixo:flex"
          />
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
            <header className="flex min-h-14 shrink-0 items-center justify-between gap-2 border-b border-border bg-surface px-3 menu-fixo:hidden [@media(max-height:500px)]:min-h-11">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setMobileNavOpen(true)}
                aria-label={`${tituloDaBarra}, abrir menu de navegação`}
                className="min-w-0 gap-2 text-foreground"
              >
                <Menu className="size-5 shrink-0" aria-hidden="true" />
                <TextoCortado
                  quebrarNoToque={false}
                  className="flow-aparece truncate font-medium"
                  key={tituloDaBarra}
                >
                  {tituloDaBarra}
                </TextoCortado>
              </Button>
              <div className="flex items-center gap-1">
                {hasTour && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={startTour}
                    aria-label="Iniciar tutorial desta tela"
                    title="Tutorial desta tela"
                    className="flow-aparece text-muted-foreground hover:text-foreground"
                  >
                    <CircleHelp className="size-5" aria-hidden="true" />
                  </Button>
                )}
                <SinoNotificacoes side="bottom" />
              </div>
            </header>
            <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
              <SheetContent
                side="left"
                showCloseButton={false}
                className="app-safe-area w-[min(18rem,calc(100vw-2.5rem))] max-w-none gap-0 overflow-hidden border-r-0 p-0"
              >
                <SheetTitle className="sr-only">Menu do Matiz</SheetTitle>
                <AppSidebar
                  modules={modules}
                  layoutScope="mobile"
                  gruposAbertos={gruposAbertos}
                  onChangeGruposAbertos={definirGruposAbertos}
                  className="h-full w-full"
                  onNavigate={() => setMobileNavOpen(false)}
                  onClose={() => setMobileNavOpen(false)}
                  onStartTour={hasTour ? startTourAfterOverlay : undefined}
                  onOpenPalette={() => {
                    setMobileNavOpen(false);
                    setPaletteOpen(true);
                  }}
                  onOpenShortcuts={() => {
                    setMobileNavOpen(false);
                    openHelp();
                  }}
                />
              </SheetContent>
            </Sheet>
            {/* `relative`: texto só para leitor de tela rola com a página em vez de esticar o shell. */}
            <main
              id="conteudo-principal"
              tabIndex={-1}
              className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overscroll-contain [scrollbar-gutter:stable] scroll-pb-16 [@media(max-height:500px)]:scroll-pb-0"
            >
              <PageTransition className="flex min-w-0 flex-1 flex-col px-3 py-4 sm:px-6 sm:py-5">
                <ConteudoDaRota>{children}</ConteudoDaRota>
              </PageTransition>
            </main>
          </div>
        </div>
      </div>
      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        commands={commands}
        modules={modules}
        onOpenHelp={openHelp}
        onStartTour={hasTour ? startTourAfterOverlay : undefined}
      />
      <ShortcutsHelpDialog
        open={helpOpen}
        onOpenChange={setHelpOpen}
        commands={commands}
        onStartTour={hasTour ? startTourAfterOverlay : undefined}
      />
    </TooltipProvider>
  );
}
