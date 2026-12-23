/**
 * @file Catálogo de textos da tela "Sobre a empresa" das Configurações do Atendimento (CFG-04).
 */
export const TEXTOS_INSTRUCOES = Object.freeze({
  titulo: 'O que o bot precisa saber',
  descricao:
    'Conte o que a empresa faz e quando chamar alguém da equipe. O bot lê este texto em toda resposta.',
  rotuloCampo: 'Sobre a empresa',
  ajudaCampo: 'Escreva como explicaria a um atendente novo.',
  contador: (usados, limite) => `${usados} de ${limite} caracteres`,
  exemplosTitulo: 'Exemplos para inserir',
  exemplosAjuda: 'Clique em um exemplo para acrescentá-lo ao texto. Depois, ajuste como quiser.',
  inserirExemplo: (titulo) => `Inserir exemplo: ${titulo}`,
  salvo: 'Salvo. O bot já usa o texto na próxima resposta.',
  soDono: 'Só o proprietário da conta altera o que o bot sabe sobre a empresa.',
  carregando: 'Carregando o texto sobre a empresa…',
});
