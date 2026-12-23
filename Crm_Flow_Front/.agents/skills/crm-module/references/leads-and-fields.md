# CRM — Leads, Campos Dinâmicos, Regras e Governança

Referência detalhada dos subdomínios de cadastro, configuração e governança de leads em
`src/modules/crm/`.

## Catálogo de campos, listas e layout

- **Campos (`/crm/leads/fields`):** uma única consulta alimenta a lista; cada área filtra com
  `camposDoContexto` (`create_form`/`detail`/`table`/`filter`). Configurações › Campos usa
  `/crm/configuracoes/campos*` (matriz, nome, ordem) e `/crm/field-definitions` (personalizados).
  Ordem por `@dnd-kit` via `components/ordenavel/` (+ ↑/↓).
- **Listas do tenant (`crm.listas`):** status, origem, motivo de perda e tags vêm de `/fields`
  (`opcoes` = ativas, `opcoesLista` = todas). Resolva sempre via `lib/opcoes.js` (`opcaoDoCampo`,
  `opcoesDoSeletor`, `opcoesDoFiltro`). Cor é marcador em `OpcaoBadge` (contraste em
  `src/lib/contraste.js`).
- **Layout do lead (`crm.layout`):** `GET /crm/layout` → `efetivo` (padrão + override do usuário)
  via `useLayoutEfetivo()`; `null` mantém comportamento padrão. Título usa `tituloDoLead` e
  formatação usa `textoDoValor` (`lib/layout.js`).
- **Primeiro nome (`primeiroNome`):** vazio volta ao derivado de Nome (diff envia `null`). Dicas em
  `AJUDA_POR_CHAVE` (`lib/form-lead.js`).
- **Tipos M11:** `cpf`, `cnpj` (alfanumérico) e `cep` trafegam **sem máscara** — mascarar no input
  (`mascarar*`) e na leitura (`formatar*`, sempre por **tipo**, nunca por chave). Inclui `hora`
  (`HH:MM`), `usuario` (`useUsuarios`), `intervalo_datas` (`{ de, ate }`, filtro `entre` por
  sobreposição) e `endereco` (`PARTES_ENDERECO`, só partes preenchidas). Conversões em
  `paraValorDeForm`/`paraValorDeApi` (`lib/form-lead.js`).

## Operações sobre leads

- **Arquivo e lixeira (`crm.arquivo`):** `situacao` (`ativos`/`arquivados`/`lixeira`) é filtro fixo
  na URL (`?situacao=`) e em views, nunca vira chip. Sem a flag, `situacaoDaBusca` força `ativos`.
  Lead na lixeira retorna `404` no detalhe: linha não abre, apenas restaura.
- **Sem responsável:** `semResponsavel: true` no `FiltroAplicado`. Junto com `usuarioResponsavelId`
  dá `400`; no construtor é a opção `RESPONSAVEL_NENHUM` do select “Responsável”.
- **Atividades e histórico (`crm.atividades`, `crm.timeline`):** abas Dados · Atividades · Histórico
  em `lead-abas.jsx` (só a aba aberta busca). Keys `atividades(id)` e `historico(id)` ficam fora de
  `lead(id)`. Concluir/reabrir atividade recarrega o lead (`ultima_interacao_em`); editar/arquivar
  recarrega o histórico. Tipos de atividade vêm de `tipo_atividade` (`useListas`); timeline usa
  `lib/historico.js` e chips de categoria (`GET /crm/historico/categorias`).
- **Duplicidade e mesclagem (`crm.duplicidade`):** checagem ao sair de e-mail/telefone/CNPJ/CPF
  (`POST /crm/leads/duplicados`) e tratamento de `409 DUPLICATE_WARNING`/`DUPLICATE_BLOCKED` em
  `DuplicadosDialog` (`ignorarDuplicados` no reenvio). Mesclar (DONO/MASTER): via menu “⋯” ou 2
  leads marcados; comparação em `lib/mesclagem.js`. `LeadSheet` monta com `key={leadId}`.
- **Edição em massa (`crm.massa`):** seleção em `useSelecaoLeads` até `BULK.MAX_IDS` (200; sem a
  flag, limite 2 para mesclar). `PATCH /crm/leads/bulk` via `alteracoesDoForm` (`lib/massa.js`,
  checkbox explícito por alteração). Resposta `200` por item: falhas permanecem marcadas. Com a
  flag, exportação libera `.xlsx`/`.csv` e colunas Responsável/Criado em.
