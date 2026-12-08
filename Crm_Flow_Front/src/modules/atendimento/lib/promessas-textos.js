/**
 * @file Catálogo de textos do bloco "Promessas proibidas" da seção Instruções.
 */
export const TEXTOS_PROMESSAS = Object.freeze({
  carregando: 'Carregando as promessas proibidas…',
  titulo: 'Promessas proibidas',
  descricao:
    'Termos que o bot não pode prometer. Se a resposta tiver um deles, ela não sai e a conversa vai para uma pessoa.',
  campo: 'Nova promessa proibida',
  ajuda: (minimo, maximo) => `De ${minimo} a ${maximo} caracteres. Exemplo: frete grátis.`,
  adicionar: 'Adicionar',
  lista: 'Sua lista',
  contador: (usados, limite) => `${usados} de ${limite} promessas`,
  vazio: 'Nenhuma promessa na sua lista. As regras padrão continuam valendo.',
  remover: (termo) => `Remover “${termo}”`,
  salvar: 'Salvar promessas',
  salvando: 'Salvando…',
  descartar: 'Descartar lista',
  naoSalva: 'Lista com alterações não salvas',
  salvo: 'Promessas proibidas salvas.',
  padraoTitulo: 'Regras padrão',
  padraoAjuda: 'Valem sempre e não podem ser alteradas.',
  instrucoesTitulo: 'Termos das suas instruções',
  instrucoesAjuda:
    'Lidos das linhas “Não prometa: …” do texto acima. Para mudar, edite e salve as instruções.',
  instrucoesVazio: 'Nenhum termo encontrado nas instruções.',
});
