/**
 * @file Catálogo de textos da seção "Testes do bot" (S2-A16): lista de casos, formulário, resultado,
 * aviso de custo e publicação. Os estados dizem o que fazer a seguir.
 */
export const TEXTOS_TESTES = Object.freeze({
  titulo: 'Testes do bot',
  descricao:
    'Cadastre perguntas de clientes e o que o bot deve responder. Rode todos de uma vez no simulador antes de publicar uma mudança.',
  semEfeito: 'Nada vai ao cliente nem ao Funil: os testes rodam no simulador.',
  semEfeitoDetalhe:
    'Os testes não criam conversa, pessoa ou negócio e não enviam mensagem. Só gastam o uso de IA do seu plano.',
  soDono: 'Só o dono da empresa cadastra e roda os testes do bot e publica as mudanças.',
  carregando: 'Carregando os testes do bot…',
  erroCarregarTitulo: 'Não foi possível carregar os testes do bot',

  casosTitulo: 'Casos de teste',
  contadorDeCasos: (usados, limite) => `${usados} de ${limite} casos`,
  novoCaso: 'Novo caso',
  editar: 'Editar',
  apagar: 'Apagar',
  apagarTitulo: 'Apagar este caso?',
  apagarDescricao: (titulo) =>
    `O caso “${titulo}” sai da lista e deixa de rodar. Isto não pode ser desfeito.`,
  apagarConfirmar: 'Apagar caso',
  apagando: 'Apagando…',
  inativo: 'Fora dos testes',
  ativarCaso: (titulo) => `Rodar o caso ${titulo}`,
  casoApagado: 'Caso apagado.',
  casoSalvo: 'Caso salvo.',
  vazioTitulo: 'Nenhum caso ainda',
  vazioTexto:
    'Um caso é uma pergunta de cliente com o que a resposta deve ter. Comece por uma dúvida que seus clientes sempre fazem, como o preço de um serviço.',
  vazioAcao: 'Criar o primeiro caso',
  limiteAtingido: (limite) =>
    `Você chegou ao limite de ${limite} casos. Apague um caso que não usa mais para criar outro.`,
  resumoDoEsperado: Object.freeze({
    contem: (frases) => `Deve conter: ${frases.map((frase) => `“${frase}”`).join(', ')}`,
    naoContem: (frases) => `Não pode conter: ${frases.map((frase) => `“${frase}”`).join(', ')}`,
    ferramentasDeve: (nomes) => `Deve sugerir: ${nomes.join(', ')}`,
    ferramentasNaoDeve: (nomes) => `Não pode sugerir: ${nomes.join(', ')}`,
    transbordarSim: 'Deve passar para a equipe',
    transbordarNao: 'Não deve passar para a equipe',
  }),

  formTituloNovo: 'Novo caso de teste',
  formTituloEditar: 'Editar caso de teste',
  campoTitulo: 'Título do caso',
  campoTituloAjuda: 'Um nome curto para reconhecer o caso, como “Preço do corte”.',
  conversaTitulo: 'Conversa de entrada',
  conversaAjuda: (limite) =>
    `Escreva o que o cliente diz. Se o bot já tinha respondido antes, adicione a fala do bot. A última mensagem precisa ser do cliente (até ${limite} mensagens).`,
  quem: 'Quem fala',
  quemCliente: 'Cliente',
  quemBot: 'Bot',
  mensagem: (n) => `Mensagem ${n}`,
  adicionarMensagem: 'Adicionar mensagem',
  removerMensagem: (n) => `Remover a mensagem ${n}`,
  esperadoTitulo: 'O que se espera da resposta',
  esperadoAjuda: 'Preencha ao menos um item. Maiúsculas e acentos não contam na comparação.',
  campoContem: 'A resposta deve conter',
  campoContemAjuda: 'Uma frase por linha. Cada frase precisa aparecer na resposta.',
  campoNaoContem: 'A resposta não pode conter',
  campoNaoContemAjuda: 'Uma frase por linha. Se alguma aparecer, o caso reprova.',
  ferramentasDeve: 'O bot deve sugerir a ferramenta',
  ferramentasNaoDeve: 'O bot não pode sugerir a ferramenta',
  semFerramentas: 'Nenhuma ferramenta liberada para o bot ainda.',
  campoTransbordo: 'Passar para a equipe',
  transbordoIndiferente: 'Tanto faz',
  transbordoSim: 'Deve passar para a equipe',
  transbordoNao: 'Não deve passar para a equipe',
  campoAtivo: 'Rodar este caso nos testes',
  salvar: 'Salvar caso',
  salvando: 'Salvando…',
  cancelar: 'Cancelar',
  fechar: 'Fechar',

  erroSemTitulo: (minimo) => `Dê um título com pelo menos ${minimo} letras.`,
  erroTituloLongo: (maximo) => `Use um título com até ${maximo} caracteres.`,
  erroMensagemVazia: 'Escreva a mensagem ou remova a linha.',
  erroMensagemLonga: (maximo) => `Use até ${maximo} caracteres nesta mensagem.`,
  erroUltimaDoCliente: 'A última mensagem precisa ser do cliente.',
  erroSemMensagem: 'Escreva ao menos a mensagem do cliente.',
  erroSemCriterio:
    'Diga o que a resposta deve ou não conter, qual ferramenta sugerir ou se deve passar para a equipe.',
  erroFrases: (maximo) => `Use no máximo ${maximo} frases, uma por linha.`,
  erroFraseLonga: (maximo) => `Cada frase pode ter até ${maximo} caracteres.`,
  conflitoDeVersao:
    'Este caso foi alterado por outra pessoa. Feche e abra de novo para ver a versão atual.',
  tituloRepetido: 'Já existe um caso com este título. Use outro título.',

  execucaoTitulo: 'Rodar os casos',
  rodar: 'Rodar todos os casos',
  rodando: 'Rodando os casos…',
  rodandoAviso: (total) =>
    `Rodando ${total} ${total === 1 ? 'caso' : 'casos'}. Pode levar alguns minutos; você pode sair desta tela e voltar.`,
  semCasosAtivos: 'Crie ou ative ao menos um caso para rodar os testes.',
  estimativaTitulo: 'Antes de rodar',
  estimativa: (casos, minimo, maximo) =>
    minimo === maximo
      ? `Vão ser ${casos} ${casos === 1 ? 'caso' : 'casos'} e ${minimo} ${minimo === 1 ? 'chamada' : 'chamadas'} à IA.`
      : `Vão ser ${casos} ${casos === 1 ? 'caso' : 'casos'}, de ${minimo} a ${maximo} chamadas à IA (casos que entram numa rotina gastam mais).`,
  custo: (minimo, maximo) =>
    minimo === maximo
      ? `Custo estimado: ${minimo}.`
      : `Custo estimado: de ${minimo} a ${maximo}, pela média das suas últimas chamadas.`,
  custoDesconhecido:
    'Ainda não há uso de IA para estimar o valor: o custo aparece no uso de IA depois.',
  limiteDiario: (limite) => `Você pode rodar os casos até ${limite} vezes por dia.`,
  confirmarRodar: 'Entendi o custo, rodar',
  confirmarRodarTitulo: 'Rodar os casos gasta IA',
  cancelarRodar: 'Agora não',

  resultadoTitulo: 'Resultado da última execução',
  semExecucao: 'Você ainda não rodou os casos. Rode para ver quais passam e quais reprovam.',
  resumo: (aprovados, reprovados, total) =>
    `${aprovados} de ${total} aprovados${reprovados > 0 ? `, ${reprovados} reprovados` : ''}`,
  resumoVazio: 'Nenhum caso ativo na execução.',
  aprovado: 'Aprovado',
  reprovado: 'Reprovado',
  esperado: 'Esperado',
  obtido: 'Obtido',
  respostaDoBot: 'Resposta do bot',
  semResposta: 'O bot não respondeu: passou a conversa para a equipe.',
  custoReal: (valor) => `Custo medido: ${valor}.`,
  executadaPor: (nome, quando) => `Rodada por ${nome ?? 'alguém da equipe'} em ${quando}.`,
  interrompida: Object.freeze({
    sem_ia:
      'A execução parou: a IA está desligada ou o teto do mês acabou. Ajuste em Uso de IA e rode de novo.',
    erro: 'A execução parou por um erro. Rode de novo; se repetir, fale com o suporte.',
    travada: 'A execução anterior não terminou. Rode de novo.',
  }),
  criterios: Object.freeze({
    deve_conter: 'Deve conter',
    nao_pode_conter: 'Não pode conter',
    deve_pedir_ferramenta: 'Ferramenta esperada',
    nao_pode_pedir_ferramenta: 'Ferramenta proibida',
    transbordo: 'Passar para a equipe',
    nao_rodou: 'Não rodou',
  }),

  publicarTitulo: 'Publicar',
  publicarDescricao:
    'Publicar roda os casos antes e mostra o resultado. Se algum caso reprovar, a publicação fica bloqueada até você corrigir e rodar de novo.',
  publicarLimite:
    'Hoje a publicação registra quem confirmou o conjunto testado. O bot já usa as configurações que você salvou nas outras seções.',
  publicar: 'Publicar',
  publicando: 'Rodando os casos para publicar…',
  publicarTudoOk: 'Todos os casos aprovaram. Confirme para registrar a publicação.',
  publicarComReprovados: (reprovados) =>
    `Não dá para publicar: ${reprovados} ${reprovados === 1 ? 'caso reprovou' : 'casos reprovaram'}.`,
  casosQueBloqueiamTitulo: 'O que bloqueia a publicação',
  semMotivo: 'Veja o esperado e o obtido no resultado acima.',
  comoCorrigirReprovados:
    'Como corrigir: veja no resultado o que o caso esperava e o que o bot respondeu, ajuste as instruções, as rotinas ou a autonomia e rode os casos de novo. Caso de ouro reprovado é um erro que já aconteceu em conversa real: corrija o bot em vez de desligar o caso.',
  casosReprovadosBloqueiam:
    'Há casos reprovados. Caso reprovado bloqueia a publicação: corrija e rode os casos de novo.',
  observacaoCampo: 'Observação (opcional)',
  observacaoAjuda: 'Uma nota sobre esta publicação. Fica registrada com o seu nome.',
  confirmarPublicar: 'Confirmar publicação',
  publicandoAgora: 'Publicando…',
  publicadaEm: 'Publicação registrada.',
  descartarPublicacao: 'Voltar e corrigir',
  semCasosParaPublicar:
    'Sem casos ativos, nada foi testado. Você ainda pode registrar a publicação.',
  execucaoDesatualizada:
    'A configuração ou os casos mudaram depois dessa execução. Rode de novo para publicar.',
  execucaoIncompleta: 'Essa execução não terminou. Rode de novo para publicar.',
  conferenciaBloqueia:
    'A configuração mudou e agora tem um problema que impede de publicar. Confira de novo.',
  conferenciaAvisosNaoConfirmados:
    'A configuração mudou e agora tem avisos. Confira de novo e confirme que leu.',
  emAndamento: 'Já há uma execução em andamento. Espere terminar.',
  limiteDoDia: 'Você chegou ao limite de execuções de hoje. Tente de novo amanhã.',

  publicacoesTitulo: 'Publicações',
  publicacoesVazias: 'Nenhuma publicação registrada ainda.',
  publicacaoLinha: (nome, quando) => `${nome ?? 'Alguém da equipe'} publicou em ${quando}`,
  publicacaoAvisos: (avisos) =>
    `Conferência: ${avisos} ${avisos === 1 ? 'aviso lido e confirmado' : 'avisos lidos e confirmados'}`,
  publicacaoResultado: (aprovados, reprovados, total) =>
    reprovados > 0
      ? `${aprovados} de ${total} aprovados; publicou mesmo com ${reprovados} reprovados`
      : `${aprovados} de ${total} aprovados`,

  ouroTitulo: 'Casos de ouro',
  ouroDescricao:
    'Conversas reais que já falharam. Eles rodam junto com os seus casos ao publicar: se algum regredir, a publicação pede a sua confirmação.',
  ouroSelo: 'Ouro',
  ouroSomenteLeitura:
    'Pré-cadastrados: não se editam nem se apagam. Você pode desligar um caso só para esta empresa.',
  ouroCabecalho: (ligados, total) => `${ligados} de ${total} ligados`,
  ouroLigado: 'Ligado',
  ouroDesligado: 'Desligado nesta empresa',
  ouroAtivarCaso: (titulo) => `Rodar o caso de ouro ${titulo}`,
  ouroDesligarTitulo: (titulo) => `Desligar o caso de ouro “${titulo}” nesta empresa?`,
  ouroDesligarDescricao: (porQue) =>
    `${porQue} Desligado, ele deixa de bloquear a publicação nesta empresa. Faça isso só se a sua regra é diferente, por exemplo se você quer convidar o cliente para visita.`,
  ouroDesligarConfirmar: 'Desligar nesta empresa',
  ouroDesligando: 'Desligando…',
  ouroSalvo: (titulo, ligado) =>
    ligado ? `Caso de ouro “${titulo}” ligado.` : `Caso de ouro “${titulo}” desligado.`,
  ouroFalhou: 'Não foi possível salvar o caso de ouro. Tente de novo.',

  avaliacoesTitulo: 'Aprovação das respostas',
  avaliacoesVazias:
    'Ainda não há respostas avaliadas. Marque cada resposta como boa ou ruim no Simulador ou nos resultados dos casos.',
  avaliacoesResumo: (boas, total, taxa) =>
    `${boas} de ${total} respostas boas${taxa === null ? '' : ` (${taxa}%)`}`,
  avaliarGrupo: 'Avaliar esta resposta',
  marcarBoa: 'Marcar a resposta como boa',
  marcarRuim: 'Marcar a resposta como ruim',
  avaliacaoBoa: 'Boa',
  avaliacaoRuim: 'Ruim',
  avaliacaoMarcada: (nota) => `Resposta marcada como ${nota}`,
  comentarioRotulo: 'Comentário (opcional)',
  comentarioAjuda: (limite) => `Até ${limite} caracteres. Diga o que estava certo ou errado.`,
  salvarAvaliacao: 'Salvar avaliação',
  salvandoAvaliacao: 'Salvando…',
  avaliacaoSalva: 'Avaliação salva.',
  avaliacaoFalhou: 'Não foi possível salvar a avaliação. Tente de novo.',
  whatsappTitulo: 'Testar no meu WhatsApp',
  whatsappDescricao:
    'Cadastre o seu número. Mande mensagens da sua conta de WhatsApp para o número da empresa e veja as respostas do bot aqui.',
  whatsappSemEfeito:
    'Número de teste não cria pessoa nem negócio no CRM, não é enviado a clientes e não entra nos relatórios.',
  whatsappCampo: 'Seu número de WhatsApp',
  whatsappAjuda: 'Com DDD. O 55 do Brasil entra sozinho.',
  whatsappErroNumero: 'Digite um número com DDD: 10 ou 11 dígitos.',
  whatsappSalvar: 'Salvar número de teste',
  whatsappSalvando: 'Salvando…',
  whatsappSalvo: (numero) => `Número de teste salvo: ${numero}.`,
  whatsappRemover: 'Tirar o número de teste',
  whatsappRemovendo: 'Tirando…',
  whatsappRemovido: 'Número de teste retirado.',
  whatsappVazio: 'Nenhum número de teste cadastrado ainda.',
  whatsappCadastrado: (numero, quando) => `Número de teste: ${numero}, cadastrado em ${quando}.`,
  whatsappFalhou: 'Não foi possível salvar o número de teste. Tente de novo.',
  whatsappRespostasTitulo: 'Respostas do bot no seu número',
  whatsappRespostasVazias:
    'Nenhuma resposta ainda. Mande uma mensagem do seu WhatsApp para a empresa e ela aparece aqui para você avaliar.',
  whatsappRespostaQuando: (quando) => `Enviada em ${quando}`,
  criarCasoDaResposta: 'Criar caso de teste com esta resposta',
  criarCasoAjuda: 'Abre o formulário já preenchido. Nada é salvo até você confirmar.',
});