- **Exportação (Negócio M5):** pessoas, oportunidades e tarefas em `/exportar`
  (`components/exportacao/`, `lib/exportacao.js`). As colunas de oportunidades e tarefas vêm de
  `GET /crm/export/colunas?tipo=` já recortadas para o usuário; filtros de etapa/situação só
  aparecem se a coluna vier. Quem vê o botão: `usePermissaoDeExportar()`, nunca o papel.
- **Versão do lead:** `PUT /crm/leads/:id` envia `expectedUpdatedAt`. Em `409`, `details.atual`
  permite “Carregar versão atual” remontando o form por contador (nunca por `updated_at`).

## Regras, automações e governança

- **Regras de campo (`crm.regras`):** `lib/regras.js` espelha `avaliarRegras` do backend (ambos
  rodam `lib/regras.casos.json`). Reavaliado a cada render (`avaliarNoForm` → `camposComRegras`);
  ocultar campo não limpa o valor. O `400` do backend é a autoridade final.
- **Lead esfriando (`crm.inatividade`):** backend envia `esfriando_desde`; front apenas exibe
  `SeloEsfriando` (`lib/inatividade.js`). Filtro `esfriando: true`; view do sistema “Esfriando”
  (`sistema: true`) não pode ser excluída. Em Configurações › Inatividade, os dias são **por
  pipeline** (`?pipeline=` na URL, `?pipelineId=` na API; `pipelineDaConsulta`, `erroDoPipeline`,
  query keys `inatividade(pipelineId)` sob `inatividades()`). No editor de status do pipeline, com
  a flag, a coluna “Esfria após” grava `staleDays` no blur via `PUT …/status/:id` (vazio = `null`,
  invalidando `inatividades()`); fechar categoria (aberto → ganho/perdido) envia `staleDays: null`
  apenas quando a flag está ativa (`comStaleDaysDaCategoria`).
- **Enriquecimento CNPJ (`crm.cnpj`):** com `config.ativo`, `LupaCnpj` aparece sob campos `cnpj`
  editáveis e apenas preenche o formulário (usuário decide salvar). Dados extras da Receita ficam em
  somente leitura (`dadosParaLeitura`). Modo automático aparece no histórico (`enriquecido`, autor
  “Sistema”).
- **Distribuição automática (`crm.distribuicao`):** rascunho em `lib/distribuicao.js` salvo por PUT
  completo (ordem = prioridade). Form monta com `key={chaveDaConfig(config)}` **sem os grupos**,
  para criar grupo não descartar o rascunho. Erros `400 regras.<n>.*` voltam via `errosDoPut`. Com
  distribuição ativa, responsável vazio na criação exibe “Automático”.
- **Permissão por campo (`crm.permissoes` / `crm.assistente`) e Campo sensível:** a matriz aparece
  quando `algumaFeature` inclui `crm.permissoes` ou `crm.assistente` e renderiza apenas as colunas
  de `papeis` (`OPERADOR`, `BOT`). Para `OPERADOR`, campos ocultos nem vêm em `/fields` e campos
  `view` são removidos do payload por `podeEditarCampo` e travados no `CampoForm`. Na coluna do
  Assistente (`BOT`), células nascem `hidden` (`ACESSO_PADRAO_DO_PAPEL`), todo campo é configurável
  (`campoTravado` ignora `podeRestringir`) e a regra de e-mail/telefone não se aplica; `403
FEATURE_NOT_ENABLED` no PUT recarrega a matriz. Filtros com campo oculto caem em
  `chavesForaDosCampos` com ação “Tirar este filtro”. Alterar `sensivel` invalida `permissoes()` e
  `formulariosElegiveis()`.
- **Assistente (`crm.assistente`):** usuário técnico de papel `BOT` (`ROLES.BOT`) sem login.
  Configurações › Assistente (`components/config-assistente/`, `lib/assistente.js`, DONO/MASTER)
  habilita ações `liberaveis` via PUT parcial (`acoesQueMudaram`; `400 acoes.<acao>` volta à linha
  via `errosDasAcoes`) e exibe `proibidas` somente leitura. Autoria identificada por
  `autor.papel === 'BOT'` (`ehAssistente`, nunca por nome) renderiza `MarcaAssistente` no histórico
  e nas atividades; `GET /crm/usuarios` já omite o Assistente.
- **Pontuação (`crm.score`):** PUT e “Recalcular agora” acompanham progresso em polling de 1 s
  (`useConfigScore({ acompanhar })`); form monta sem `recalculo` na `key`. `SeloScore` usa
  `faixaDoScore`; `leadScore` calculado é travado (`motivoTravado`), removido do payload, da
  mesclagem e do preview de importação. Condições compartilhadas com distribuição em
  `lib/condicoes.js` e `components/lista-condicoes.jsx`.
