/**
 * @file Renderiza button, na área de interface compartilhada, expondo os estados e eventos
 * necessários à interface.
 */
import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva } from 'class-variance-authority';

import { CongelaNoFechamento } from '@/components/ui/congela-ao-fechar';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

const baseButtonVariants = cva(
  "alvo-de-toque group/button inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap outline-none select-none transition-[background-color,color,border-color,box-shadow] duration-(--motion-duration-fast) focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          'theme-button-primary bg-primary text-primary-foreground shadow-xs hover:bg-primary/90 hover:shadow-sm',
        outline:
          'theme-button-outline border-border bg-card text-foreground shadow-xs hover:border-border-strong hover:bg-accent hover:text-accent-foreground aria-expanded:bg-accent aria-expanded:text-accent-foreground dark:bg-card/80 dark:hover:bg-accent',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-accent aria-expanded:bg-accent',
        ghost:
          'text-muted-foreground hover:bg-accent hover:text-foreground aria-expanded:bg-accent aria-expanded:text-foreground',
        destructive:
          'border-destructive/20 bg-destructive/10 text-destructive hover:bg-destructive/18 focus-visible:border-destructive/40 focus-visible:ring-destructive/25 dark:border-destructive/30 dark:bg-destructive/15 dark:hover:bg-destructive/25',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default:
          'h-9 gap-1.5 px-3 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5',
        xs: "h-6.5 gap-1 rounded-md px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 rounded-lg px-2.5 text-[0.8125rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3.5",
        lg: 'h-11 gap-2 px-3.5 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3',
        icon: 'size-9',
        'icon-xs': "size-6.5 rounded-md [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': 'size-8 rounded-lg',
        'icon-lg': 'size-11',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

/**
 * Resolve conflitos (ex.: `border-transparent` da base × `border-border` do outline)
 * também em links e gatilhos que usam só as classes, sem o componente `Button`.
 */
function buttonVariants(options) {
  return cn(baseButtonVariants(options));
}

function BotaoBase({
  className,
  variant = 'default',
  size = 'default',
  loading = false,
  loadingText,
  disabled,
  children,
  ...props
}) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={buttonVariants({ variant, size, className })}
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || props['aria-busy'] || undefined}
    >
      {loading && <Spinner />}
      {loading && loadingText ? loadingText : children}
    </ButtonPrimitive>
  );
}

function Button(props) {
  return (
    <CongelaNoFechamento>
      <BotaoBase {...props} />
    </CongelaNoFechamento>
  );
}

export { Button, buttonVariants };
