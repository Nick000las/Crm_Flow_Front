/**
 * @file Definições declarativas de tutoriais interativos (Driver.js) por tela e helpers puros
 * para resolução por rota e filtragem de elementos visíveis no DOM.
 */

const SHELL_STEPS = Object.freeze([
  {
    element: '[data-tour="shell-rail"]',
    popover: {
      title: 'Módulos e páginas',
      description:
        'Todos os módulos e suas páginas ficam aqui, sempre visíveis: um clique leva a qualquer tela. Recolha o menu pelo ícone ao lado do logotipo para ganhar espaço.',
      side: 'right',
      align: 'start',
    },
  },
  {
    element: '[data-tour="shell-command-palette"]',
    popover: {
      title: 'Busca rápida e comandos',
      description:
        'Clique aqui ou pressione Ctrl+K (⌘K no Mac) para saltar para qualquer tela, trocar o tema ou abrir o tutorial sem tirar as mãos do teclado.',
      side: 'right',
      align: 'center',
    },
  },
  {
    element: '[data-tour="shell-account-menu"]',
    popover: {
      title: 'Sua conta e preferências',
      description:
        'Acesse configurações de segurança, alterne entre tema Claro, Escuro ou Sistema, consulte atalhos de teclado ou encerre sua sessão.',
      side: 'top',
      align: 'start',
    },
  },
]);

/**
 * Mapa de tutoriais por tela do Matiz.
 * Passos cujo seletor não exista ou esteja oculto (ex.: permissão, flag ou viewport mobile)
 * são ignorados automaticamente em `resolveVisibleTourSteps`.
 */
