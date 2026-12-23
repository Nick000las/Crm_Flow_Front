/**
 * @file Tabelas de Configurações no celular: cada linha vira um cartão, sem rolar de lado. São só
 * classes `max-md:` — o DOM (ids, rótulos, arrastar) é o mesmo do computador.
 */
export const EM_CARTOES = Object.freeze({
  tabela: 'max-md:block [&>tbody]:max-md:block [&>thead]:max-md:hidden',
  linha: 'max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-3 max-md:py-2',
  celula: 'max-md:static max-md:min-w-0 max-md:py-1 max-md:whitespace-normal',
  /** Célula que precisa dizer o que é, porque o cabeçalho sumiu. */
  comRotulo: 'max-md:flex max-md:items-center max-md:gap-1.5',
  rotulo: 'text-xs text-muted-foreground md:hidden',
});