- **LGPD (`crm.lgpd`):** campos `somenteLeitura` saem do payload; `optOutMarketing` usa
  `CampoOptOut` ("Não receber marketing"). Lead com `anonimizado_em` exibe `SeloAnonimizado`, bloqueia edição/mesclagem.
  `AnonimizarLeadDialog` exige digitar o nome (`lib/lgpd.js`). Na importação com base legal
  obrigatória sem coluna mapeada, o mapeamento exige `baseLegalLote`.
- **Lembretes de tarefa por e-mail (Negócio M6.2, sem flag própria; seção atrás de
  `crm.atividades`):** Configurações › Lembretes (`components/config-lembretes/`, `lib/lembretes.js`,
  `api/lembretes.api.js`, `hooks/use-lembretes.js`): e-mail para respostas + até 3 regras por tipo
  de tarefa (tipos de `GET /crm/atividades/tipos`). Ativar sem e-mail para respostas → `400` em
  `ativo`. Opt-out de e-mail (`optOutEmail` no payload, `email_opt_out_at` no lead) aparece **sempre**
  no form como "Não receber e-mails", segue o `acesso` do campo `optOutEmailEm`
  (`acessoDoOptOutEmail`) e é separado do de marketing. Na mesclagem, os dois opt-outs não têm
  escolha (`ladoFixo`: a data mais antiga). Cada tarefa com data expande "Lembretes"
  (`EnviosDoLembrete`, key `enviosDaAtividade` sob `atividades(id)`); o sino
  `crm.lembrete_falhou` abre `/crm/leads/:id?atividade=` (`PARAM_ATIVIDADE`, descartado por
  `useNavegacaoLeads`). Descadastro público em `/lembretes/descadastro?token=`
  (`descadastro-lembretes-page.jsx`, `no-referrer` + `noindex`).
- **Lembretes por WhatsApp (Negócio M6.3):** a regra tem `canal` (`email` | `whatsapp`, fixo na
  edição; o limite de 3 por tipo soma os dois). WhatsApp leva `templateId` + `variaveis` (posição →
  `opcoes.valoresDeVariavel`), nunca `assunto`/`texto` (e vice-versa: o outro canal dá `400`).
  `opcoes.templates` só vem para a gestão; posição em `posicoesComCampo` é opcional. O dialog usa
  `campos-do-email.jsx` / `campos-do-whatsapp.jsx` (prévia via `previaDoTemplate`). Reativar com
  template que não serve → `400` em `templateId`/`variaveis` (`TEMPLATE_NAO_SERVE`). O histórico
  usa `staleTime: 0` (o `enviado` pode virar `falhou` em até 1 h). O WhatsApp só respeita o opt-out
  de **marketing**; o de e-mail só bloqueia e-mail — os textos dos dois campos dizem isso.
- **E-mail do lead (Negócio M6.4, `crm.email`):** `lib/emails.js`, `api/emails.api.js`,
  `hooks/use-emails.js`, `components/emails/`. Aba E-mails na ficha, triagem em
  `/crm/emails/triagem` (só DONO, `foraDoSuporte`) e Configurações › E-mail (`config-email/`).
  O conteúdo vem de fora: sempre texto puro, sem virar link. O `POST` responde `201` também quando
  o envio falha: leia o `estado`. A `chave` nasce com a janela; sem resposta do back, repita com a
  mesma chave **e o mesmo conteúdo** (os campos travam, pois o back devolveria o e-mail antigo);
  depois de `falhou`, use outra. A resposta vai sempre para o e-mail do lead, mesmo com
  `outroRemetente`. O link do anexo é pedido no clique e não se guarda. A lista relê sozinha
  enquanto há `enviando` ou anexo sem `motivo`. `403 FORBIDDEN` = o papel não vê o campo e-mail. O
  sino abre `/crm/leads/:id?email=` (`PARAM_EMAIL`, descartado como o `?atividade=`).
- **Assistente de configuração (Negócio M8.2):** campo "Descreva o que você quer" nos Lembretes
  (`assistente-card.jsx`, `use-assistente-configuracao.js`, `lib/assistente-configuracao.js`; não
  confundir com `config-assistente/`, o bot). Só DONO fora do suporte e com o alvo em
  `GET /assistente/alvos`. A conversa vive na seção e vai inteira a cada turno (até 20 mensagens);
  a fala só entra no histórico quando o back responde. Confirmar usa `salvar` com
  `{ ...dados, textoOriginal }`; "Ajustar" abre o `RegraDialog` com `sugestao`, e `regra` continua
  a original (base do diff). `textoOriginal` só vai quando a regra veio do assistente.