export const TOURS = Object.freeze({
  dashboard: {
    id: 'dashboard',
    title: 'Início do Matiz',
    steps: [
      {
        popover: {
          title: 'Bem-vindo ao Matiz',
          description:
            'Este guia rápido mostra onde encontrar seus módulos, atalhos e preferências. Você pode reabrir o tutorial de qualquer tela sempre que precisar.',
        },
      },
      ...SHELL_STEPS,
      {
        element: '[data-tour="dashboard-modules"]',
        popover: {
          title: 'Ações rápidas',
          description:
            'Os atalhos para o que você mais faz no dia a dia, como cadastrar um lead. Logo abaixo ficam os quadros recentes e todos os quadros que você pode abrir.',
          side: 'bottom',
          align: 'end',
        },
      },
    ],
  },

  'kanban-gallery': {
    id: 'kanban-gallery',
    title: 'Quadros',
    steps: [
      {
        popover: {
          title: 'Seus quadros e funis',
          description:
            'Nesta tela você visualiza todos os quadros Kanban e funis comerciais liberados para a sua equipe.',
        },
      },
      {
        element: '[data-tour="kanban-gallery-search"]',
        popover: {
          title: 'Buscar e atualizar quadros',
          description:
            'Filtre quadros pelo nome ou clique em Atualizar para sincronizar novas liberações de acesso.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="kanban-gallery-grid"]',
        popover: {
          title: 'Abrir um quadro',
          description:
            'Clique em qualquer cartão para entrar no quadro. Quadros nativos organizam tarefas da equipe; funis comerciais acompanham negócios do CRM.',
          side: 'top',
          align: 'start',
        },
      },
      {
        element: '[data-tour="kanban-gallery-manage"]',
        popover: {
          title: 'Criar um quadro',
          description:
            'Crie um quadro a partir de um modelo de colunas. Para mudar nome e equipe ou excluir, use o menu “⋯” do cartão.',
          side: 'bottom',
          align: 'end',
        },
      },
    ],
  },

  'kanban-board': {
    id: 'kanban-board',
    title: 'Quadro Kanban',
    steps: [
      {
        popover: {
          title: 'Operação do quadro Kanban',
          description:
            'Organize tarefas por etapa com atualização em tempo real. Veja os principais recursos disponíveis nesta tela.',
        },
      },
      {
        element: '[data-tour="kanban-board-actions"]',
        popover: {
          title: 'Ferramentas do quadro',
          description:
            'Crie cards a partir de modelos, abra as métricas de fluxo ou crie colunas. Em “Mais” ficam os cards arquivados e os avisos por e-mail.',
          side: 'bottom',
          align: 'end',
        },
      },
      {
        element: '[data-tour="kanban-board-filters"]',
        popover: {
          title: 'Busca, filtros rápidos e salvos',
          description:
            'Filtre por texto, prioridade, responsável ou prazo. Você também pode salvar combinações pessoais de filtros neste navegador.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="kanban-board-bulk"]',
        popover: {
          title: 'Ações em lote',
          description:
            'Ative a seleção múltipla para mover, atribuir responsável, adicionar etiquetas ou arquivar até 100 cards de uma só vez.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="kanban-board-columns"]',
        popover: {
          title: 'Colunas e cards',
          description:
            'Arraste cards entre colunas (ou use os controles do próprio card), clique em um card para abrir detalhes, checklist, comentários e anexos, ou adicione novos cards na base da coluna.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'crm-leads': {
    id: 'crm-leads',
    title: 'Central de Leads do CRM',
    steps: [
      {
        popover: {
          title: 'Gestão de Leads',
          description:
            'Visualize, filtre, segmente e edite sua base comercial sem sair da lista. Vamos passar pelos controles principais.',
        },
      },
      {
        element: '[data-tour="crm-leads-actions"]',
        popover: {
          title: 'Criar e exportar leads',
          description:
            'Cadastre um novo lead manualmente ou exporte a base respeitando os filtros e colunas ativos na tela.',
          side: 'bottom',
          align: 'end',
        },
      },
      {
        element: '[data-tour="crm-leads-status-tabs"]',
        popover: {
          title: 'Situação dos leads',
          description:
            'Alterne entre leads Ativos, Arquivados e Lixeira para consultar registros antigos ou restaurar itens.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="crm-leads-toolbar"]',
        popover: {
          title: 'Busca, filtros, visões e colunas',
          description:
            'Pesquise por texto (atalho "/"), monte filtros combinados por campo, salve visões recorrentes e escolha quais colunas aparecem na tabela.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="crm-leads-content"]',
        popover: {
          title: 'Lista e ficha lateral',
          description:
            'Clique em qualquer lead para abrir a ficha lateral com dados, negócios, atividades e histórico. Marque várias linhas para editar em massa ou mesclar duplicados.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'crm-pipeline': {
    id: 'crm-pipeline',
    title: 'Funil comercial',
    steps: [
      {
        popover: {
          title: 'Quadro do funil comercial',
          description:
            'Acompanhe cada negócio por etapa do funil. Alterações feitas aqui atualizam o CRM em tempo real.',
        },
      },
      {
        element: '[data-tour="crm-pipeline-actions"]',
        popover: {
          title: 'Quadro, Lista e editar estrutura',
          description:
            'Alterne entre Quadro e Lista de negócios, recarregue os dados ou, se for gestor, use o lápis ao lado do seletor de funil para editar etapas, cartão, automações e acesso.',
          side: 'bottom',
          align: 'end',
        },
      },
      {
        element: '[data-tour="crm-pipeline-filters"]',
        popover: {
          title: 'Filtros, visões e ordenação',
          description:
            'Use a mesma busca e visões salvas da lista de leads e ordene os cards dentro de cada coluna por valor, atualização ou outro campo.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="crm-pipeline-board"]',
        popover: {
          title: 'Movimentação entre etapas',
          description:
            'Arraste os cards ou use “Mover para…”. Se a etapa exigir campos obrigatórios, um formulário rápido aparece automaticamente. Clique no card para abrir a ficha do lead.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'crm-negocios-lista': {
    id: 'crm-negocios-lista',
    title: 'Lista de negócios',
    steps: [
      {
        popover: {
          title: 'Negócios em lista',
          description:
            'Todos os negócios do funil escolhido em uma tabela, com a pessoa, a etapa, o valor, o responsável e o status. Use o seletor de funil no topo para trocar de funil.',
        },
      },
      {
        element: '[data-tour="crm-negocios-visao"]',
        popover: {
          title: 'Quadro ou Lista',
          description:
            'Volte ao quadro quando quiser arrastar os cards entre etapas. A busca e o funil continuam os mesmos.',
          side: 'bottom',
          align: 'end',
        },
      },
      {
        element: '[data-tour="crm-negocios-filtros"]',
        popover: {
          title: 'Busca e filtros',
          description:
            'Busque pelo negócio ou pela pessoa e filtre por etapa, status e responsável. O link da tela guarda os filtros.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="crm-negocios-tabela"]',
        popover: {
          title: 'Ordenar e abrir',
          description:
            'Clique no título de uma coluna para ordenar e em um negócio para abrir a ficha da pessoa.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'funil-editor': {
    id: 'funil-editor',
    title: 'Editor de funil',
    steps: [
      {
        popover: {
          title: 'Editor de funil',
          description:
            'Abra o editor pelo lápis ao lado do seletor de funil no quadro ou em Configurações, Funis. Para criar outro funil, use Novo funil em Configurações, Funis: escolha um modelo, confirme o nome e crie. O editor do novo funil abre sozinho.',
        },
      },
      {
        element: '[data-tour="funil-editor-abas"]',
        popover: {
          title: 'Quatro abas',
          description:
            'Etapas, Cartão, Automações e Acesso ficam no mesmo painel. Quem não é gestor vê tudo em somente leitura.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="funil-editor-etapas"]',
        popover: {
          title: 'Etapas do funil',
          description:
            'Clique no nome para renomear, arraste pelo puxador para reordenar e use Desativar para tirar uma etapa de uso. Cada alteração é salva na hora. Se a etapa tiver negócios, o editor mostra quantos são e oferece Mover negócios para… antes de desativar, para ninguém ficar sem etapa.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="funil-editor-inserir"]',
        popover: {
          title: 'Adicionar etapa',
          description:
            'Use o botão + entre as etapas para inserir uma nova na posição que quiser: digite o nome e confirme.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="funil-editor-finais"]',
        popover: {
          title: 'Ganho e Perdido ficam no fim',
          description:
            'Ganho e Perdido são fixas: ficam sempre no fim do funil, não saem do lugar nem são desativadas, mas você pode renomeá-las.',
          side: 'top',
          align: 'start',
        },
      },
      {
        element: '[data-tour="funil-editor-aba-acesso"]',
        popover: {
          title: 'Acesso ao funil',
          description:
            'Na aba Acesso a gestão define se os operadores enxergam este funil. Donos e gestores sempre enxergam.',
          side: 'bottom',
          align: 'start',
        },
      },
    ],
  },

  'crm-forecast': {
    id: 'crm-forecast',
    title: 'Previsão de vendas',
    steps: [
      {
        popover: {
          title: 'Previsão e Assertividade',
          description:
            'Acompanhe a receita esperada por mês, identifique gargalos fora do prazo e avalie a precisão histórica da previsão.',
        },
      },
      {
        element: '[data-tour="crm-forecast-tabs"]',
        popover: {
          title: 'Previsão e Assertividade',
          description:
            'Na aba Previsão você acompanha o realizado, o ponderado e o melhor caso. Na aba Assertividade (gestão), compara o previsto no início do mês com o que realmente fechou.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="crm-forecast-filters"]',
        popover: {
          title: 'Recorte do período e filtros',
          description:
            'Ajuste o intervalo de meses, filtre por funil ou responsável e escolha como agrupar o detalhamento abaixo.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="crm-forecast-chart"]',
        popover: {
          title: 'Gráfico interativo',
          description:
            'Clique em qualquer mês do gráfico para abrir logo abaixo a lista exata de negócios que compõem aquele número.',
          side: 'top',
          align: 'start',
        },
      },
      {
        element: '[data-tour="crm-forecast-blocks"]',
        popover: {
          title: 'Alertas fora da previsão mensal',
          description:
            'Clique em blocos como negócios sem data ou atrasados para inspecionar e atualizar datas previstas em lote.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'crm-import': {
    id: 'crm-import',
    title: 'Importação de leads',
    steps: [
      {
        popover: {
          title: 'Importar leads por planilha',
          description:
            'Traga contatos em lote de um arquivo .xlsx com validação prévia. Nenhum registro é gravado antes da sua confirmação.',
        },
      },
      {
        element: '[data-tour="crm-import-steps"]',
        popover: {
          title: 'Fluxo em 4 etapas',
          description:
            '1. Envie o arquivo · 2. Relacione colunas aos campos do CRM · 3. Revise avisos e duplicidades · 4. Acompanhe o processamento em segundo plano.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="crm-import-stage"]',
        popover: {
          title: 'Área da etapa atual',
          description:
            'Siga as orientações deste painel. Depois de confirmar, você pode até recarregar a página sem perder o acompanhamento do lote.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'crm-settings': {
    id: 'crm-settings',
    title: 'Configurações do CRM',
    steps: [
      {
        popover: {
          title: 'Personalização do CRM',
          description:
            'Configure a estrutura de campos, funis, automações, governança e formulários públicos da sua empresa.',
        },
      },
      {
        element: '[data-tour="crm-settings-nav"]',
        popover: {
          title: 'Categorias de configuração',
          description:
            'As seções são organizadas por tema: Estrutura, Funil e automação, Governança e dados e Captação. Cada usuário vê apenas o que tem permissão para editar.',
          side: 'right',
          align: 'start',
        },
      },
      {
        element: '[data-tour="crm-settings-content"]',
        popover: {
          title: 'Painel da seção ativa',
          description:
            'Edite os parâmetros da área escolhida ao lado. Alterações estruturais refletem imediatamente na ficha de leads, filtros e quadros.',
          side: 'left',
          align: 'start',
        },
      },
    ],
  },

  'account-settings': {
    id: 'account-settings',
    title: 'Minha conta',
    steps: [
      {
        popover: {
          title: 'Configurações da sua conta',
          description:
            'Confira seus dados, proteja seu login com verificação em duas etapas e personalize a aparência do Matiz neste dispositivo.',
        },
      },
      {
        element: '[data-tour="settings-account"]',
        popover: {
          title: 'Dados da conta',
          description:
            'Confira seu nome, e-mail de acesso e papel atribuído dentro da empresa atual.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="settings-mfa"]',
        popover: {
          title: 'Verificação em duas etapas',
          description:
            'Ative o código de 6 dígitos por e-mail para proteger seu acesso. Para desativar, sua senha será solicitada por segurança.',
          side: 'top',
          align: 'start',
        },
      },
      {
        element: '[data-tour="settings-appearance"]',
        popover: {
          title: 'Tema da interface',
          description:
            'Escolha entre modo Claro, Escuro ou seguir automaticamente a configuração do sistema operacional.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'admin-tenants': {
    id: 'admin-tenants',
    title: 'Administração de empresas',
    steps: [
      {
        popover: {
          title: 'Painel Master da Plataforma',
          description:
            'Gerencie todas as empresas cadastradas no Matiz, seus módulos contratados e status operacional.',
        },
      },
      {
        element: '[data-tour="admin-tenants-new"]',
        popover: {
          title: 'Cadastrar nova empresa',
          description:
            'Crie uma nova empresa definindo nome, subdomínio, usuário dono inicial e módulos contratados.',
          side: 'bottom',
          align: 'end',
        },
      },
      {
        element: '[data-tour="admin-tenants-filters"]',
        popover: {
          title: 'Buscar e filtrar empresas',
          description:
            'Encontre rapidamente uma empresa por nome ou subdomínio e filtre por status (ativas, suspensas ou canceladas).',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="admin-tenants-table"]',
        popover: {
          title: 'Abrir detalhes da empresa',
          description:
            'Clique em qualquer linha da tabela para editar dados cadastrais, alterar status, ativar módulos e gerenciar feature flags.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'admin-tenant-detail': {
    id: 'admin-tenant-detail',
    title: 'Detalhes da empresa',
    steps: [
      {
        popover: {
          title: 'Gestão da empresa',
          description:
            'Cada bloco abaixo salva suas alterações de forma independente, mantendo o controle granular da empresa.',
        },
      },
      {
        element: '[data-tour="admin-tenant-identity"]',
        popover: {
          title: 'Identidade e status',
          description:
            'Atualize nome/identidade da conta e controle se a empresa está ativa, suspensa ou cancelada.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="admin-tenant-modules"]',
        popover: {
          title: 'Módulos e recursos (feature flags)',
          description:
            'Habilite ou desabilite módulos contratados e recursos específicos (como Previsão de vendas, Formulários, LGPD e Arquivo) para esta empresa.',
          side: 'top',
          align: 'start',
        },
      },
      {
        element: '[data-tour="admin-tenant-danger"]',
        popover: {
          title: 'Exclusão permanente',
          description:
            'A exclusão remove a conta e todos os dados associados e exige a digitação exata do subdomínio para evitar erros.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'admin-storage': {
    id: 'admin-storage',
    title: 'Armazenamento da plataforma',
    steps: [
      {
        popover: {
          title: 'Monitoramento de armazenamento',
          description:
            'Acompanhe o uso total de arquivos frente à cota da plataforma e identifique rapidamente quais empresas concentram maior volume.',
        },
      },
      {
        element: '[data-tour="admin-nav"]',
        popover: {
          title: 'Navegação da área master',
          description:
            'Alterne entre a gestão de Empresas, o monitoramento de Armazenamento e o Uso de IA a qualquer momento.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="admin-storage-summary"]',
        popover: {
          title: 'Uso agregado e alertas de cota',
          description:
            'Veja o percentual ocupado, o volume total frente à cota da plataforma e avisos automáticos a partir de 80% e 100% de uso.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="admin-storage-table"]',
        popover: {
          title: 'Consumo por empresa',
          description:
            'As empresas aparecem ordenadas do maior para o menor consumo. Clique em qualquer linha para abrir os detalhes da empresa.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'admin-ai-usage': {
    id: 'admin-ai-usage',
    title: 'Uso de IA da plataforma',
    steps: [
      {
        popover: {
          title: 'Controle de consumo e tetos de IA',
          description:
            'Acompanhe o gasto mensal de inteligência artificial de cada empresa e ajuste o teto em reais para controlar o bloqueio automático.',
        },
      },
      {
        element: '[data-tour="admin-nav"]',
        popover: {
          title: 'Navegação da área master',
          description:
            'Alterne entre Empresas, Armazenamento e Uso de IA sem sair do painel administrativo.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="admin-ai-usage-filter"]',
        popover: {
          title: 'Competência mensal',
          description:
            'Selecione o mês desejado para consultar o consumo acumulado e o percentual em relação ao teto daquele período.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="admin-ai-usage-table"]',
        popover: {
          title: 'Consumo e edição de limite por empresa',
          description:
            'Veja o gasto, o limite configurado, o estado de permissão da IA e clique em “Definir limite” ou “Alterar limite” para ajustar o teto da empresa.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'atendimento-canais': {
    id: 'atendimento-canais',
    title: 'Números de WhatsApp',
    steps: [
      {
        popover: {
          title: 'Números do atendimento',
          description:
            'Conecte os números do WhatsApp Business da sua empresa e controle quando cada um está ativo.',
        },
      },
      {
        element: '[data-tour="atendimento-canais-new"]',
        popover: {
          title: 'Conectar número',
          description:
            'Informe nome, Phone Number ID, número de exibição, WABA ID e token de acesso da Meta.',
          side: 'bottom',
          align: 'end',
        },
      },
      {
        element: '[data-tour="atendimento-canais-table"]',
        popover: {
          title: 'Estado e ações por número',
          description:
            'Acompanhe o estado de cada número (ativo, inativo ou erro) e ative, desative ou edite quando precisar.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'atendimento-inbox': {
    id: 'atendimento-inbox',
    title: 'Conversas do atendimento',
    steps: [
      {
        popover: {
          title: 'Conversas do WhatsApp',
          description:
            'Acompanhe as conversas chegando e sendo atendidas pela equipe. A lista atualiza sozinha, sem recarregar a tela.',
        },
      },
      {
        element: '[data-tour="atendimento-inbox-lista"]',
        popover: {
          title: 'Lista de conversas',
          description:
            'Filtre as conversas e clique em uma delas para abri-la ao lado. Role a lista para carregar as mais antigas.',
          side: 'right',
          align: 'start',
        },
      },
      {
        element: '[data-tour="atendimento-inbox-conversa"]',
        popover: {
          title: 'Conversa aberta',
          description:
            'Leia as mensagens e acompanhe o atendimento. Responder e transferir ficam com o dono e o operador; o perfil MASTER acompanha somente leitura.',
          side: 'left',
          align: 'start',
        },
      },
      {
        element: '[data-tour="atendimento-inbox-avisos"]',
        popover: {
          title: 'Avisos e atalhos',
          description:
            'Ligue as notificações e o som de mensagem nova. Os atalhos de teclado abrem também com Ctrl+/ (⌘/ no Mac).',
          side: 'bottom',
          align: 'end',
        },
      },
    ],
  },

  'atendimento-templates': {
    id: 'atendimento-templates',
    title: 'Mensagens aprovadas',
    steps: [
      {
        popover: {
          title: 'Mensagens aprovadas pela Meta',
          description:
            'São modelos que a Meta precisa aprovar. Use-os para falar com o cliente fora da janela de 24 horas do WhatsApp.',
        },
      },
      {
        element: '[data-tour="atendimento-templates-new"]',
        popover: {
          title: 'Criar mensagem',
          description:
            'Informe número, nome, categoria e texto, confira a prévia e envie para aprovação da Meta.',
          side: 'bottom',
          align: 'end',
        },
      },
      {
        element: '[data-tour="atendimento-templates-tabela"]',
        popover: {
          title: 'Status e ações',
          description:
            'Veja o status de cada mensagem e o motivo informado pela Meta, quando houver. No menu da linha, envie para aprovação, edite ou exclua.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'atendimento-configuracoes': {
    id: 'atendimento-configuracoes',
    title: 'Configurações do atendimento',
    steps: [
      {
        popover: {
          title: 'Como o bot atende',
          description:
            'Ajuste o bot, a equipe e o WhatsApp em um lugar só. Cada tela mostra o que o seu perfil pode alterar.',
        },
      },
      {
        element: '[data-tour="atendimento-config-nav"]',
        popover: {
          title: 'Seções',
          description:
            'São seis grupos: ligar o bot, o que ele sabe, como ele age, testar, equipe e WhatsApp. No celular, escolha a seção no seletor.',
          side: 'right',
          align: 'start',
        },
      },
      {
        element: '[data-tour="atendimento-config-conteudo"]',
        popover: {
          title: 'Painel da seção',
          description:
            'Chaves salvam na hora. Ao mudar um texto ou número, a barra “Alterações não salvas” aparece no fim da tela com Descartar e Salvar.',
          side: 'left',
          align: 'start',
        },
      },
      {
        element: '[data-tour="atendimento-config-espera"]',
        popover: {
          title: 'Espera para juntar mensagens',
          description:
            'Defina quantos segundos o bot espera depois da última mensagem do cliente, para responder de uma vez só a quem escreve em partes.',
          side: 'top',
          align: 'start',
        },
      },
      {
        element: '[data-tour="atendimento-config-promessas"]',
        popover: {
          title: 'O que o bot não pode prometer',
          description:
            'Cadastre o que o bot não pode prometer e salve a lista. As regras padrão aparecem só para consulta.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'atendimento-uso-ia': {
    id: 'atendimento-uso-ia',
    title: 'Custos do atendimento',
    steps: [
      {
        popover: {
          title: 'Quanto custa o atendimento',
          description:
            'Consulte quanto a IA do atendimento consumiu no mês, compare com o limite configurado para a empresa e acompanhe o detalhamento por modelo.',
        },
      },
      {
        element: '[data-tour="atendimento-ia-filter"]',
        popover: {
          title: 'Escolher o mês',
          description:
            'Troque a competência para consultar meses anteriores ou acompanhar o gasto do mês atual.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="atendimento-ia-summary"]',
        popover: {
          title: 'Resumo e barra de limite',
          description:
            'Veja o total gasto no período, o limite mensal definido e alertas automáticos quando o consumo atinge 80% ou 100%.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="atendimento-ia-models"]',
        popover: {
          title: 'Detalhes técnicos',
          description: 'Abra para ver chamadas, tokens e custo de cada modelo de IA no mês.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },
});

/**
 * Resolve o tutorial correspondente à rota atual (`pathname` + `search`).
 *
 * @param {string} pathname
 * @param {string} [search]
 */
export function resolveTourForRoute(pathname = '', search = '') {
  const path = String(pathname || '/').replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search || '');

  if (path === '/dashboard') {
    return TOURS.dashboard;
  }

  if (
    params.get('editar') === 'funil' &&
    (path === '/crm/negocios' ||
      path.startsWith('/crm/negocios/') ||
      path === '/crm/configuracoes/pipelines')
  ) {
    return TOURS['funil-editor'];
  }

  if (path === '/crm/negocios' || path.startsWith('/crm/negocios/')) {
    return params.get('visao') === 'lista' ? TOURS['crm-negocios-lista'] : TOURS['crm-pipeline'];
  }

  if (path === '/kanban') {
    return params.get('quadro') ? TOURS['kanban-board'] : TOURS['kanban-gallery'];
  }

  if (path === '/crm/forecast' || path.startsWith('/crm/forecast/')) {
    return TOURS['crm-forecast'];
  }

  if (path === '/crm/importar') {
    return TOURS['crm-import'];
  }

  if (path === '/crm/configuracoes' || path.startsWith('/crm/configuracoes/')) {
    return TOURS['crm-settings'];
  }

  if (path === '/crm' || path.startsWith('/crm/leads')) {
    return TOURS['crm-leads'];
  }

  if (path === '/atendimento/configuracoes/canais' || path === '/atendimento') {
    return TOURS['atendimento-canais'];
  }

  if (path === '/atendimento/uso-ia') {
    return TOURS['atendimento-uso-ia'];
  }

  if (path === '/atendimento/inbox' || path.startsWith('/atendimento/inbox/')) {
    return TOURS['atendimento-inbox'];
  }

  if (path === '/atendimento/templates') {
    return TOURS['atendimento-templates'];
  }

  if (path === '/atendimento/configuracoes' || path.startsWith('/atendimento/configuracoes/')) {
    return TOURS['atendimento-configuracoes'];
  }

  if (path === '/configuracoes') {
    return TOURS['account-settings'];
  }

  if (path === '/admin/armazenamento') {
    return TOURS['admin-storage'];
  }

  if (path === '/admin/uso-ia') {
    return TOURS['admin-ai-usage'];
  }

  if (path.startsWith('/admin/tenants/') && path !== '/admin/tenants') {
    return TOURS['admin-tenant-detail'];
  }

  if (path === '/admin' || path === '/admin/tenants') {
    return TOURS['admin-tenants'];
  }

  return TOURS.dashboard;
}

/**
 * Verifica se um elemento do DOM está efetivamente visível para ser destacado pelo Driver.js.
 *
 * @param {Element | null | undefined} element
 * @param {Window | undefined} [win]
 */
export function isTourElementVisible(element, win = globalThis.window) {
  if (!element) {
    return false;
  }

  if (
    typeof element.closest === 'function' &&
    element.closest('[hidden], [inert], [aria-hidden="true"]')
  ) {
    return false;
  }

  if (win && typeof win.getComputedStyle === 'function') {
    const style = win.getComputedStyle(element);

    if (style.display === 'none' || style.visibility === 'hidden') {
      return false;
    }
  }

  if (typeof element.getClientRects === 'function') {
    const rects = element.getClientRects();

    // Em navegadores reais, elementos ocultos por ancestral `display: none` têm 0 rects.
    if (rects.length === 0) {
      return false;
    }
  }

  return true;
}

/**
 * Filtra os passos do tutorial mantendo passos introdutórios (sem `element`) e apenas
 * passos cujos seletores estejam presentes e visíveis no DOM atual.
 *
 * @param {{ steps: Array<{ element?: string, popover: object }> } | null} tour
 * @param {Document | undefined} [doc]
 * @param {Window | undefined} [win]
 */
export function resolveVisibleTourSteps(tour, doc = globalThis.document, win = globalThis.window) {
  if (!tour?.steps?.length) {
    return [];
  }

  return tour.steps.filter((step) => {
    if (!step.element) {
      return true;
    }

    if (typeof step.element !== 'string' || !doc || typeof doc.querySelector !== 'function') {
      return false;
    }

    const match = doc.querySelector(step.element);

    return isTourElementVisible(match, win);
  });
}

/**
 * Monta a configuração padronizada do Driver.js em português, respeitando movimento reduzido.
 *
 * @param {Array<object>} steps
 * @param {{ reducedMotion?: boolean }} [options]
 */
export function createDriverOptions(steps, { reducedMotion = false } = {}) {
  return {
    steps,
    animate: !reducedMotion,
    smoothScroll: !reducedMotion,
    allowClose: true,
    allowKeyboardControl: true,
    overlayClickBehavior: 'close',
    overlayOpacity: 0.62,
    stagePadding: 8,
    stageRadius: 12,
    popoverClass: 'flow-tour-popover',
    popoverOffset: 12,
    showProgress: steps.length > 1,
    progressText: '{{current}} de {{total}}',
    nextBtnText: 'Próximo',
    prevBtnText: 'Anterior',
    doneBtnText: 'Concluir',
    closeBtnLabel: 'Fechar tutorial',
    skipMissingElement: true,
  };
}
