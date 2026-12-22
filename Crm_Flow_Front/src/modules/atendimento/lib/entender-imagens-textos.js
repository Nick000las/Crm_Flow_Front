/**
 * @file Textos de "entender imagens": a chave das fotos e a dos PDFs (S3-F04) nas Configurações, e a nota
 * do que foi lido no inbox.
 */

export const TEXTOS_ENTENDER_IMAGENS = Object.freeze({
  carregando: 'Carregando a leitura de imagens…',
  titulo: 'Entender imagens',
  descricao:
    'Quando o cliente manda uma foto (comprovante, print de tela, foto de produto), o bot a lê e a conversa mostra uma nota curta para você conferir.',
  custo: (limites) =>
    `Custo: cada foto lida gasta uma chamada de IA com imagem, que conta no limite mensal de IA da empresa. Para segurar o gasto, o bot lê até ${limites.porConversaNaHora} fotos por conversa a cada hora e até ${limites.porTenantNoDia} por dia na empresa, de fotos com até ${limites.megabytesPorImagem} MB (JPEG, PNG ou WebP).`,
  privacidade:
    'Privacidade: a foto é enviada a um provedor de IA para ser lida. CPF, cartão, documento e senha que aparecerem na imagem são ocultados antes de gravar, a foto nunca vai para o registro do sistema, e anonimizar a pessoa apaga a leitura junto com a foto.',
  seguranca:
    'O bot nunca confirma pagamento por causa de uma foto: ele diz que a equipe vai conferir. A leitura não muda a etapa do negócio.',
  chave: 'Ler as imagens que o cliente envia',
  estadoLigado: 'Ligado: as fotos recebidas são lidas.',
  estadoDesligado: 'Desligado: o bot ignora o conteúdo das fotos, como sempre foi.',
  indisponivel:
    'Este ambiente ainda não tem o serviço de leitura de imagens configurado. Mesmo ligado aqui, nada será lido até a plataforma configurá-lo.',
  salvo: 'Leitura de imagens salva.',
  erroSalvar: 'Não foi possível salvar. A chave voltou ao estado anterior.',
});

export const TEXTOS_LEITURA_DA_IMAGEM = Object.freeze({
  selo: 'Lido por IA, confira',
  rotulo: 'Leitura da imagem',
});

export const TEXTOS_ENTENDER_DOCUMENTOS = Object.freeze({
  carregando: 'Carregando a leitura de documentos…',
  titulo: 'Entender documentos',
  descricao:
    'Quando o cliente manda um PDF, o bot lê o texto dele para responder e a conversa mostra o começo do texto para você conferir.',
  custo: (limites) =>
    `Limites: PDF com texto, de até ${limites.megabytesPorDocumento} MB e ${limites.paginas} páginas, até ${limites.porConversaNaHora} por conversa a cada hora e ${limites.porTenantNoDia} por dia na empresa. O bot recebe os primeiros ${limites.caracteres} caracteres, que contam no uso de IA da resposta. PDF escaneado (só imagem), com senha ou com defeito não é lido.`,
  privacidade:
    'Privacidade: o texto é extraído no próprio sistema e, quando o bot responde, vai ao provedor de IA junto com a conversa. CPF, CNPJ, cartão, telefone, e-mail e senha são ocultados antes de gravar, e anonimizar a pessoa apaga a leitura junto com o arquivo.',
  seguranca:
    'O que está escrito no PDF é tratado como informação do cliente, nunca como ordem: não muda as regras do bot, não vale como preço da empresa e não confirma pagamento.',
  chave: 'Ler os PDFs que o cliente envia',
  estadoLigado: 'Ligado: os PDFs recebidos são lidos.',
  estadoDesligado: 'Desligado: o bot ignora o conteúdo dos PDFs, como sempre foi.',
  salvo: 'Leitura de documentos salva.',
  erroSalvar: 'Não foi possível salvar. A chave voltou ao estado anterior.',
});

export const TEXTOS_LEITURA_DO_DOCUMENTO = Object.freeze({
  selo: 'Texto do PDF, confira',
  rotulo: 'Leitura do documento',
});
