/**
 * @file Textos da assinatura do atendente (S2-G08): a seção "Assinatura" das Configurações do
 * Atendimento (padrão da empresa e preferência de cada um).
 */
export const TEXTOS_ASSINATURA = Object.freeze({
  carregando: 'Carregando a assinatura…',
  erroCarregarTitulo: 'Não foi possível carregar a assinatura',
  descricao:
    'A assinatura coloca o nome de quem escreveu no começo da mensagem de texto enviada à mão. O bot e as automações não assinam.',
  padraoTitulo: 'Padrão da empresa',
  padraoChave: 'Assinar as mensagens enviadas pela equipe',
  padraoLigado: 'Ligado: cada atendente assina, a não ser que escolha o contrário.',
  padraoDesligado: 'Desligado: ninguém assina, a não ser que o atendente ligue para si.',
  padraoSoDono: 'Só o proprietário da conta muda o padrão da empresa.',
  minhaTitulo: 'Minha preferência',
  minhaRotulo: 'Assinar minhas mensagens',
  minhaSoLeitura:
    'O perfil de leitura não envia mensagens, então não tem preferência de assinatura.',
  opcoes: Object.freeze({
    seguir: 'Seguir o padrão da empresa',
    ativa: 'Sempre assinar',
    desativada: 'Nunca assinar',
  }),
  efeito: Object.freeze({
    ativa: 'Suas mensagens saem assinadas.',
    desativada: 'Suas mensagens saem sem assinatura.',
  }),
  previaTitulo: 'Prévia',
  previaTexto: 'Olá! Posso ajudar com o seu pedido?',
  previaSemNome:
    'Sem nome no perfil, a mensagem sai sem assinatura. Complete o seu nome em Minha conta.',
  previaDesligada: 'Com a assinatura desligada, a mensagem sai só com o texto.',
  salvo: 'Preferência salva.',
  padraoSalvo: 'Padrão da empresa salvo.',
  erroSalvar: 'Não foi possível salvar a assinatura.',
});
