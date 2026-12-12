/**
 * @file Markdown renderizado sem HTML cru (`react-markdown` não interpreta HTML sem
 * `rehype-raw`), com GFM para tabelas e listas. Estilo pelos tokens do tema, sem plugin `prose`.
 */
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { cn } from '@/lib/utils';

const PLUGINS = [remarkGfm];

const COMPONENTES = {
  h1: (props) => (
    <h1 className="mt-6 mb-3 text-xl font-semibold tracking-tight first:mt-0" {...props} />
  ),
  h2: (props) => (
    <h2 className="mt-6 mb-2 text-lg font-semibold tracking-tight first:mt-0" {...props} />
  ),
  h3: (props) => <h3 className="mt-4 mb-2 text-base font-semibold first:mt-0" {...props} />,
  h4: (props) => <h4 className="mt-4 mb-1 text-sm font-semibold first:mt-0" {...props} />,
  p: (props) => <p className="my-3 leading-relaxed first:mt-0 last:mb-0" {...props} />,
  ul: (props) => <ul className="my-3 list-disc space-y-1 pl-6" {...props} />,
  ol: (props) => <ol className="my-3 list-decimal space-y-1 pl-6" {...props} />,
  li: (props) => <li className="leading-relaxed" {...props} />,
  a: ({ href, ...props }) => (
    <a
      className="font-medium text-primary underline underline-offset-4"
      href={href}
      rel="noopener noreferrer"
      target="_blank"
      {...props}
    />
  ),
  blockquote: (props) => (
    <blockquote className="my-3 border-l-2 border-border pl-4 text-muted-foreground" {...props} />
  ),
  code: (props) => (
    <code className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]" {...props} />
  ),
  pre: (props) => (
    <pre
      className="my-3 overflow-x-auto rounded-lg bg-muted p-3 text-xs [&_code]:bg-transparent [&_code]:p-0"
      {...props}
    />
  ),
  hr: () => <hr className="my-6 border-border" />,
  table: (props) => (
    <div className="my-3 overflow-x-auto rounded-lg border border-border">
      <table className="w-full border-collapse text-sm" {...props} />
    </div>
  ),
  th: (props) => (
    <th
      className="border-b border-border bg-surface/70 px-3 py-2 text-left font-medium"
      {...props}
    />
  ),
  td: (props) => <td className="border-b border-border/70 px-3 py-2 align-top" {...props} />,
  img: ({ alt }) => <span className="text-muted-foreground">[{alt || 'imagem'}]</span>,
};

/**
 * @param {{ children: string, className?: string }} props `children` é o Markdown
 */
export function MarkdownSeguro({ children, className }) {
  return (
    <div className={cn('text-sm text-foreground', className)}>
      <ReactMarkdown components={COMPONENTES} remarkPlugins={PLUGINS} skipHtml>
        {children ?? ''}
      </ReactMarkdown>
    </div>
  );
}
