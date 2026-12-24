/**
 * @file Catálogo de textos da aba "Testes salvos" (S2-A16): lista de testes, formulário, resultado
 * e aviso de custo. Os estados dizem o que fazer a seguir.
 */
export const TEXTOS_TESTES = Object.freeze({
  descricao:
    'Salve perguntas de clientes e o que o bot deve responder, e rode todas de uma vez. Nada vai ao cliente nem ao CRM; só gasta IA.',
  soDono: 'Só o proprietário da conta cria e roda os testes do bot.',
  carregando: 'Carregando os testes…',
  erroCarregarTitulo: 'Não foi possível carregar os testes',

  casosTitulo: 'Seus testes',
  contadorDeCasos: (usados, limite) => `${usados} de ${limite} testes`,
  novoCaso: 'Novo teste',
  editar: 'Editar',
  apagar: 'Excluir',
  acoesDoCaso: (titulo) => `Ações do teste ${titulo}`,
  apagarTitulo: 'Excluir este teste?',
  apagarDescricao: (titulo) =>
    `O teste “${titulo}” sai da lista e deixa de rodar. Isto não pode ser desfeito.`,
  apagarConfirmar: 'Excluir teste',
  apagando: 'Excluindo…',
  inativo: 'Não roda',
  ativarCaso: (titulo) => `Rodar o teste ${titulo}`,
  casoApagado: 'Teste excluído.',
  casoSalvo: 'Teste salvo.',
  vazioTitulo: 'Nenhum teste seu ainda',
  vazioTexto: 'Comece por uma dúvida que seus clientes sempre fazem, como o preço de um serviço.',
  vazioAcao: 'Criar o primeiro teste',
  limiteAtingido: (limite) =>
    `Você chegou ao limite de ${limite} testes. Exclua um que não usa mais para criar outro.`,
  resumoDoEsperado: Object.freeze({
    contem: (frases) => `Deve conter: ${frases.map((frase) => `“${frase}”`).join(', ')}`,
    naoContem: (frases) => `Não pode conter: ${frases.map((frase) => `“${frase}”`).join(', ')}`,
    ferramentasDeve: (nomes) => `Deve usar: ${nomes.join(', ')}`,
    ferramentasNaoDeve: (nomes) => `Não pode usar: ${nomes.join(', ')}`,
    transbordarSim: 'Deve passar para a equipe',
    transbordarNao: 'Não deve passar para a equipe',
  }),

  formTituloNovo: 'Novo teste',
  formTituloEditar: 'Editar teste',
  campoTitulo: 'Nome do teste',
  campoTituloAjuda: 'Um nome curto, como “Preço do corte”.',
  conversaTitulo: 'Conversa',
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
  campoNaoContemAjuda: 'Uma frase por linha. Se alguma aparecer, o teste falha.',
  maisOpcoes: 'Mais opções: o que o bot deve ou não fazer',
  acoesAjuda: 'Escolha só o que importa para este teste.',
  acaoIndiferente: 'Tanto faz',
  acaoDeve: 'Deve usar',
  acaoNaoPode: 'Não pode usar',
  semFerramentas: 'Nenhuma ação disponível para o bot ainda.',
  campoTransbordo: 'Passar para a equipe',
  transbordoIndiferente: 'Tanto faz',
  transbordoSim: 'Deve passar para a equipe',
  transbordoNao: 'Não deve passar para a equipe',
  campoAtivo: 'Rodar junto com os outros',
  salvar: 'Salvar teste',
  salvando: 'Salvando…',
  cancelar: 'Cancelar',
  fechar: 'Fechar',

  erroSemTitulo: (minimo) => `Dê um nome com pelo menos ${minimo} letras.`,
  erroTituloLongo: (maximo) => `Use um nome com até ${maximo} caracteres.`,
  erroMensagemVazia: 'Escreva a mensagem ou remova a linha.',
  erroMensagemLonga: (maximo) => `Use até ${maximo} caracteres nesta mensagem.`,
  erroUltimaDoCliente: 'A última mensagem precisa ser do cliente.',
  erroSemMensagem: 'Escreva ao menos a mensagem do cliente.',
  erroSemCriterio:
    'Diga o que a resposta deve ou não conter, se deve passar para a equipe ou o que o bot deve usar.',
  erroFrases: (maximo) => `Use no máximo ${maximo} frases, uma por linha.`,
  erroFraseLonga: (maximo) => `Cada frase pode ter até ${maximo} caracteres.`,
  conflitoDeVersao:
    'Este teste foi alterado por outra pessoa. Feche e abra de novo para ver a versão atual.',
  tituloRepetido: 'Já existe um teste com este nome. Use outro.',

  rodar: 'Rodar testes',
  rodando: 'Rodando os testes…',
  calculandoCusto: 'Calculando o custo…',
  rodandoAviso: (total) =>
    `Rodando ${total} ${total === 1 ? 'teste' : 'testes'}. Pode levar alguns minutos; você pode sair desta tela e voltar.`,
  semCasosAtivos: 'Crie ou ligue ao menos um teste para rodar.',
  estimativa: (casos, minimo, maximo) =>
    minimo === maximo
      ? `Vão ser ${casos} ${casos === 1 ? 'teste' : 'testes'} e ${minimo} ${minimo === 1 ? 'chamada' : 'chamadas'} à IA.`
      : `Vão ser ${casos} ${casos === 1 ? 'teste' : 'testes'}, de ${minimo} a ${maximo} chamadas à IA (testes que usam uma rotina gastam mais).`,
  custo: (minimo, maximo) =>
    minimo === maximo
      ? `Custo estimado: ${minimo}.`
      : `Custo estimado: de ${minimo} a ${maximo}, pela média das suas últimas chamadas.`,
  custoDesconhecido:
    'Ainda não há uso de IA para estimar o valor: o custo aparece em Resultados › Custos depois.',
  limiteDiario: (limite) => `Você pode rodar os testes até ${limite} vezes por dia.`,
  confirmarRodar: 'Entendi o custo, rodar',
  confirmarRodarTitulo: 'Rodar os testes gasta IA',
  cancelarRodar: 'Agora não',

  resultadoTitulo: 'Último resultado',
  semExecucao: 'Você ainda não rodou os testes. Rode para ver quais passam e quais falham.',
  resumo: (aprovados, reprovados, total) =>
    `${aprovados} de ${total} passaram${reprovados > 0 ? `, ${reprovados} falharam` : ''}`,
  resumoVazio: 'Nenhum teste rodou.',
  aprovado: 'Passou',
  reprovado: 'Falhou',
  esperado: 'Esperado',
  obtido: 'Obtido',
  respostaDoBot: 'Resposta do bot',
  semResposta: 'O bot não respondeu: passou a conversa para a equipe.',
  custoReal: (valor) => `Custo medido: ${valor}.`,
  executadaPor: (nome, quando) => `Rodada por ${nome ?? 'alguém da equipe'} em ${quando}.`,
  interrompida: Object.freeze({
    sem_ia:
      'Os testes pararam: a IA está desligada ou o limite do mês acabou. Veja em Resultados › Custos.',
    erro: 'Os testes pararam por um erro. Rode de novo; se repetir, fale com o suporte.',
    travada: 'A vez anterior não terminou. Rode de novo.',
  }),
  criterios: Object.freeze({
    deve_conter: 'Deve conter',
    nao_pode_conter: 'Não pode conter',
    deve_pedir_ferramenta: 'Deve usar',
    nao_pode_pedir_ferramenta: 'Não pode usar',
    transbordo: 'Passar para a equipe',
    nao_rodou: 'Não rodou',
  }),

  casosQueBloqueiamTitulo: 'O que falhou',
  semMotivo: 'Veja o esperado e o obtido no último resultado.',
  comoCorrigirReprovados:
    'Como corrigir: compare o esperado com o que o bot respondeu, ajuste o texto sobre a empresa, as rotinas ou o que o bot pode fazer e rode os testes de novo.',
  emAndamento: 'Os testes já estão rodando. Espere terminar.',
  limiteDoDia: 'Você chegou ao limite de testes de hoje. Tente de novo amanhã.',

  ouroTitulo: 'Testes prontos do sistema',
  ouroDescricao:
    'Situações em que bots costumam errar. Se um destes testes falhar, o bot não pode ser ligado até você corrigir.',
  ouroSelo: 'Do sistema',
  ouroCabecalho: (ligados, total) => `${ligados} de ${total} ligados`,
  ouroAtivarCaso: (titulo) => `Rodar o teste ${titulo}`,
  ouroDesligarTitulo: (titulo) => `Desligar o teste “${titulo}”?`,
  ouroDesligarDescricao: (porQue) =>
    `${porQue} Desligado, ele deixa de impedir que o bot seja ligado. Faça isso só se a sua regra é diferente.`,
  ouroDesligarConfirmar: 'Desligar teste',
  ouroDesligando: 'Desligando…',
  ouroSalvo: (titulo, ligado) =>
    ligado ? `Teste “${titulo}” ligado.` : `Teste “${titulo}” desligado.`,
  ouroFalhou: 'Não foi possível salvar o teste. Tente de novo.',

  avaliacoesTitulo: 'Aprovação das respostas',
  avaliacoesVazias:
    'nenhuma avaliada ainda. Marque cada resposta como boa ou ruim aqui ou na Conversa de teste.',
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
  criarCasoDaResposta: 'Criar teste com esta resposta',
  criarCasoAjuda: 'Abre o formulário já preenchido. Nada é salvo até você confirmar.',
});
