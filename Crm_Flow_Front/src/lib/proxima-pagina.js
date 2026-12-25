/**
 * @file "Carregar mais" de uma lista paginada. O `fetchNextPage` puro cancela a releitura em
 * andamento, e o que mudou não chega à tela; aqui o clique espera a releitura e depois busca.
 */

/**
 * @param {Pick<import('@tanstack/react-query').UseInfiniteQueryResult,
 *   'isFetching' | 'isFetchingNextPage' | 'refetch' | 'fetchNextPage'>} consulta
 */
export async function carregarProximaPagina(consulta) {
  if (consulta.isFetching && !consulta.isFetchingNextPage) {
    // Sem cancelar, `refetch` devolve a releitura que já está em andamento.
    await consulta.refetch({ cancelRefetch: false });
  }

  await consulta.fetchNextPage({ cancelRefetch: false });
}
