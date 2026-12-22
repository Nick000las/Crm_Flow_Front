/**
 * @file Fábrica das query keys da agenda no front (S2-B08). Invalidar `reservasDaPessoa(id)` relê
 * a ficha e o painel da conversa juntos.
 */
export const agendaKeys = {
  all: () => ['agenda'],
  /** Os agendamentos de uma pessoa (próximos e histórico). */
  reservasDaPessoa: (pessoaId) => ['agenda', 'reservas-da-pessoa', pessoaId],
  /** Os agendamentos vinculados a um negócio (S3-A02). */
  reservasDaOportunidade: (id) => ['agenda', 'reservas-da-oportunidade', id],
  /** Prefixo das reservas de todas as pessoas. */
  reservas: () => ['agenda', 'reservas-da-pessoa'],
  /** A grade da tela da agenda (S2-B03): prefixo e a janela. */
  quadros: () => ['agenda', 'quadro'],
  quadro: (data, dias, recursoId) => ['agenda', 'quadro', data, dias, recursoId ?? ''],
  /** Busca de pessoas para o "Novo agendamento". */
  pessoas: (busca) => ['agenda', 'pessoas', busca],
  recursos: () => ['agenda', 'recursos'],
  servicos: () => ['agenda', 'servicos'],
  /** Prefixo de tudo o que o cadastro da agenda (S3-A01) lê. */
  cadastro: () => ['agenda', 'cadastro'],
  cadastroRecursos: () => ['agenda', 'cadastro', 'recursos'],
  cadastroServicos: () => ['agenda', 'cadastro', 'servicos'],
  expediente: (recursoId) => ['agenda', 'cadastro', 'expediente', recursoId],
  bloqueios: (filtro) => ['agenda', 'cadastro', 'bloqueios', filtro],
  regras: () => ['agenda', 'cadastro', 'regras'],
  /** O fuso do tenant (vem do quadro): base dos bloqueios por data e hora local. */
  fuso: () => ['agenda', 'fuso'],
  /** S3-B02: a lista de espera (prefixo e página) e a configuração dos avisos. */
  listasDeEspera: () => ['agenda', 'lista-de-espera'],
  listaDeEspera: (estado, porPagina) => ['agenda', 'lista-de-espera', estado, porPagina],
  configuracaoDaListaDeEspera: () => ['agenda', 'lista-de-espera-configuracao'],
  horarios: (recursoId, servicoId, janela) => ['agenda', 'horarios', recursoId, servicoId, janela],
};
