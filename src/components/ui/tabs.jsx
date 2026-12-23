/**
 * @file Renderiza tabs, na área de interface compartilhada, expondo os estados e eventos
 * necessários à interface.
 */
import { Tabs as TabsPrimitive } from '@base-ui/react/tabs';
import { cva } from 'class-variance-authority';

import { EntradaDaAbaContext } from '@/components/motion/entrada-da-aba';
import { cn } from '@/lib/utils';

function Tabs({ className, orientation = 'horizontal', ...props }) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      className={cn('group/tabs flex gap-2 data-horizontal:flex-col', className)}
      {...props}
    />
  );
}

const tabsListVariants = cva(
  'group/tabs-list relative inline-flex w-fit items-center rounded-lg p-[3px] text-muted-foreground group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-col data-[variant=line]:rounded-none',
  {
    variants: {
      variant: {
        default: 'justify-center bg-muted group-data-horizontal/tabs:h-8',
        line: 'justify-start gap-1 border-b border-border bg-transparent p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

// Em número, porque `scale` não aceita as medidas em px de `--active-tab-*`. Os 2 px são as bordas da aba.
function escalaDoTraco({ activeTabSize }) {
  return activeTabSize
    ? {
        '--traco-largura': Math.max(activeTabSize.width - 2, 0),
        '--traco-altura': Math.max(activeTabSize.height - 2, 0),
      }
    : undefined;
}

/** Traço da aba ativa: mede 1 px e desliza só com `translate` e `scale`. */
function TracoDaAbaAtiva() {
  return (
    <TabsPrimitive.Indicator
      data-slot="tabs-indicator"
      className={cn(
        'pointer-events-none absolute top-0 left-0 origin-top-left bg-primary transition-[translate,scale] duration-(--motion-duration-standard) ease-(--motion-ease-standard)',
        'group-data-horizontal/tabs:h-0.5 group-data-horizontal/tabs:w-px group-data-horizontal/tabs:translate-x-[calc(var(--active-tab-left)+1px)] group-data-horizontal/tabs:translate-y-[calc(var(--active-tab-top)+var(--active-tab-height)-3px)] group-data-horizontal/tabs:scale-x-(--traco-largura)',
        'group-data-vertical/tabs:h-px group-data-vertical/tabs:w-0.5 group-data-vertical/tabs:translate-x-[calc(var(--active-tab-left)+var(--active-tab-width)+1px)] group-data-vertical/tabs:translate-y-[calc(var(--active-tab-top)+1px)] group-data-vertical/tabs:scale-y-(--traco-altura)',
      )}
      style={escalaDoTraco}
    />
  );
}

function TabsList({ className, variant = 'default', children, ...props }) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
    >
      {children}
      {variant === 'line' && <TracoDaAbaAtiva />}
    </TabsPrimitive.List>
  );
}

function TabsTrigger({ className, ...props }) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border border-transparent px-2 py-1 text-sm font-medium whitespace-nowrap text-muted-foreground transition-[background-color,color,border-color,box-shadow] duration-(--motion-duration-fast) group-data-vertical/tabs:w-full group-data-vertical/tabs:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 has-data-[icon=inline-end]:pr-1 has-data-[icon=inline-start]:pl-1 aria-disabled:pointer-events-none aria-disabled:opacity-50 group-data-[variant=default]/tabs-list:h-[calc(100%-1px)] group-data-[variant=default]/tabs-list:flex-1 group-data-[variant=default]/tabs-list:py-0.5 group-data-[variant=default]/tabs-list:data-active:bg-background group-data-[variant=default]/tabs-list:data-active:text-foreground group-data-[variant=default]/tabs-list:data-active:shadow-sm dark:group-data-[variant=default]/tabs-list:data-active:border-input dark:group-data-[variant=default]/tabs-list:data-active:bg-input/30 group-data-[variant=line]/tabs-list:flex-none group-data-[variant=line]/tabs-list:rounded-none group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:px-3 group-data-[variant=line]/tabs-list:py-2.5 group-data-[variant=line]/tabs-list:data-active:bg-transparent group-data-[variant=line]/tabs-list:data-active:text-foreground group-data-[variant=line]/tabs-list:data-active:shadow-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  );
}

function TabsContent({ className, children, ...props }) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      className={cn(
        // A aba que sai some na hora: numa troca rápida, as duas apareceriam juntas.
        'flow-aparece flex-1 text-sm outline-none data-ending-style:hidden',
        className,
      )}
      {...props}
    >
      <EntradaDaAbaContext value>{children}</EntradaDaAbaContext>
    </TabsPrimitive.Panel>
  );
}

export { Tabs, TabsContent, TabsList, tabsListVariants, TabsTrigger };
