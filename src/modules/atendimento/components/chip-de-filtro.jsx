/**
 * @file Chip que filtra uma lista na hora: o mesmo desenho nas conversas e nas configurações.
 */
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export const CHIP_ATIVO = 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15';

/** @param {{ ativo: boolean, onClick: () => void, className?: string, children: import('react').ReactNode }} props */
export function ChipDeFiltro({ ativo, className, ...props }) {
  return (
    <Button
      aria-pressed={ativo}
      className={cn('h-8 rounded-full px-3 font-normal', ativo && CHIP_ATIVO, className)}
      size="sm"
      type="button"
      variant="outline"
      {...props}
    />
  );
}
