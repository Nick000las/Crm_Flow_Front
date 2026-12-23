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

/**
 * O mesmo, mas pela largura do contêiner (o `Card` pai leva `@container`): tabelas largas que, com
 * o menu lateral, não cabem nem em tablet e notebook pequeno.
 */
export const EM_CARTOES_PELO_CONTEINER = Object.freeze({
  tabela: '@max-3xl:block [&>tbody]:@max-3xl:block [&>thead]:@max-3xl:hidden',
  linha: '@max-3xl:flex @max-3xl:flex-wrap @max-3xl:items-center @max-3xl:gap-x-3 @max-3xl:py-2',
  celula: '@max-3xl:static @max-3xl:min-w-0 @max-3xl:py-1 @max-3xl:whitespace-normal',
  comRotulo: '@max-3xl:flex @max-3xl:items-center @max-3xl:gap-1.5',
  rotulo: 'text-xs text-muted-foreground @3xl:hidden',
});
