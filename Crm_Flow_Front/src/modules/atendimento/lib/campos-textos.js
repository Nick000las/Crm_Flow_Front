/**
 * @file Catálogo de textos da seção "Campos coletados" das Configurações do Atendimento (CFG-05).
 */
export const TEXTOS_CAMPOS = Object.freeze({
  titulo: 'O que o bot coleta',
  descricao:
    'Marque os dados que o bot deve pedir na conversa e grave no CRM. Só aparecem os campos que o Assistente pode editar.',
  obrigatoriedade: (rotulo) => `Obrigatoriedade de ${rotulo}`,
  obrigatorio: 'Obrigatório',
  opcional: 'Opcional',
  sensivel: 'Sensível',
  resumo: (total, obrigatorios) => `${total} marcados, ${obrigatorios} obrigatórios`,
  acimaDoLimite: (limite) => `Marque até ${limite} campos.`,
  salvar: 'Salvar',
  salvando: 'Salvando…',
  descartar: 'Descartar',
  alteracoesNaoSalvas: 'Você tem alterações não salvas',
  semAlteracoes: 'Nenhuma alteração pendente',
  salvo: 'Campos salvos. O bot já usa a lista na próxima resposta.',
  soDono: 'Só o proprietário da conta escolhe os campos que o bot coleta.',
  carregando: 'Carregando os campos…',
  semAcaoDeEditar:
    'O Assistente não tem a ação "Editar pessoas". Enquanto ela não for liberada, o bot não coleta nenhum campo.',
  liberarAcao: 'Liberar ações do Assistente',
  vazios: Object.freeze({
    assistente_desligado: Object.freeze({
      titulo: 'O Assistente do CRM está desligado',
      descricao:
        'Sem o Assistente, o bot não grava dados no CRM. Fale com o suporte para ativá-lo.',
    }),
    crm_indisponivel: Object.freeze({
      titulo: 'CRM indisponível',
      descricao: 'A coleta de campos precisa do módulo CRM ativo na sua conta.',
    }),
    nenhum_liberado: Object.freeze({
      titulo: 'Nenhum campo liberado ao Assistente',
      descricao:
        'Em Permissões por campo, no CRM, libere a edição dos campos que o bot pode preencher.',
    }),
  }),
  liberarCampos: 'Abrir permissões por campo',
});
