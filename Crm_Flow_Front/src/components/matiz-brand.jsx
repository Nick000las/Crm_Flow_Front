/**
 * @file Marca oficial Matiz: símbolo vetorial para espaços compactos (Rail/ícones) e lockups
 * horizontal/empilhado adaptados automaticamente ao tema claro e escuro.
 */
import logoHorizontalDark from '@/assets/brand/matiz-horizontal-dark.png';
import logoHorizontalLight from '@/assets/brand/matiz-horizontal-light.png';
import logoStackedDark from '@/assets/brand/matiz-stacked-dark.png';
import logoStackedLight from '@/assets/brand/matiz-stacked-light.png';
import { cn } from '@/lib/utils';

const LOGO_ASSETS = Object.freeze({
  horizontal: Object.freeze({ light: logoHorizontalLight, dark: logoHorizontalDark }),
  stacked: Object.freeze({ light: logoStackedLight, dark: logoStackedDark }),
});

/**
 * Símbolo vetorial Matiz (3 colunas + ponto de destaque), nítido em qualquer tamanho.
 *
 * @param {{
 *   className?: string,
 *   variant?: 'auto' | 'light' | 'dark',
 * }} props
 */
export function MatizMark({ className, variant = 'auto' }) {
  const isDark = variant === 'dark';
  const isLight = variant === 'light';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={cn('size-6 shrink-0', className)}
      aria-hidden="true"
    >
      <rect
        x="4"
        y="4"
        width="56"
        height="56"
        rx="16"
        className={cn(
          'fill-[#101c31]',
          isDark && 'stroke-white stroke-[4]',
          !isDark && !isLight && 'dark:stroke-white dark:stroke-[4]',
        )}
      />
      <rect x="14" y="15" width="9.5" height="34" rx="4.75" fill="#ffffff" />
      <rect x="27.25" y="23" width="9.5" height="26" rx="4.75" fill="#ffffff" />
      <rect x="40.5" y="30" width="9.5" height="19" rx="4.75" fill="#ffffff" />
      <circle
        cx="45.25"
        cy="20.25"
        r="5"
        className={cn(
          isDark && 'fill-[#0fb8a5]',
          isLight && 'fill-[#2058f8]',
          !isDark && !isLight && 'fill-[#2058f8] dark:fill-[#0fb8a5]',
        )}
      />
    </svg>
  );
}

/**
 * Logotipo oficial Matiz (horizontal ou empilhado), alternando entre a versão clara
 * (azul royal) e a versão escura (verde-água) conforme o tema.
 *
 * @param {{
 *   layout?: 'horizontal' | 'stacked',
 *   theme?: 'auto' | 'light' | 'dark',
 *   className?: string,
 *   alt?: string,
 * }} props
 */
export function MatizLogo({ layout = 'horizontal', theme = 'auto', className, alt = 'Matiz' }) {
  const pair = LOGO_ASSETS[layout] ?? LOGO_ASSETS.horizontal;
  const baseClass = cn('block w-auto select-none object-contain', className);

  if (theme === 'dark') {
    return <img alt={alt} className={baseClass} decoding="async" src={pair.dark} />;
  }

  if (theme === 'light') {
    return <img alt={alt} className={baseClass} decoding="async" src={pair.light} />;
  }

  return (
    <>
      <img alt={alt} className={cn(baseClass, 'dark:hidden')} decoding="async" src={pair.light} />
      <img
        alt={alt}
        className={cn(baseClass, 'hidden dark:block')}
        decoding="async"
        src={pair.dark}
      />
    </>
  );
}
