/**
 * @file Catálogo de textos da seção Instruções das Configurações do Atendimento (CFG-04).
 */
export const TEXTOS_INSTRUCOES = Object.freeze({
  titulo: 'Instruções para o bot',
  descricao:
    'Escreva como o bot deve atender, em linguagem comum. Ele lê este texto em toda resposta.',
  rotuloCampo: 'Instruções',
  ajudaCampo: 'Descreva tom, limites e quando passar para um atendente. Texto puro, sem HTML.',
  contador: (usados, limite) => `${usados} de ${limite} caracteres`,
  exemplosTitulo: 'Exemplos para inserir',
  exemplosAjuda: 'Clique em um exemplo para acrescentá-lo ao texto. Depois, ajuste como quiser.',
  inserirExemplo: (titulo) => `Inserir exemplo: ${titulo}`,
  salvar: 'Salvar',
  salvando: 'Salvando…',
  descartar: 'Descartar',
  alteracoesNaoSalvas: 'Você tem alterações não salvas',
  semAlteracoes: 'Nenhuma alteração pendente',
  salvo: 'Instruções salvas. O bot já usa o texto na próxima resposta.',
  soDono: 'Só o proprietário da conta altera as instruções do bot.',
  carregando: 'Carregando as instruções…',
  descartarTitulo: 'Descartar alterações não salvas?',
  descartarDescricao:
    'Você tem alterações não salvas nas instruções. Se continuar, elas serão perdidas.',
  descartarConfirmar: 'Descartar alterações',
  continuarEditando: 'Continuar editando',
  erroSalvar: 'Não foi possível salvar as instruções. Seu texto continua aqui.',
});
