/**
 * @file Fábrica das query keys da agenda no front (S2-B08). Invalidar `reservasDaPessoa(id)` relê
 * a ficha e o painel da conversa juntos.
 */
export const agendaKeys = {
  all: () => ['agenda'],
  /** Os agendamentos de uma pessoa (próximos e histórico). */
  reservasDaPessoa: (pessoaId) => ['agenda', 'reservas-da-pessoa', pessoaId],
  /** Prefixo das reservas de todas as pessoas. */
  reservas: () => ['agenda', 'reservas-da-pessoa'],
  /** A grade da tela da agenda (S2-B03): prefixo e a janela. */
  quadros: () => ['agenda', 'quadro'],
  quadro: (data, dias, recursoId) => ['agenda', 'quadro', data, dias, recursoId ?? ''],
  /** Busca de pessoas para o "Novo agendamento". */
  pessoas: (busca) => ['agenda', 'pessoas', busca],
  recursos: () => ['agenda', 'recursos'],
  servicos: () => ['agenda', 'servicos'],
  horarios: (recursoId, servicoId, janela) => ['agenda', 'horarios', recursoId, servicoId, janela],
};
