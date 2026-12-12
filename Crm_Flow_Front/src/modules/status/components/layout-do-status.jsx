/**
 * @file Moldura da página pública de status: logo, título, conteúdo e rodapé com o feed Atom. Liga
 * o `<link rel="alternate">` do feed no `<head>` enquanto a página está aberta.
 */
import { useEffect } from 'react';
import { Rss } from 'lucide-react';
import { Link } from 'react-router-dom';

import { MatizLogo } from '@/components/matiz-brand';

import { URL_DO_FEED } from '../api/status.api';

export function LayoutDoStatus({ children }) {
  useEffect(() => {
    const anterior = document.title;
    const link = document.createElement('link');

    document.title = 'Status da plataforma · Matiz';
    link.rel = 'alternate';
    link.type = 'application/atom+xml';
    link.title = 'Status da plataforma Matiz';
    link.href = URL_DO_FEED;
    document.head.append(link);

    return () => {
      link.remove();
      document.title = anterior;
    };
  }, []);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-4">
          <Link
            className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            to="/status"
          >
            <MatizLogo className="h-7" layout="horizontal" />
          </Link>
          <span className="text-sm font-medium text-muted-foreground">Status da plataforma</span>
        </div>
      </header>
      <main className="mx-auto grid max-w-4xl gap-8 px-4 py-8" id="conteudo-principal">
        {children}
      </main>
      <footer className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-6 text-xs text-muted-foreground">
        <span>Horários no fuso de Brasília.</span>
        <a
          className="inline-flex items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline"
          href={URL_DO_FEED}
          rel="noopener"
          type="application/atom+xml"
        >
          <Rss aria-hidden="true" className="size-3.5" />
          Feed Atom
        </a>
      </footer>
    </div>
  );
}
