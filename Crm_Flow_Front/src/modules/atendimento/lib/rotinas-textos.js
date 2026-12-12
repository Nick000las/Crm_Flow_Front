/**
 * @file Catálogo de textos da seção Rotinas das Configurações do Atendimento (S2-A02): linguagem do
 * dono, sem termos técnicos, com mensagens de erro que dizem o que fazer.
 */
export const TEXTOS_ROTINAS = Object.freeze({
  titulo: 'Rotinas do bot',
  descricao:
    'Uma rotina ensina o bot a conduzir um assunto do começo ao fim, do seu jeito. Escreva em linguagem comum.',
  comoFunciona:
    'O bot vê só o nome e o "quando usar" das rotinas ativas. Quando a conversa pede uma delas, ele recebe o passo a passo completo. O que você escreve orienta o bot, mas nunca muda as regras de segurança: no piloto, toda resposta continua esperando a sua aprovação.',
  carregando: 'Carregando as rotinas…',
  soDono: 'Só o proprietário da conta cria e altera as rotinas do bot.',
  novaRotina: 'Nova rotina',
  contagem: (total, limite, ativas, limiteAtivas) =>
    `${total} de ${limite} rotinas · ${ativas} de ${limiteAtivas} ativas`,
  erroCarregarTitulo: 'Não foi possível carregar as rotinas',
  erroCarregarAjuda: 'Suas rotinas continuam salvas. Tente de novo em instantes.',
  tentarDeNovo: 'Tentar de novo',

  vazioTitulo: 'Você ainda não tem rotinas',
  vazioDescricao:
    'Ensine o bot a conduzir um assunto, como um orçamento. Comece por um exemplo pronto e ajuste do seu jeito. A rotina nasce desativada: você só liga quando estiver satisfeito.',
  exemploRotulo: 'Exemplo pronto',
  usarExemplo: 'Usar este exemplo',
  comecarDoZero: 'Começar do zero',

  ativa: 'Ativa',
  desativada: 'Desativada',
  versao: (numero) => `versão ${numero}`,
  quandoUsarRotulo: 'Quando usar:',
  semFerramentas: 'Só conversa, sem ferramentas',
  ferramentasDaRotina: (nomes) => `Ferramentas: ${nomes}`,
  acoesDaRotina: (titulo) => `Ações da rotina ${titulo}`,
  alternarAtiva: (titulo) => `Rotina ${titulo} ativa`,
  editar: 'Editar',
  apagar: 'Apagar',
  historico: 'Histórico',
  historicoDaRotina: (aberto, titulo) =>
    `${aberto ? 'Fechar histórico' : 'Histórico'} da rotina ${titulo}`,
  ativadaAviso: (titulo) => `Rotina "${titulo}" ativada. O bot já pode usá-la.`,
  desativadaAviso: (titulo) => `Rotina "${titulo}" desativada. O bot deixa de usá-la.`,
  desfazer: 'Desfazer',
  desfeitoAviso: (titulo) => `Pronto, a rotina "${titulo}" voltou ao que era.`,
  apagarTitulo: 'Apagar esta rotina?',
  apagarDescricao: (titulo) =>
    `A rotina "${titulo}" será apagada e o bot deixa de usá-la. Isso não tem como desfazer. Se só quer pausar, desative a rotina em vez de apagar.`,
  apagarConfirmar: 'Apagar rotina',
  apagarCancelar: 'Cancelar',
  apagando: 'Apagando…',
  apagadaAviso: (titulo) => `Rotina "${titulo}" apagada.`,

  historicoTitulo: (titulo) => `Histórico da rotina ${titulo}`,
  historicoCarregando: 'Carregando o histórico…',
  historicoVazio: 'Ainda não há registros para esta rotina.',
  historicoErro: 'Não foi possível carregar o histórico.',
  acaoDoHistorico: Object.freeze({
    criada: 'Criada',
    editada: 'Editada',
    ativada: 'Ativada',
    desativada: 'Desativada',
  }),
  historicoLinha: (versao, acao, por, quando) =>
    `Versão ${versao} · ${acao}${por ? ` por ${por}` : ''} em ${quando}`,

  assistenteTituloNova: 'Nova rotina',
  assistenteTituloEditar: 'Editar rotina',
  voltarParaLista: 'Voltar para a lista',
  passosRotulo: 'Passos do assistente',
  passoAtual: (numero, total) => `Passo ${numero} de ${total}`,
  nomesDosPassos: Object.freeze([
    'Nome e quando usar',
    'Passo a passo',
    'Ferramentas',
    'Revisar e salvar',
  ]),
  voltar: 'Voltar',
  continuar: 'Continuar',
  salvar: 'Salvar rotina',
  salvando: 'Salvando…',
  descartarTitulo: 'Descartar esta rotina?',
  salvaNova: (titulo) =>
    `Rotina "${titulo}" salva. Ela está desativada: ative na lista quando quiser que o bot a use.`,
  salvaEditada: (titulo) => `Rotina "${titulo}" atualizada.`,
  nascerDesativada:
    'Toda rotina nova nasce desativada. Você liga depois, na lista, quando estiver satisfeito.',
  exemploAplicado:
    'Exemplo preenchido. Leia, ajuste o que quiser e siga os passos. Nada vale até você salvar e ativar.',

  titulo1Rotulo: 'Nome da rotina',
  titulo1Ajuda: 'Um nome curto que só você vai ver. Ex.: Orçamento de transplante.',
  quandoUsarRotulo2: 'Quando o bot deve usar esta rotina',
  quandoUsarAjuda:
    'Diga em uma frase quando a conversa pede esta rotina. Ex.: Quando o cliente pedir orçamento ou preço de transplante.',
  passosRotuloCampo: 'Passo a passo',
  passosAjuda:
    'Escreva o que o bot deve fazer, em ordem, como explicaria a um atendente novo. Ex.: 1. Pergunte o nome. 2. Pergunte o perfil. 3. Pergunte o prazo. 4. Só no fim, sugira a próxima ação.',
  opcoesAvancadas: 'Opções avançadas',
  opcoesAvancadasAjuda: 'Quando a rotina termina e o que acontece depois.',
  quandoTerminaRotulo: 'Quando a rotina termina (opcional)',
  quandoTerminaAjuda: 'Ex.: Quando tiver nome, perfil e prazo do cliente.',
  aoTerminarRotulo: 'Ao terminar',
  aoTerminar: Object.freeze({
    voltar_ao_fluxo: 'Volta ao atendimento normal',
    transbordar: 'Passa para uma pessoa da equipe',
  }),
  contador: (usados, limite) => `${usados} de ${limite} caracteres`,
  contadorMinimo: (usados, minimo) => `${usados} (mínimo ${minimo})`,

  ferramentasTitulo: 'O que o bot pode fazer nesta rotina',
  ferramentasIntro:
    'Marque as ferramentas que esta rotina pode usar. A rotina nunca dá ao bot mais permissão do que você liberou em cada ferramenta: ela só pode pedir mais cuidado, nunca menos.',
  ferramentasPiloto:
    'No piloto, todas as ações do bot passam pela sua aprovação, mesmo as marcadas como "Faz sozinho".',
  ferramentasVazioTitulo: 'Ainda não há ferramentas para o bot usar',
  ferramentasVazioDescricao:
    'Por enquanto, a rotina funciona só com conversa: o bot segue o passo a passo e responde. Quando novas ferramentas chegarem, elas aparecem aqui e você pode editar a rotina para liberá-las.',
  ferramentasErro: 'Não foi possível carregar as ferramentas.',
  autonomiaDaRotina: 'Nesta rotina',
  autonomiaLiberada: (rotulo) => `Você liberou: ${rotulo}`,
  autonomiaNaPratica: (rotulo) => `Na prática: ${rotulo}`,
  ferramentaBloqueada:
    'Esta ferramenta está em "Nunca faz". A rotina pode listá-la, mas o bot só a usa depois que você liberar.',
  ferramentaSumiu: (nome) =>
    `A ferramenta "${nome}" não existe mais. Tire-a da lista para poder salvar.`,
  tirarFerramenta: (nome) => `Tirar ${nome} da rotina`,
  autonomias: Object.freeze({
    desligado: 'Nunca faz',
    sombra: 'Pede minha aprovação',
    autonomo: 'Faz sozinho',
  }),
  limiteFerramentas: (limite) => `Uma rotina aceita até ${limite} ferramentas.`,

  revisarTitulo: 'Revise antes de salvar',
  revisarIntro: 'É isto que o bot recebe. Confira se está do seu jeito. Nada vale até você salvar.',
  previaCarregando: 'Montando a prévia do que o bot recebe…',
  previaErro: 'Não foi possível montar a prévia. Seu texto continua aqui.',
  previaListaTitulo: 'O que o bot vê em toda mensagem',
  previaListaAjuda:
    'Só esta linha curta entra em todas as conversas, quando a rotina estiver ativa.',
  previaDetalheTitulo: 'O que o bot recebe quando a conversa pede esta rotina',
  previaDetalheAjuda: 'O passo a passo completo só entra quando o bot decide usar esta rotina.',
  tokens: (quantidade) => `Cerca de ${quantidade} tokens`,
  atualizarPrevia: 'Atualizar prévia',
  ferramentasDaPrevia: 'Ferramentas e autonomia na prática',
  ferramentaIndisponivel: 'Ainda não roda: libere a ferramenta nas configurações do bot.',

  erroNoPasso: (passo) => `Corrija o que está marcado no passo ${passo}.`,
  erroSalvarGeral: 'Não foi possível salvar a rotina. Seu texto continua aqui.',
  erroEstadoDaRotina: 'Não foi possível mudar a rotina.',
  versaoDesatualizada:
    'Outra pessoa salvou esta rotina antes de você. Volte para a lista, abra a rotina de novo e refaça a sua mudança.',
  verVersaoAtual: 'Voltar para a lista e recarregar',
  tituloRepetido: 'Já existe uma rotina com este nome. Escolha outro nome para diferenciar.',
  limiteDeRotinas: (limite) =>
    `Você chegou a ${limite} rotinas. Apague uma que não usa para criar outra.`,
  limiteDeAtivas: (limite) => `Já há ${limite} rotinas ativas. Desative uma para ativar esta.`,

  erroTituloObrigatorio: (minimo) =>
    `Dê um nome à rotina, com pelo menos ${minimo} caracteres. Ex.: Orçamento de transplante.`,
  erroTituloLongo: (limite) => `Use um nome mais curto, com até ${limite} caracteres.`,
  erroQuandoUsarCurto: (minimo) =>
    `Diga quando o bot deve usar esta rotina, com pelo menos ${minimo} caracteres. Ex.: Quando o cliente pedir orçamento.`,
  erroQuandoUsarLongo: (limite) =>
    `Resuma em até ${limite} caracteres. Os detalhes vão no passo a passo.`,
  erroPassosCurto: (minimo) =>
    `Escreva o passo a passo com pelo menos ${minimo} caracteres. Ex.: 1. Pergunte o nome. 2. Pergunte o prazo.`,
  erroPassosLongo: (limite) =>
    `O passo a passo passou de ${limite} caracteres. Encurte o texto ou divida em duas rotinas.`,
  erroQuandoTerminaLongo: (limite) => `Resuma em até ${limite} caracteres.`,
  erroFerramentasMuitas: (limite) =>
    `Uma rotina aceita até ${limite} ferramentas. Tire algumas da lista.`,
  erroAoTerminar: 'Escolha o que acontece quando a rotina termina.',
});

/** Exemplo pronto do estado vazio: preenche o assistente; a rotina nasce desativada. */
export const EXEMPLO_DE_ROTINA = Object.freeze({
  titulo: 'Orçamento de transplante',
  quandoUsar: 'Quando o cliente pedir orçamento ou preço de transplante capilar',
  passos:
    '1. Pergunte o nome do cliente.\n2. Pergunte o perfil: o que ele busca e há quanto tempo sente o problema.\n3. Pergunte o prazo em que pretende fazer o procedimento.\n4. Só depois de ter nome, perfil e prazo, sugira a próxima ação, como agendar uma avaliação.',
  quandoTermina: 'Quando tiver nome, perfil e prazo do cliente',
  aoTerminar: 'voltar_ao_fluxo',
});
