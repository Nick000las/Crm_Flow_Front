/**
 * @file Query keys da equipe da empresa (U1): a lista, o histórico e o que está aberto com cada pessoa (U2).
 */
export const equipeKeys = {
  lista: (query) => ['equipe', 'lista', query],
  historico: (query) => ['equipe', 'historico', query],
  pessoas: (situacao) => ['equipe', 'pessoas', situacao],
  // `pedidaEm`: uma transferência nova muda a conta.
  emAberto: (id, pedidaEm) => ['equipe', 'em-aberto', id, pedidaEm],
  emAbertoAgora: (id) => ['equipe', 'em-aberto-agora', id],
};
