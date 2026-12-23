/**
 * @file Catálogo de textos do bloco "Promessas proibidas" da tela "Sobre a empresa".
 */
export const TEXTOS_PROMESSAS = Object.freeze({
  carregando: 'Carregando as promessas proibidas…',
  titulo: 'O que o bot não pode prometer',
  descricao:
    'Termos que o bot não pode prometer. Se a resposta tiver um deles, ela não sai e a conversa vai para uma pessoa.',
  campo: 'Nova promessa proibida',
  ajuda: (minimo, maximo) => `De ${minimo} a ${maximo} caracteres. Exemplo: frete grátis.`,
  adicionar: 'Adicionar',
  lista: 'Sua lista',
  contador: (usados, limite) => `${usados} de ${limite} promessas`,
  vazio: 'Nenhuma promessa na sua lista. As regras padrão continuam valendo.',
  remover: (termo) => `Remover “${termo}”`,
  salvo: 'Promessas proibidas salvas.',
  padraoTitulo: 'Regras padrão',
  padraoAjuda: 'Valem sempre e não podem ser alteradas.',
  instrucoesTitulo: 'Termos do seu texto',
  instrucoesAjuda:
    'Lidos das linhas “Não prometa: …” do texto acima. Para mudar, edite o texto e salve.',
  instrucoesVazio: 'Nenhum termo encontrado no texto.',
});
