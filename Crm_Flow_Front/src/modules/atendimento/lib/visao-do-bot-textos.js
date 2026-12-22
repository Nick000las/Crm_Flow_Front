/**
 * @file Textos da visão única do bot (S2-A14): linguagem do dono, sem termos técnicos.
 */
export const TEXTOS_VISAO = Object.freeze({
  introducao:
    'Tudo o que o bot faz em um só lugar. Aplique um exemplo, ajuste uma rotina ou mude o que o bot pode fazer sozinho: cada um em até dois cliques.',
  carregando: 'Carregando a visão do bot…',
  erroCarregar: 'Não foi possível carregar a visão do bot',
  soDono: 'Só o proprietário da conta configura o bot.',

  rotinasTitulo: 'Rotinas',
  rotinasResumo: (ativas, total) =>
    total === 0
      ? 'Nenhuma rotina ainda.'
      : `${ativas} ${ativas === 1 ? 'ativa' : 'ativas'} de ${total}`,
  rotinasVazio:
    'Comece por um exemplo pronto (clínica, estúdio de tatuagem ou qualquer negócio) e ajuste do seu jeito.',
  aplicarExemplo: 'Aplicar um exemplo',
  novaRotina: 'Nova rotina',
  editarRotina: (titulo) => `Editar a rotina ${titulo}`,
  editar: 'Editar',
  verTodasRotinas: 'Ver todas as rotinas',
  maisRotinas: (total) => (total === 1 ? 'e mais 1 rotina' : `e mais ${total} rotinas`),
  ativa: 'Ativa',
  desativada: 'Desativada',

  autonomiaTitulo: 'O que o bot pode fazer',
  autonomiaResumo: (sozinho, aprovacao, bloqueado, nunca) =>
    `${sozinho} sozinho · ${aprovacao} com a sua aprovação · ${bloqueado} para a equipe · ${nunca} nunca`,
  autonomiaVazio: 'O bot ainda não tem ações liberadas para o seu plano.',
  nivelDe: (titulo) => `Nível de ${titulo}`,
  verAutonomia: 'Ver autonomia e acerto do bot',
  observacaoLigada: 'Modo observação ligado: o bot pensa, mas não envia nem faz nada.',
  nivelSalvo: (titulo, nivel) => `${titulo}: ${nivel}.`,
  erroNivel: 'Não foi possível salvar. A escolha voltou ao que estava antes.',
  limiteDoNivel: 'Esta ação não pode ficar em "Faz sozinho". Veja o motivo em Autonomia.',

  atalhosTitulo: 'O que o bot usa para responder',
  conhecimento: 'Base de conhecimento',
  conhecimentoAjuda: 'Os textos e documentos de onde o bot tira as respostas.',
  etiquetas: 'Etiquetas das conversas',
  etiquetasAjuda: 'As marcas que a equipe e o bot colocam nas conversas.',
  abrir: 'Abrir',
});
