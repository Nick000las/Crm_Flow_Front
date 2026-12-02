# Análise de Usabilidade — Módulos CRM e Kanban

> Auditoria baseada em inspeção direta do código-fonte de `src/modules/crm/`, `src/modules/kanban/` e `src/modules/shell/` (navegação compartilhada). Todos os apontamentos abaixo referenciam arquivos, linhas e comportamentos reais da interface atual.

---

## Sumário Executivo

O produto oferece uma base funcional ampla e bem estruturada (campos dinâmicos, regras, permissões por campo, forecast, formulários públicos, tempo real e automações no Kanban). Contudo, do ponto de vista de quem opera o sistema no dia a dia (**gestores/donos**, **vendedores/operadores**, **leitores**, **usuários mobile** e **clientes finais nos formulários públicos**), existem **4 bugs críticos de UX ativos** e **dificuldades estruturais de usabilidade** que aumentam a curva de aprendizado, geram perda de trabalho ou fazem recursos parecerem quebrados.

### Resumo por Severidade

| Escopo                                      | Crítica / Alta |  Média | Baixa |  Total |
| ------------------------------------------- | -------------: | -----: | ----: | -----: |
| Integração CRM × Kanban e Navegação         |              3 |      2 |     0 |      5 |
| CRM — Operação Diária (Leads, Ficha, Funil) |              4 |      9 |     1 |     14 |
| CRM — Configurações (14 subseções)          |              2 |      4 |     1 |      7 |
| CRM — Importação, Forecast e Formulários    |              3 |      7 |     3 |     13 |
| Kanban Nativo (Galeria, Gestão, Quadro)     |              9 |      7 |     4 |     20 |
| **Total mapeado**                           |         **21** | **29** | **9** | **59** |

### Top 8 Problemas de Maior Impacto Imediato (Prioridade 0)

1. **Mensagem dizendo que o link de formulário público "não abre nada"** (`src/modules/crm/components/formularios-da-pessoa/envio-do-link.jsx:155-157`) — faz o vendedor acreditar que a funcionalidade está em construção/quebrada.
2. **Botão "Duplicar" do card no Kanban salva como modelo em vez de duplicar** (`src/modules/kanban/components/card-editor.jsx:317` + `src/modules/kanban/pages/kanban-page.jsx:395-407,1035`) — passa o objeto `card` inteiro no lugar do booleano `false`.
3. **Retomada/reconfirmação de importação quebrada no Passo 4** (`src/modules/crm/components/importacao-processar.jsx:128` + `src/modules/crm/hooks/use-importacao.js:39`) — envia `string` em vez de `{ jobId, acoes }`, disparando `POST /crm/import/undefined/confirm`.
4. **Falha temporária de rede no Formulário Público apaga todas as respostas do cliente** (`src/modules/crm/pages/formulario-publico-page.jsx:109-120,265-286`) — desmonta o formulário em qualquer erro não-400.
5. **Botão "Seguir" no card do Kanban fica visualmente travado ou apaga o rascunho** (`src/modules/kanban/pages/kanban-page.jsx:1030,1036-1045` + `src/modules/kanban/components/card-editor.jsx:106,142`).
6. **Arraste (drag-and-drop) no Kanban nativo para de funcionar silenciosamente com qualquer filtro ativo** (`src/modules/kanban/pages/kanban-page.jsx:548,813,821,974`) — sem aviso ao usuário.
7. **Troca de subseção, aba ou pipeline nas Configurações do CRM descarta rascunhos sem avisar** (`src/modules/crm/pages/configuracoes-page.jsx:92-135`, `secao-layout.jsx:137-147`, `secao-inatividade.jsx:309-338`).
8. **Dois sistemas concorrentes de vínculo Card × Lead no Kanban**, sendo um deles pedindo UUID manual de 36 caracteres (`src/modules/kanban/components/card-extensions.jsx:82-148` vs `card-vinculo.jsx:115-143`).

---

## 1. Dificuldades Transversais (CRM × Kanban e Navegação)

### 1.1 [Alta] Funil comercial (Pipelines) mora no módulo Kanban, mas é configurado no módulo CRM

- **Onde ocorre:** `src/lib/modules-registry.js:73-131`, `src/modules/kanban/components/available-board-card.jsx:14-50`, `src/modules/kanban/pages/boards-management-page.jsx:58`, `src/modules/crm/pages/quadro-page.jsx:207-215`.
- **O que acontece na prática:** O menu do módulo **CRM** exibe apenas _Leads_, _Forecast_, _Importar_ e _Configurações_ — não existe atalho para os quadros de pipeline dentro do CRM. Para ver o funil de vendas, o vendedor precisa ir ao módulo **Kanban** (`/kanban`), onde os pipelines aparecem misturados aos quadros operacionais nativos com o mesmo botão `"Abrir quadro"`. Quando um gestor clica em `"Gerenciar quadros"` dentro do Kanban (`/kanban/quadros`), os pipelines simplesmente desaparecem da listagem (filtrados por `quadrosNativos(rows)`) sem nenhuma explicação de que precisam ser gerenciados em `CRM › Configurações › Pipelines`.
- **Impacto na usabilidade:** Quebra o modelo mental tanto do vendedor ("onde está meu funil no CRM?") quanto do gestor ("por que meu pipeline sumiu de Gerenciar quadros?").
- **Sugestão de melhoria:** Adicionar acesso direto aos pipelines no menu lateral do CRM (ou um link "Funil / Quadros comerciais"), diferenciar visualmente pipelines na galeria do Kanban (ex.: subtítulo `"Gerenciado em CRM · Pipelines"`) e exibir nota com link em `/kanban/quadros`.

### 1.2 [Alta] Dois "Kanbans" com regras e controles diferentes a partir da mesma galeria

- **Onde ocorre:** `src/modules/crm/pages/quadro-page.jsx:122-182,310-321` vs `src/modules/kanban/pages/kanban-page.jsx:548,813-821,974`.
- **O que acontece na prática:** Clicando em `"Abrir quadro"` na galeria (`/kanban`), o usuário pode cair no **Quadro Comercial** (`QuadroPage`, baseado em `@dnd-kit`) ou no **Quadro Nativo** (`KanbanPage`, baseado em HTML5 drag). Os comportamentos divergem em pontos críticos:
  - No comercial, o arraste funciona normalmente com filtros ativos; no nativo, o arraste é bloqueado silenciosamente.
  - No comercial, clicar no card abre a ficha lateral do lead; no nativo, clicar no corpo do card não faz nada (só o título é clicável).
  - No comercial, mover card tem menu explícito `"Mover para…"` no topo do card; no nativo, a movimentação alternativa fica escondida em uma gaveta atrás do ícone `SlidersHorizontal` (28px).
  - No comercial, há ordenação no servidor e somatório de valor por coluna; no nativo, há ações em lote, relatório e arquivo.
- **Impacto na usabilidade:** O cliente percebe os dois como "quadros do Kanban", mas precisa reaprender atalhos e regras dependendo do card que abriu.
- **Sugestão de melhoria:** Padronizar os padrões básicos de interação (clique no card, menu explícito de mover no mobile/teclado, feedback visual de filtros e consistência visual do cabeçalho).

### 1.3 [Alta] Vínculo entre CRM e Kanban fragmentado e difícil de descobrir

- **Onde ocorre:** `src/modules/kanban/components/card-vinculo.jsx:115-143`, `src/modules/kanban/components/card-extensions.jsx:82-148`, `src/modules/crm/components/lead-abas.jsx:60-76`.
- **O que acontece na prática:**
  1. No editor de card do Kanban existem **dois** campos distintos para ligar a um lead: `"Pessoa"` (na coluna direita, busca por nome, salva imediatamente fora do formulário e tem botão `"Remover vínculo"` em vermelho sem confirmação) e `"Lead do CRM (ID)"` (dentro de `"Opções avançadas"`, exige colar um UUID de 36 caracteres, clicar em `"Vincular lead"` e depois em `"Salvar card"`).
  2. Na ficha do lead no CRM (`LeadAbas`), a aba `"Projetos"` só aparece quando `projetos.length > 0` (`lead-abas.jsx:61,76`). Se o lead ainda não tiver cards ligados, a aba simplesmente não existe — o vendedor não descobre pelo CRM que pode acompanhar projetos vinculados ao cliente.
- **Impacto na usabilidade:** Nenhum usuário comum copia UUIDs; ter dois vínculos diferentes no mesmo modal causa confusão sobre qual deles aparece na ficha do lead.
- **Sugestão de melhoria:** Unificar o vínculo em um único componente com busca por nome (removendo o input manual de UUID quando o vínculo moderno estiver ativo), sinalizar `"Salvo automaticamente"` em `CardVinculo` e pedir confirmação ao desvincular.

### 1.4 [Média] Terminologia inconsistente entre telas ("Lead", "Pessoa", "Contato", "Card")

- **Onde ocorre:** `src/modules/crm/pages/leads-page.jsx:270`, `src/modules/crm/components/lead-cabecalho.jsx:35`, `src/modules/crm/components/quadro/novo-card-dialog.jsx:55,308-309`, `src/modules/crm/components/lead-form.jsx:89`, `src/modules/kanban/components/card-vinculo.jsx:115`.
- **O que acontece na prática:** O mesmo registro é chamado de **"Lead"** na lista e no botão `"Criar lead"`, **"Contato"** no subtítulo `"Preencha os dados do contato."`, **"Pessoa"** em `"Pessoa existente"` / `"Pessoa nova"` (no modal do funil e no `CardVinculo` do Kanban) e **"Card"** no aviso `"Card criado."` (mesmo quando o botão clicado dizia `"Criar lead"`).
- **Impacto na usabilidade:** Aumenta a carga cognitiva de usuários novos, especialmente em equipes comerciais menos técnicas.
- **Sugestão de melhoria:** Definir um glossário único na UI (ex.: usar consistentemente **Lead/Contato** para o cadastro e **Oportunidade** para o negócio no funil).

### 1.5 [Média] Exposição de jargão técnico e identificadores internos na interface

- **Onde ocorre:** `src/modules/crm/components/lead-detalhe.jsx:132-134`, `src/modules/crm/components/config-cnpj/secao-cnpj.jsx:235`, `config-duplicidade/secao-duplicidade.jsx:170`, `config-inatividade/secao-inatividade.jsx:271-274`, `config-lgpd/secao-lgpd.jsx:169-176`, `config-lgpd/pendencias-anonimizacao.jsx:102-104`, `config-campos/linha-campo.jsx:75`, `config-listas/linha-opcao.jsx:271`.
- **O que acontece na prática:** Telas voltadas ao cliente exibem nomes internos de permissão em caixa alta (`"Só DONO e MASTER alteram..."`), chaves técnicas de banco (`campo.chave`, `opcao.key`), UUID bruto no rodapé do detalhe do lead (`ID <uuid>`), códigos de erro técnico em `font-mono` (`"Erro técnico (código ...)"`) e anglicismos (`"view Esfriando"`, `"opt-out de marketing"`, `"sino"`).
- **Impacto na usabilidade:** Passa sensação de ferramenta técnica/interna e intimida usuários comerciais/administrativos.
- **Sugestão de melhoria:** Substituir `"DONO e MASTER"` por `"administradores"`, `"view"` por `"visão"`, `"opt-out"` por `"descadastro de marketing"`, ocultar chaves técnicas sob tooltip/detalhe avançado e traduzir códigos de erro para linguagem humana.

---

## 2. Módulo CRM — Operação Diária (Leads, Ficha e Quadro Comercial)

### 2.1 Lista de Leads, Busca, Filtros e Ações em Massa

#### [Alta] `ConstrutorFiltro` descarta rascunho silenciosamente ao clicar fora e "Limpar tudo" não aplica

- **Onde ocorre:** `src/modules/crm/components/construtor-filtro.jsx:57-64,147-154`.
- **O que acontece na prática:** Ao montar várias linhas de filtro dentro do Popover, qualquer clique acidental fora do Popover fecha o painel e descarta tudo (ao reabrir, `rascunhoDoFiltro(filtro, campos)` sobrescreve com o estado anterior). Além disso, o botão `"Limpar tudo"` (linha 148) limpa apenas o rascunho local sem chamar `onAplicar` — se o usuário clicar em `"Limpar tudo"` e fechar o Popover, os filtros antigos continuam aplicados.
- **Por que atrapalha:** Frustração recorrente ao montar filtros compostos e sensação de que `"Limpar tudo"` não funcionou.
- **Sugestão de melhoria:** Preservar o rascunho ou pedir confirmação/indicar alterações pendentes, e fazer `"Limpar tudo"` aplicar a limpeza (ou rotular como `"Limpar rascunho"` vs `"Remover todos os filtros"`).

#### [Média] Filtros mais usados (Status, Responsável) exigem muitos cliques

- **Onde ocorre:** `src/modules/crm/components/leads-toolbar.jsx:51-75`, `src/modules/crm/components/construtor-filtro.jsx:121-131`.
- **O que acontece na prática:** Na barra superior de Leads, não há filtros rápidos de 1 clique para Status ou Responsável. Filtrar por Status exige abrir `"Filtros"` → `"Adicionar filtro"` (que sempre insere `campos[0]`) → trocar o campo para Status → escolher operador → escolher valor → clicar em `"Aplicar"`.
- **Por que atrapalha:** Operação comercial diária consulta leads por etapa e por vendedor dezenas de vezes ao dia.
- **Sugestão de melhoria:** Disponibilizar pílulas/selects rápidos na toolbar (ex.: _"Meus leads"_, _"Status"_, _"Esfriando"_) sincronizados com o mesmo construtor de filtros.

#### [Média] Seleção de leads na tabela é zerada silenciosamente ao paginar ou filtrar, sem aviso de teto

- **Onde ocorre:** `src/modules/crm/hooks/use-selecao-leads.js:17-29`, `src/modules/crm/pages/leads-page.jsx:89-96`, `src/modules/crm/components/leads-table.jsx:270-277`.
- **O que acontece na prática:** Como `chaveDaConsulta` inclui `pagina` e `tamanho`, marcar leads na página 1 e avançar para a página 2 apaga silenciosamente toda a seleção. Além disso, ao atingir o limite máximo (`cheia`), os checkboxes restantes apenas ficam `disabled` sem explicar o motivo. Na aba `Lixeira`, o lead não pode ser aberto para conferência e a ação `"Anonimizar"` aparece apenas como ícone `ShieldOff` sem rótulo (`leads-table.jsx:331-337`).
- **Por que atrapalha:** Impede mesclar dois leads que estejam em páginas diferentes (a menos que o usuário filtre para juntá-los na mesma página) e gera confusão ao atingir o limite de seleção.
- **Sugestão de melhoria:** Exibir aviso na `BarraSelecao` quando o limite for atingido e ao perder seleção por troca de página (ou preservar seleção por ID dentro da mesma busca/filtro).

#### [Média] Menu `"Visões"` não destaca visão ativa, não permite atualizar e ignora situação no Quadro

- **Onde ocorre:** `src/modules/crm/components/views-menu.jsx:50-101`, `src/modules/crm/components/quadro/filtros-do-quadro.jsx:80-85`.
- **O que acontece na prática:** Ao aplicar uma visão salva, o botão continua exibindo apenas `"Visões"` (sem indicar qual está ativa). Não existe ação de "Atualizar visão" — para ajustar um filtro, o usuário precisa abrir o submenu oculto `"Excluir visão"`, apagar e criar de novo com o mesmo nome. No `QuadroPage`, aplicar uma visão salva na aba _Arquivados_ ou _Lixeira_ da lista descarta silenciosamente a situação (`situacao: SITUACOES_LEAD.ATIVOS`) sem avisar.
- **Por que atrapalha:** Difícil saber em qual recorte o usuário está trabalhando e trabalhoso manter visões salvas atualizadas.
- **Sugestão de melhoria:** Indicar a visão ativa no trigger, permitir sobrescrever/renomear e avisar quando uma visão da lista tiver filtros não aplicáveis ao quadro.

#### [Média] `EditarEmMassaDialog` limitado a 4 campos fixos e vocabulário pouco claro em Tags

- **Onde ocorre:** `src/modules/crm/components/editar-em-massa-dialog.jsx:190-260`.
- **O que acontece na prática:** Só permite alterar _Status_, _Origem_, _Responsável_ e _Tags_ (sem suporte a campos personalizados), e na seção de Tags os campos se chamam `"Somar"` e `"Tirar"` em vez de `"Adicionar tags"` e `"Remover tags"`.
- **Por que atrapalha:** Equipes com campos personalizados importantes (ex.: segmento, cidade, campanha) não conseguem atualizá-los em lote; `"Somar"` soa estranho para texto/tags.
- **Sugestão de melhoria:** Trocar `"Somar"`/`"Tirar"` por `"Adicionar"`/`"Remover"` e avaliar inclusão de campos personalizados de seleção/texto curto elegíveis.

#### [Média] `MesclarDialog`: ação irreversível sem etapa de confirmação final e busca restrita a 10 ativos

- **Onde ocorre:** `src/modules/crm/components/mesclagem/mesclar-dialog.jsx:35,41-47,238-261`.
- **O que acontece na prática:** O rodapé avisa em letra miúda (`text-xs`) que o lead secundário `"vai para a lixeira e não pode ser restaurado"`, mas o clique em `"Mesclar leads"` executa imediatamente sem confirmação destacada. Quando acionado pelo menu `"⋯"` de um único lead, `EscolherOutro` consulta apenas `SITUACOES_LEAD.ATIVOS` e limita a `RESULTADOS = 10` sem paginação (se houver 15 homônimos, 5 ficam inacessíveis; se o duplicado estiver arquivado, não aparece).
- **Por que atrapalha:** Risco alto de mesclar leads errados de forma irreversível e dificuldade para localizar duplicados em bases grandes ou arquivadas.
- **Sugestão de melhoria:** Adicionar destaque visual de irreversibilidade ou confirmação explícita antes de mesclar, ampliar/paginar resultados da busca e indicar que a busca considera apenas leads ativos.

---

### 2.2 Ficha do Lead, Formulário, Oportunidades e Atividades

#### [Alta] Separação artificial entre `"Editar oportunidade"` e `"Mudar status"` + 5 botões só de ícone

- **Onde ocorre:** `src/modules/crm/components/oportunidades/oportunidade-dialog.jsx:285-290`, `src/modules/crm/components/oportunidades/mudar-status-dialog.jsx:227-230`, `src/modules/crm/components/oportunidades/item-oportunidade.jsx:92-118`.
- **O que acontece na prática:** Na aba _Oportunidades_, cada item tem até 5 botões lado a lado **somente com ícones** (`ArrowRightLeft`, `Pencil`, `Archive`, `ArchiveRestore`, `Trash2`) sem rótulo visível. Se o vendedor clicar no lápis (`Editar`) para marcar a venda como ganha ou perdida, o campo Status não existe lá — aparece apenas o texto `"Para ganhar ou perder, use 'Mudar status'"`, obrigando fechar o modal e descobrir que o botão certo era o ícone de duas setas (`ArrowRightLeft`).
- **Por que atrapalha:** Ganhar/perder uma oportunidade é a ação mais importante de um CRM; escondê-la atrás de um ícone pouco óbvio e bloqueá-la na edição causa retrabalho constante.
- **Sugestão de melhoria:** Tornar `"Mudar status"` (ou atalhos _"Ganhar"_ / _"Perder"_) um botão com texto visível em cada oportunidade, agrupar ações secundárias (`Arquivar`, `Excluir`) em um menu `"⋯"` e adicionar proteção contra descarte acidental nos dialogs de oportunidade.

#### [Alta] Abertura de duplicado no `DuplicadosDialog` apaga rascunho do formulário e conflito não mostra diff

- **Onde ocorre:** `src/modules/crm/components/lead-sheet.jsx:149-154,239-249,272`, `src/modules/crm/components/duplicados-dialog.jsx:68-76`, `src/modules/crm/components/lead-form.jsx:49-84`.
- **O que acontece na prática:** Enquanto o alerta inline `ParecidosAoVivo` abre o lead parecido em nova aba (`target="_blank"`) para preservar o rascunho, o modal `DuplicadosDialog` (disparado no 409 ao salvar) chama `onAbrirLead(candidato.id)`, que navega na mesma aba e **remonta o `LeadSheet` com outra `key`**, descartando silenciosamente todos os dados que o vendedor tinha acabado de preencher. Da mesma forma, em conflito de concorrência (`maisNovo`), `"Carregar versão atual"` apaga o rascunho sem mostrar o que outra pessoa alterou.
- **Por que atrapalha:** Perda imediata de informações recém-coletadas em ligação/reunião ao conferir se o lead existente é realmente o mesmo contato.
- **Sugestão de melhoria:** Abrir o candidato do `DuplicadosDialog` em nova aba (ou exigir confirmação de descarte antes de navegar) e exibir um breve resumo dos campos divergentes no conflito de versão.

#### [Média] `LeadForm` achata todas as seções na edição, quebrando o layout visto na leitura

- **Onde ocorre:** `src/modules/crm/components/lead-detalhe.jsx:44-89` vs `src/modules/crm/components/lead-form.jsx:286-312`.
- **O que acontece na prática:** Em modo leitura (`LeadDetalhe`), os campos respeitam as seções configuradas em `Layout` (ou grupos _Contato_, _Dados adicionais_, _Campos personalizados_ e _Negócio_). Ao clicar em `"Editar"`, `LeadForm` renderiza todos os campos em uma lista plana sem títulos de seção, obrigando o usuário a procurar novamente o campo que acabou de visualizar.
- **Por que atrapalha:** Em empresas com 20–40 campos personalizados, editar um dado específico exige rolagem e busca visual desnecessária.
- **Sugestão de melhoria:** Agrupar os campos do `LeadForm` seguindo as mesmas seções do layout efetivo (ou permitir edição inline por seção).

#### [Média] Barra de abas do `LeadSheet` sofre rolagem horizontal oculta e `AbaAtividades` não destaca atrasos

- **Onde ocorre:** `src/modules/crm/components/lead-abas.jsx:70-77`, `src/modules/crm/components/atividades/aba-atividades.jsx:120-149`.
- **O que acontece na prática:** Dentro do drawer (`sm:max-w-xl`), quando todas as features estão ligadas há até 6 abas (_Dados_, _Oportunidades_, _Atividades_, _Histórico_, _Formulários_, _Projetos_) em `overflow-x-auto` sem gradiente/seta indicando que existem abas fora da tela (especialmente no mobile). Na aba _Atividades_, não há destaque visual diferenciado para atividades atrasadas nem filtros rápidos por tipo.
- **Por que atrapalha:** Usuários deixam de notar a aba _Formulários_ ou _Projetos_ em telas menores e demoram mais para identificar follow-ups vencidos.
- **Sugestão de melhoria:** Adicionar indicador visual de scroll horizontal (ou contadores discretos nas abas) e destacar atividades atrasadas no topo da aba _Atividades_.

---

### 2.3 Quadro Comercial (`QuadroPage`)

#### [Alta] `CamposObrigatoriosDialog`: gravação parcial em cascata e beco sem saída quando campo é bloqueado

- **Onde ocorre:** `src/modules/crm/components/quadro/campos-obrigatorios-dialog.jsx:66-72,165-178,198-210,226`.
- **O que acontece na prática:** Ao mover um card para uma etapa que exige campos obrigatórios, o card volta para a coluna de origem e abre o modal. Ao enviar, o front faz até 3 chamadas sequenciais (`gravarOportunidade` → `gravarContato` → `onMover`); se a última falhar (por exemplo, outro campo obrigatório condicionado por regra ou erro de validação), as duas primeiras já foram gravadas mesmo sem mover o card. Pior: se algum campo exigido pela etapa estiver oculto ou somente-leitura para o papel do operador (`bloqueados.length > 0`), o botão `"Salvar e mover"` fica travado com a frase `"Estes dados dependem de outra pessoa com acesso a eles"` sem indicar qual gestor/papel pode resolver.
- **Por que atrapalha:** Experiência frustrante de "tentativa e erro" ao mover negócios e bloqueio operacional sem encaminhamento claro.
- **Sugestão de melhoria:** Mostrar previamente no card/etapa quando faltam dados críticos, informar explicitamente que os dados preenchidos foram salvos se o movimento falhar depois, e orientar no texto de bloqueio a acionar um administrador/gestor.

#### [Média] Clicar em um card do funil abre a aba Oportunidades do lead sem destacar qual oportunidade foi clicada

- **Onde ocorre:** `src/modules/crm/pages/quadro-page.jsx:184-194`, `src/modules/crm/components/oportunidades/aba-oportunidades.jsx:54-82`.
- **O que acontece na prática:** `abrirCard(card)` navega para `${base}/leads/${card.leadId}` passando apenas `state: { aba: ABAS_LEAD.OPORTUNIDADES }`, sem enviar `card.entidadeId` para destacar ou expandir a oportunidade específica.
- **Por que atrapalha:** Quando o cliente tem várias oportunidades abertas/fechadas na ficha, o vendedor precisa ler toda a lista para reencontrar o card que acabou de clicar.
- **Sugestão de melhoria:** Passar `oportunidadeId: card.entidadeId` no state da navegação, rolar até ela e aplicá-la em destaque (ou abrir diretamente seus detalhes).

#### [Média] Card restrito críptico e perda de texto ao alternar entre `"Pessoa existente"` e `"Pessoa nova"` no `NovoCardDialog`

- **Onde ocorre:** `src/modules/crm/components/quadro/card-quadro.jsx:182-188`, `src/modules/crm/components/quadro/novo-card-dialog.jsx:100,171,306-327`.
- **O que acontece na prática:**
  1. Um card sem permissão de visualização aparece como caixa vazia escrita apenas `"Registro restrito"`, sem explicar por que está ali nem quantos campos estão protegidos.
  2. Ao clicar em `"Adicionar"` em uma coluna, o vendedor digita o nome na busca de `"Pessoa existente"`, vê `"Ninguém encontrado."`, troca para `"Pessoa nova"` e precisa **redigitar o nome do zero** (além de o modal não manter estado ao alternar entre as duas abas).
- **Por que atrapalha:** Fricção desnecessária no cadastro rápido durante atendimento e ruído visual de cards vazios no funil.
- **Sugestão de melhoria:** Oferecer botão `"Cadastrar '<termo buscado>' como nova pessoa"` diretamente no estado `"Ninguém encontrado."` já pré-preenchendo o nome, e adicionar legenda discreta explicando `"Registro restrito"` (ex.: _"Visível apenas para responsáveis/gestão"_).

#### [Baixa] Falta de totalizador geral do pipeline no cabeçalho do `QuadroPage`

- **Onde ocorre:** `src/modules/crm/pages/quadro-page.jsx:295-307`, `src/modules/crm/components/quadro/coluna-quadro.jsx:79-89`.
- **O que acontece na prática:** Cada coluna exibe contagem e valor somado, mas o usuário não vê a soma total de cards e de valor do pipeline filtrado no topo da tela (obrigando somar mentalmente coluna a coluna, inclusive as fora da área visível horizontal).
- **Sugestão de melhoria:** Exibir um resumo discreto no cabeçalho com o total de oportunidades e soma de valor das colunas visíveis/ativas.

---

## 3. Módulo CRM — Configurações (14 Subseções)

### 3.1 [Alta] Troca de subseção, aba ou pipeline descarta rascunhos sem confirmação

- **Onde ocorre:** `src/modules/crm/pages/configuracoes-page.jsx:92-135`, `components/config-layout/secao-layout.jsx:137-147`, `components/config-inatividade/secao-inatividade.jsx:309-338`, e todos os formulários com estado local (`form-layout.jsx`, `form-distribuicao.jsx`, `form-score.jsx`, `secao-permissoes.jsx`, `secao-cnpj.jsx`, `secao-duplicidade.jsx`, `secao-inatividade.jsx`, `secao-lgpd.jsx`, `secao-assistente.jsx`).
- **O que acontece na prática:** Apenas o botão interno `"Formulários"` do `EditorFormulario` (`editor-formulario.jsx:134-140,327-342`) pede confirmação `"Sair sem salvar?"`. Em todas as outras 9 seções com botão `"Salvar"` — e até no `EditorFormulario` se o usuário clicar diretamente em outra seção do menu lateral ou no `<NativeSelect>` mobile — trocar de seção, alternar entre `"Padrão da empresa"` e `"Só para mim"` em Layout, ou trocar o pipeline selecionado em Inatividade (`key={pipeline?.id ?? ''}`) **apaga imediatamente todo o trabalho não salvo**.
- **Por que atrapalha:** Alto risco de perder configurações complexas (matriz de permissões, regras de distribuição, faixas de pontuação ou seções de layout) com um único clique acidental.
- **Sugestão de melhoria:** Bloquear/confirmar troca de rota, aba ou seletor sempre que houver alterações pendentes (`dirty`/`mudou`).

### 3.2 [Alta] Inconsistência entre salvamento imediato e salvamento por rascunho — inclusive na mesma tela

- **Onde ocorre:**
  - **Salvam na hora:** `config-campos/linha-campo.jsx:62-64,101-125`, `config-listas/linha-opcao.jsx:85,168,310-312`, `config-pipelines/detalhe-pipeline.jsx:73-86,131-135`.
  - **Salvam só no botão `"Salvar"`:** `form-distribuicao.jsx`, `form-score.jsx`, `form-layout.jsx`, `secao-permissoes.jsx`, `secao-duplicidade.jsx`, `secao-inatividade.jsx`, `secao-cnpj.jsx`, `secao-lgpd.jsx`, `secao-assistente.jsx`.
  - **Híbridos na mesma página:**
    - Em **Distribuição** (`secao-distribuicao.jsx:98-115` + `grupos-distribuicao.jsx:67`), criar/editar uma **Regra** fica só no rascunho (`"Concluir"`), mas criar/editar um **Grupo** logo abaixo salva imediatamente na API.
    - Em **Pipelines** (`detalhe-pipeline.jsx:295-319` + `automacao-form.jsx:77-160`), status e switches salvam na hora, mas a automação de pós-venda exige clicar em `"Salvar automação"` (sem indicador de mudança nem `"Descartar"`).
    - Em **Formulários** (`alertas-do-formulario.jsx:133`), uma pergunta recém-criada no rascunho não pode ser usada em um alerta até salvar o formulário antes.
- **Por que atrapalha:** O administrador não sabe quando uma mudança já está valendo em produção e frequentemente fecha a página achando que clicar em `"Concluir"` numa regra já salvou.
- **Sugestão de melhoria:** Exibir barra fixa (sticky) de `"Você tem alterações não salvas"` com botões `Descartar` e `Salvar` em todas as telas de rascunho, diferenciar claramente blocos que salvam na hora e liberar perguntas do rascunho no seletor de alertas.

### 3.3 [Média] Falta de feedback visual em edições inline e reversão silenciosa no `onBlur`

- **Onde ocorre:** `config-campos/linha-campo.jsx:46-64`, `config-campos/secao-campos.jsx:99-106`, `config-listas/linha-opcao.jsx:67-86,152-169,305-313`.
- **O que acontece na prática:** Marcar checkboxes na matriz de Campos, alternar `Ativa` ou editar `Probabilidade (%)` / `Esfria após` via `onBlur`/`Enter` não mostra confirmação visível de que foi salvo. Além disso, em `CampoProbabilidadePadrao` (`linha-opcao.jsx:70-75`), apagar o número e sair do campo restaura silenciosamente o valor antigo sem explicar por quê.
- **Sugestão de melhoria:** Mostrar feedback breve (`StatusToast` ou indicador `"Salvo"`) e mensagem auxiliar quando um campo não aceitar valor vazio.

### 3.4 [Média] Configuração de Inatividade duplicada em duas telas com comportamentos opostos

- **Onde ocorre:** `config-inatividade/secao-inatividade.jsx` (rascunho + `"Salvar"`/`"Descartar"`) vs `config-pipelines/detalhe-pipeline.jsx:302-306` + `config-listas/linha-opcao.jsx:136-221` (edição inline no `onBlur` e no modal de status).
- **O que acontece na prática:** Os dias de inatividade (`staleDays`) podem ser editados em dois lugares distintos com UX completamente diferente.
- **Sugestão de melhoria:** Definir uma tela principal clara (ou sinalizar a relação entre as duas com link direto) para evitar dúvidas sobre qual prevalece.

### 3.5 [Média] Menu lateral de configurações colapsa cedo (`xl` = 1280px) e não sinaliza seções somente-leitura

- **Onde ocorre:** `src/modules/crm/pages/configuracoes-page.jsx:91-109` (`xl:hidden` / `hidden xl:grid`), `src/modules/crm/lib/secoes-configuracoes.js:46-70`.
- **O que acontece na prática:** Em notebooks padrão de 1024px–1279px (e tablets paisagem), o menu lateral com as 14 seções desaparece e vira um `<NativeSelect>` no topo. Para usuários com papel `OPERADOR`, 7 seções aparecem misturadas sem indicar quais são editáveis (só _Layout_) e quais são somente-leitura.
- **Sugestão de melhoria:** Manter o menu lateral a partir de `lg` (`1024px`) e incluir selo `"Somente leitura"` nas seções bloqueadas para operadores.

### 3.6 [Média] Controles dependentes ativos com switch desligado, publicação de formulário inativo e `key={indice}`

- **Onde ocorre:** `config-pipelines/automacao-form.jsx:78-159`, `config-formularios/editor-formulario.jsx:181-192,258-267`, `config-layout/editor-secoes.jsx:68,78-84`.
- **O que acontece na prática:**
  - Em `AutomacaoForm`, os selects de pipeline de origem e status continuam habilitados mesmo quando a automação está desligada, e `"Salvar automação"` fica sempre habilitado.
  - No `EditorFormulario`, o botão `"Publicar"` permite publicar nova versão mesmo com `Ativo = false` sem avisar que ninguém poderá gerar links enquanto estiver inativo.
  - Em `EditorSecoes`, o uso de `key={indice}` faz inputs perderem foco/estado interno ao reordenar seções com `↑`/`↓`.
- **Sugestão de melhoria:** Desabilitar campos dependentes quando o switch estiver desligado, alertar antes de publicar formulário inativo e usar IDs estáveis nas seções do layout.

### 3.7 [Baixa] Matrizes largas de configuração sem 1ª coluna fixa no scroll horizontal

- **Onde ocorre:** `config-campos/lista-campos.jsx:38-78` (10 colunas), `config-listas/tabela-opcoes.jsx:87-138` (até 8 colunas), `config-permissoes/secao-permissoes.jsx:123-185`.
- **O que acontece na prática:** No mobile/tablet, ao rolar horizontalmente para marcar `Filtros`, `Obrigatório` ou `Sensível`, o nome do campo desaparece à esquerda — aumentando o risco de marcar a linha errada.
- **Sugestão de melhoria:** Fixar a primeira coluna com `sticky left-0 bg-card`.

---

## 4. Módulo CRM — Importação, Forecast e Formulários

### 4.1 Importação de Planilha (`ImportarPage`)

#### [Alta] Bug quebra a confirmação/retomada de importação pendente no Passo 4

- **Onde ocorre:** `src/modules/crm/components/importacao-processar.jsx:128` vs `src/modules/crm/hooks/use-importacao.js:34-43`.
- **O que acontece na prática:** Se a fila retornar `503 QUEUE_UNAVAILABLE` ou o usuário recarregar a página em `/crm/importar?job=<id>` enquanto o job estiver `pendente`, clicar em `"Confirmar importação"` / `"Tentar novamente"` executa `confirmar.mutate(jobId)` passando uma **string**. O hook `useConfirmarImportacao` desestrutura `({ jobId, acoes })` — com uma string, `jobId` vira `undefined` e envia `POST /crm/import/undefined/confirm`.
- **Por que atrapalha:** Impossibilita retomar ou reconfirmar uma importação após falha temporária ou recarregamento.
- **Sugestão de melhoria:** Corrigir para `confirmar.mutate({ jobId, acoes: null })` e alertar caso escolhas individuais de duplicidade feitas no Passo 3 não tenham sido persistidas após um `F5`.

#### [Média] Perda de mapeamento e decisões de duplicidade ao voltar ou trocar arquivo

- **Onde ocorre:** `src/modules/crm/pages/importar-page.jsx:44-49,111,124-127`, `importacao-mapear.jsx:239-241`, `importacao-revisar.jsx:117,171-173`.
- **O que acontece na prática:** Clicar em `"Trocar arquivo"` zera todo o wizard sem confirmação. No Passo 3 (`ImportacaoRevisar`), se o usuário revisou manualmente dezenas de duplicidades e clicar em `"Voltar ao mapeamento"`, todas as escolhas são descartadas sem aviso. Não há `beforeunload` para proteger o trabalho em memória.
- **Sugestão de melhoria:** Confirmar antes de descartar mapeamento/escolhas e preservar escolhas compatíveis sempre que possível.

#### [Média] Sem planilha modelo para download, selects sem indicação de obrigatórios e limite de 100 duplicidades sem paginação

- **Onde ocorre:** `importacao-arquivo.jsx:18-20,73-97`, `importacao-mapear.jsx:165,194-216,242-250`, `importacao-revisar.jsx:22,76-80`.
- **O que acontece na prática:**
  1. Passo 1 não oferece download de um `.xlsx` modelo com os campos ativos da empresa.
  2. Passo 2 não marca `(obrigatório)` dentro das opções dos selects de mapeamento — o usuário só descobre que faltam campos obrigatórios no bloco de avisos ao final da tabela.
  3. Passo 3 exibe apenas as primeiras `100` linhas com duplicidade (`LIMITE_LINHAS = 100`), sem paginação ou busca para inspecionar o restante.
- **Sugestão de melhoria:** Gerar download de `.xlsx` modelo no cliente, sinalizar campos obrigatórios no select do Passo 2 e paginar/filtrar duplicidades no Passo 3.

#### [Baixa] Texto contraditório sobre critério de duplicidade e falta de contexto no campo LGPD

- **Onde ocorre:** `importacao-mapear.jsx:59,100,119-123` vs `importacao-revisar.jsx:36`.
- **O que acontece na prática:** Passo 2 diz `"Quando o lead já existir (mesmo e-mail ou telefone)"`, mas o Passo 3 aplica todas as regras configuradas em _Duplicidade_ (como CPF/CNPJ). Além disso, `"Base legal do lote"` não explica brevemente o conceito de LGPD para quem importa planilhas.
- **Sugestão de melhoria:** Alinhar o texto às regras de duplicidade da empresa e incluir ajuda curta no campo de base legal.

---

### 4.2 Forecast e Assertividade (`ForecastPage`)

#### [Média] Descompasso inicial na aba Assertividade ("Como ler" preenchido, tabela vazia) e baixa descoberta no gráfico

- **Onde ocorre:** `components/forecast/forecast-assertividade.jsx:106-108,137-146`, `components/forecast/assertividade/leitura-assertividade.jsx:12-20`, `components/forecast/grafico-forecast.jsx:46-62,150-152`.
- **O que acontece na prática:**
  1. Ao abrir _Assertividade_, o card `"Como ler"` já mostra a leitura automática de um mês (`mesPadraoDaLeitura`), mas a tabela por responsável logo abaixo fica vazia dizendo `"Clique em um mês para ver por responsável."` porque lê `mesAberto` (`null`).
  2. No gráfico de _Previsão_, a dica de que clicar em uma barra abre a lista de oportunidades existe apenas no `aria-label` (invisível para quem usa mouse/toque). Além disso, o marcador de `"Melhor caso"` usa a mesma cor verde (`var(--success)`) da barra de `"Realizado"`, dificultando a distinção visual.
- **Sugestão de melhoria:** Abrir a tabela de responsáveis já sincronizada com `mesPadraoDaLeitura`, exibir dica visível `"Clique em um mês para ver as oportunidades"` e dar cor/estilo próprios ao traço de `"Melhor caso"`.

#### [Média] Filtros de período (`type="month"`) validam durante a digitação, fecham lista aberta e não têm "Limpar"

- **Onde ocorre:** `components/forecast/filtros-forecast.jsx:72-93`, `components/forecast/forecast-previsao.jsx:117-128`, `components/forecast/assertividade/filtro-assertividade.jsx:42-65`.
- **O que acontece na prática:** Alterar `"De"` ou `"Até"` dispara validação imediatamente a cada edição parcial, mostrando erro se o intervalo ficar temporariamente invertido. Qualquer ajuste de filtro fecha silenciosamente a lista drill-down aberta (descartando oportunidades já marcadas para `"Atualizar data prevista"`), e não existe botão `"Limpar filtros"`.
- **Sugestão de melhoria:** Validar/aplicar o período no `onBlur` ou quando completo, adicionar botão `"Limpar filtros"` e confirmar antes de descartar seleções ativas na lista.

#### [Média] Rótulos `"Pessimista"` e `"Otimista"` contra-intuitivos para times comerciais

- **Onde ocorre:** `src/modules/crm/lib/assertividade-textos.js:40-53`, `src/modules/crm/lib/forecast-textos.js:16-24`.
- **O que acontece na prática:** Quando o time vende **acima** do previsto (`> 120%`), o sistema classifica a faixa como `"Pessimista"`; quando vende **abaixo** (`< 80%`), classifica como `"Otimista"`. No dia a dia comercial, usuários leem `"Pessimista"` como desempenho ruim. Também faltam tooltips curtos explicando `"Ponderado"` (`Valor × Probabilidade`) e `"Realizado na foto"`.
- **Sugestão de melhoria:** Usar rótulos inequívocos (ex.: `"Previsão conservadora (vendeu acima)"` e `"Previsão otimista (vendeu abaixo)"`) e tooltips nas colunas de fórmula.

#### [Baixa] Trocar de aba limpa os filtros da URL e tabelas longas não fixam a 1ª coluna

- **Onde ocorre:** `src/modules/crm/pages/forecast-page.jsx:22-24,36`, `components/forecast/grupos-forecast.jsx:37-81`.
- **O que acontece na prática:** Alternar entre _Previsão_ e _Assertividade_ apaga o período e filtros escolhidos. Em períodos de 12–24 meses, a tabela por grupo rola horizontalmente escondendo o nome do responsável/status.
- **Sugestão de melhoria:** Preservar filtros compatíveis ao trocar de aba e fixar a 1ª coluna (`sticky left-0`).

---

### 4.3 Formulários na Ficha e Página Pública (`/f/:token`)

#### [Alta] Aviso obsoleto informa ao vendedor que o link público "não abre nada"

- **Onde ocorre:** `src/modules/crm/components/formularios-da-pessoa/envio-do-link.jsx:155-157`.
- **O que acontece na prática:** Sempre que o usuário gera um link ou QR Code para enviar ao cliente, aparece logo abaixo:
  > _"A página que abre este link ainda está em construção: por enquanto, ele não abre nada."_
  > Contudo, a página pública `/f/:token` (`formulario-publico-page.jsx`) já existe e funciona.
- **Por que atrapalha:** Faz o cliente desistir de usar o recurso de formulários achando que está incompleto.
- **Sugestão de melhoria:** Remover imediatamente o aviso obsoleto.

#### [Alta] Erro temporário ao enviar o Formulário Público (`/f/:token`) destrói todas as respostas preenchidas

- **Onde ocorre:** `src/modules/crm/pages/formulario-publico-page.jsx:109-120,265-286`.
- **O que acontece na prática:** Ao clicar em `"Enviar"`, qualquer erro diferente de HTTP 400 (queda momentânea de 4G, timeout, 500 ou 429) chama `onFechou(erro)`, substituindo o formulário inteiro pela tela cheia `"Não foi possível abrir"` + `"Tentar de novo"`. Ao clicar em `"Tentar de novo"`, o formulário remonta limpo e **todo o preenchimento do cliente final é perdido**. Também não há salvamento temporário em `sessionStorage`.
- **Por que atrapalha:** Em formulários longos preenchidos no celular do cliente final, uma oscilação de rede causa abandono imediato.
- **Sugestão de melhoria:** Em erros transitórios de envio (5xx / rede), manter o formulário montado exibindo um alerta inline acima do botão `"Enviar"` para permitir nova tentativa imediata sem perder os dados, e guardar rascunho temporário em `sessionStorage` por `token`.

#### [Média] Botão `"Copiar de novo"` não copia o link e status `"Aberto em"` fica oculto

- **Onde ocorre:** `src/modules/crm/components/formularios-da-pessoa/aba-formularios.jsx:268-314`.
- **O que acontece na prática:** Na lista `"Links enviados"`, clicar em `"Copiar de novo"` não copia nada para a área de transferência — apenas reabre o cartão `EnvioDoLink` no topo da aba (muitas vezes fora da área visível se o usuário rolou a página). Além disso, `link.abertoEm` não é exibido nos metadados do link, impedindo o vendedor de saber se o cliente já visualizou o formulário.
- **Sugestão de melhoria:** Copiar diretamente com confirmação visual (ou renomear para `"Mostrar link / QR Code"` com scroll suave até o topo) e exibir `"Aberto em …"` quando disponível.

#### [Média] Revisão de resposta (`RespostaDialog`) não mostra o valor atual da ficha lado a lado

- **Onde ocorre:** `src/modules/crm/components/formularios-da-pessoa/resposta-dialog.jsx:40-127`.
- **O que acontece na prática:** Para campos marcados como `"Revisar"` (divergentes do que já está salvo no lead), o modal mostra apenas o valor respondido e o botão `"Usar este valor"`, sem exibir o valor atual do CRM para comparação. Cada clique dispara um `PATCH` individual e o marcador visual de `usados` some se o modal for fechado e reaberto.
- **Sugestão de melhoria:** Mostrar `"Atual no CRM: <valor>"` ao lado de `"Respondido: <valor>"` e oferecer ação para aplicar vários campos de uma vez.

#### [Baixa] Texto específico para `"menor de idade"` no formulário público e falta de `"Marcar todos como vistos"` nos alertas

- **Onde ocorre:** `src/modules/crm/pages/formulario-publico-page.jsx:170-175`, `src/modules/crm/components/formularios-da-pessoa/alertas-da-pessoa.jsx:96-133`.
- **O que acontece na prática:** Ao selecionar `"Responsável"` no formulário público, o texto de ajuda cita `"menor de idade"`, o que destoa em contextos B2B/corporativos. Na ficha do lead, múltiplos alertas precisam ser marcados como vistos um por um sem contador no topo da área rolável (`max-h-56`).
- **Sugestão de melhoria:** Tornar o exemplo neutro (`"Ex.: responsável legal, procurador ou representante"`) e adicionar contador + botão `"Marcar todos como vistos"` nos alertas.

---

## 5. Módulo Kanban Nativo (`src/modules/kanban/`)

### 5.1 Bugs Críticos de Usabilidade no Editor de Cards

#### [Alta] Bug no botão `"Duplicar"` do card: salva como modelo em vez de duplicar e abrir a cópia

- **Onde ocorre:** `src/modules/kanban/components/card-editor.jsx:311-322`, `src/modules/kanban/pages/kanban-page.jsx:395-407,1035`.
- **O que acontece na prática:** O botão `"Duplicar"` no cabeçalho do `CardEditor` chama `onDuplicate(card)`, passando o objeto `card` inteiro para `duplicateCard(modelo)`. Como um objeto é _truthy_, o código sempre entra no ramo `if (modelo)` (`"Modelo salvo. Use a opção Modelos do quadro."`) — enviando um objeto inválido no campo booleano `modelo` e nunca abrindo a cópia duplicada.
- **Por que atrapalha:** Ação básica do dia a dia não faz o que promete e retorna mensagem confusa sobre "Modelos".
- **Sugestão de melhoria:** Corrigir a chamada para `onDuplicate(false)` (e, se houver rascunho não salvo no card, avisar antes de duplicar).

#### [Alta] Bug no botão `"Seguir"` / `"Seguindo"`: visualmente travado ou apaga rascunho não salvo

- **Onde ocorre:** `src/modules/kanban/pages/kanban-page.jsx:1030,1036-1045`, `src/modules/kanban/components/card-editor.jsx:106,142`.
- **O que acontece na prática:** `CardEditor` calcula `following` a partir do estado local `details` inicializado com `useState(() => getCardDetails(card))`.
  - Na abertura normal (`editorRevision` indefinido), clicar em `"Seguir"` atualiza o `editor` mantendo a mesma `key` (`${editor.id}-${editor.colunaId}`), então `details` **não atualiza** e o botão continua exibindo `"Seguir"` (ou `"Seguindo"`) congelado até fechar e reabrir o card.
  - Se o usuário tiver clicado antes em `"Carregar versão atual"` (que define `editorRevision: card.updatedAt`), clicar em `"Seguir"` chama `setEditor({ kind: 'card', ...updated })` **sem preservar `editorRevision`**, alterando a `key` e **remontando o `CardEditor`, apagando todo o rascunho não salvo**.
- **Por que atrapalha:** Falta de feedback ao seguir/deixar de seguir e risco silencioso de perder edições no card.
- **Sugestão de melhoria:** Derivar `following` de `card` (prop) em vez de `details` (estado de rascunho) e preservar `editorRevision` dentro de `onFollow`.

---

### 5.2 Galeria e Gestão de Quadros/Equipe

#### [Alta] Ações em lote `"Adicionar (N)"` e `"Remover (N)"` no `TeamMemberPicker` afetam páginas ocultas sem confirmação

- **Onde ocorre:** `src/modules/kanban/components/team-member-picker.jsx:30-47,61-80`, `src/modules/kanban/lib/team-selection.js:5`.
- **O que acontece na prática:** A lista de membros é paginada de 20 em 20, mas os botões `"Adicionar (N)"` e `"Remover (N)"` atuam sobre **todos os resultados filtrados** (incluindo páginas fora da tela). Se o gestor filtrar `"Selecionados"` e clicar por engano em `"Remover (N)"`, toda a equipe do quadro é desmarcada em um clique, sem confirmação nem `"Desfazer"` (e ao salvar, remove os responsáveis de todos os cards).
- **Sugestão de melhoria:** Rotular explicitamente (`"Adicionar todos filtrados (N)"` / `"Remover todos filtrados (N)"`) e pedir confirmação ou oferecer `"Desfazer"` ao remover múltiplos membros.

#### [Alta] Confusão de papéis na gestão de quadros e descoberta tardia do acesso `"Somente leitura"`

- **Onde ocorre:** `src/modules/kanban/pages/boards-management-page.jsx:319`, `src/modules/kanban/components/board-settings-form.jsx:85-89,236-250`, `src/modules/kanban/components/team-member-picker.jsx:150-167`.
- **O que acontece na prática:**
  1. Na listagem de quadros, o botão diz `"Editar equipe"`, mas o modal edita **nome e equipe**.
  2. O texto de ajuda (`#board-team-help`) diz `"Os participantes podem trabalhar nos cards e receber atribuições"`, omitindo que existe acesso `"Somente leitura"` — cujo seletor só aparece **depois** de marcar o checkbox do usuário.
  3. Não indica quais usuários listados já são `DONO`/`MASTER` no tenant.
- **Sugestão de melhoria:** Renomear o botão para `"Editar quadro e equipe"`, atualizar o texto de ajuda citando os dois níveis (_Pode editar_ / _Somente leitura_) e exibir o papel do usuário na linha.

#### [Média] `BoardSettingsForm` sem rodapé fixo, sem aviso de descarte e travado sem explicação se `/kanban/membros` falhar

- **Onde ocorre:** `src/modules/kanban/components/board-settings-form.jsx:94-99,120,254-263,309-321`, `src/modules/kanban/pages/kanban.css:134-146`.
- **O que acontece na prática:** O modal rola inteiro (tirando o botão `"Salvar quadro"` da tela em listas longas/mobile), fecha sem confirmar descarte de alterações na equipe, e desabilita `"Salvar quadro"` quando `/kanban/membros` falha — sem explicar perto do botão por que nem permitir ao menos renomear o quadro.
- **Sugestão de melhoria:** Fixar cabeçalho/rodapé com scroll só no miolo, confirmar descarte quando houver mudanças e explicar bloqueio junto ao botão.

#### [Média] Leitor não sabe na galeria quais quadros são somente leitura, aviso de remoção é estático e erro vaza no topo

- **Onde ocorre:** `src/modules/kanban/components/available-board-card.jsx:14-52`, `src/modules/kanban/components/board-settings-form.jsx:147-163,285-293`, `src/modules/kanban/pages/boards-management-page.jsx:132-148,176-194,342-354`.
- **O que acontece na prática:**
  - Na galeria, o usuário só descobre que é `"Somente leitura"` depois de abrir o quadro.
  - Na edição do quadro, o alerta de perda de responsável ao remover participante aparece sempre (mesmo sem ninguém removido) e não lista quem está sendo removido; além disso, o campo `Tipo` some na edição.
  - Na gestão de quadros, `setBusy(true)` trava todos os cards da página ao abrir um único quadro, e falhas no diálogo de exclusão vazam para o alerta no topo da página mesmo depois de fechar o modal.
- **Sugestão de melhoria:** Exibir selo `"Somente leitura"` no `AvailableBoardCard`, tornar dinâmico o alerta de remoção listando os nomes, exibir o tipo do quadro como leitura e isolar erros/loading por ação.

#### [Baixa] Tipo `"CRM"` (`crm_leads`) vira `"Quadro de trabalho"` após criar + contador duplicado na galeria

- **Onde ocorre:** `src/modules/kanban/components/board-settings-form.jsx:158`, `src/modules/kanban/lib/board-types.js:5-13`, `src/modules/kanban/pages/boards-gallery-page.jsx:128-137`.
- **O que acontece na prática:** Ao criar um quadro escolhendo tipo `"CRM"` (`crm_leads`), `BOARD_TYPE_LABELS` não contém essa chave e exibe `"Quadro de trabalho"` em todas as telas seguintes. Na galeria, a linha de contagem exibe `"X quadros disponíveis"` e repete o mesmo número num `<Badge>` ao lado.
- **Sugestão de melhoria:** Mapear `crm_leads: 'CRM'` em `BOARD_TYPE_LABELS` e remover o badge duplicado na galeria.

---

### 5.3 Quadro Operacional, Filtros, Lote, Arquivo e Relatório

#### [Alta] Arraste (drag-and-drop) bloqueado silenciosamente com qualquer filtro ativo

- **Onde ocorre:** `src/modules/kanban/pages/kanban-page.jsx:548,813,821,974`.
- **O que acontece na prática:** Ao clicar em `"Meus cards"`, `"Atrasados"`, `"Prioridade alta"` ou digitar qualquer texto na busca, `draggable` vira `false` e soltar cards deixa de funcionar sem nenhum aviso na tela.
- **Por que atrapalha:** Operadores filtram seus próprios cards para trabalhar e acham que o quadro travou ou perderam permissão de edição.
- **Sugestão de melhoria:** Exibir aviso claro na barra de filtros quando ativos (_"Arrastar fica desativado com filtros ativos — use os controles do card para mover"_) ou permitir mover entre colunas (inserindo ao final da etapa) mesmo com filtro ligado.

#### [Alta] Experiência mobile/touch prejudicada: drag HTML5 não funciona no toque e controles são pequenos/ocultos

- **Onde ocorre:** `src/modules/kanban/components/kanban-card.jsx:70-93,220-234,239-351`, `src/modules/kanban/pages/kanban-page.jsx:865-918`, `src/modules/kanban/pages/kanban.css:37-56`.
- **O que acontece na prática:** O arraste usa API nativa HTML5 (`draggable`), que não funciona na maior parte dos navegadores mobile. A alternativa (gaveta com select de etapa e `Subir`/`Descer`) fica escondida atrás de um ícone `SlidersHorizontal` de 28×28px (`h-7 w-7`) sem texto. Botões da coluna usam `icon-xs` e o board horizontal não usa `scroll-snap`.
- **Por que atrapalha:** No celular, o cliente tem dificuldade para descobrir como mover um card e erra o toque nos botões pequenos.
- **Sugestão de melhoria:** Aumentar alvos táteis para ≥36–40px no mobile, tornar o botão de mover/ações mais evidente em dispositivos touch e aplicar `scroll-snap-type: x proximity` no container horizontal.

#### [Alta] `busy` global congela o quadro inteiro em cada ação rápida e erros aparecem fora da viewport

- **Onde ocorre:** `src/modules/kanban/pages/kanban-page.jsx:72-73,290-307,409-418,739-743,972-974,1002`.
- **O que acontece na prática:** Alterar prioridade, prazo ou responsável pela gaveta rápida de um card bloqueia cliques em **todo o quadro** até o `PATCH` + `reload()` completo terminarem. Se uma regra de etapa recusar um movimento, o erro aparece no `Alert` no topo da página (`line 739`), invisível se o usuário estiver no final de uma coluna longa.
- **Sugestão de melhoria:** Escopar o estado pendente ao card afetado e exibir erros de operação em toast/banner fixo visível ou próximo ao card.

#### [Média] Empty state de quadro sem colunas orienta operadores/leitores a clicar em um botão inexistente

- **Onde ocorre:** `src/modules/kanban/pages/kanban-page.jsx:691-696,1013-1022`.
- **O que acontece na prática:** Quando não há colunas, todos veem `"Crie uma nova coluna acima para começar a organizar seus cards."`, mas o botão `"Nova coluna"` só existe para `DONO`/`MASTER`.
- **Sugestão de melhoria:** Para `!canManage`, exibir `"Peça a um gestor para criar as etapas deste quadro."`.

#### [Média] Excesso de empilhamento vertical no mobile antes de aparecer o primeiro card

- **Onde ocorre:** `src/modules/kanban/pages/kanban-page.jsx:588-799`, `src/modules/kanban/components/bulk-card-actions.jsx:43-89`.
- **O que acontece na prática:** Antes das colunas, o usuário mobile passa pelo cabeçalho (até 6 controles), o card completo de `BoardFilters` e o card de `BulkCardActions` (sempre renderizado como bloco visível mesmo com a seleção desativada).
- **Sugestão de melhoria:** Recolher filtros avançados e ações em lote em botões compactos na barra superior em telas pequenas.

#### [Média] `BulkCardActions`: etiqueta vazia envia à API, limite de 100 cards trava sem aviso e modo seleção não encerra

- **Onde ocorre:** `src/modules/kanban/components/bulk-card-actions.jsx:99-119,161-194`, `src/modules/kanban/pages/kanban-page.jsx:792-794,949`.
- **O que acontece na prática:** O `<Form noValidate>` não valida `nome` da etiqueta antes de chamar `onApply` (enviando string vazia e retornando erro longe do form); ao marcar 100 cards, os demais checkboxes apenas travam sem explicação; após aplicar o lote, o modo seleção continua ligado alongando todos os cards.
- **Sugestão de melhoria:** Validar etiqueta inline, avisar ao atingir 100 selecionados e oferecer encerramento automático da seleção após aplicar.

#### [Média] `BoardArchives` não mostra coluna original, responsável nem campo de busca

- **Onde ocorre:** `src/modules/kanban/components/board-archives.jsx:95-97,140-179`.
- **O que acontece na prática:** O modal explica que restaurar devolve o card `"ao final da etapa original"`, mas cada item mostra apenas `#ID`, título e data de arquivamento — sem dizer qual etapa é essa nem permitir buscar pelo nome do card.
- **Sugestão de melhoria:** Exibir etapa original e responsável em cada item e incluir busca por texto/código.

#### [Baixa] `BoardFilters`: atalhos apagam busca digitada e teto de 10 filtros salvos não explica bloqueio

- **Onde ocorre:** `src/modules/kanban/components/board-filters.jsx:51-53,149,160,169,254,273`.
- **O que acontece na prática:** Clicar em `"Meus cards"`, `"Atrasados"` ou `"Prioridade alta"` reseta `query` para vazio sem avisar; ao atingir `MAX_VIEWS = 10`, `"Salvar filtro"` fica desabilitado sem explicação junto ao botão e os chips salvos não mostram resumo do que filtram.
- **Sugestão de melhoria:** Preservar a busca de texto nos atalhos (ou indicar substituição), mostrar tooltip com critérios nos filtros salvos e avisar ao atingir 10 filtros.

#### [Baixa] `KanbanCard`: só o título abre o card, gaveta rápida sem `htmlFor` e sem concluir entrega

- **Onde ocorre:** `src/modules/kanban/components/kanban-card.jsx:128-135,239-351`.
- **O que acontece na prática:** Clicar no corpo/descrição/etiquetas do card não abre o editor (apenas o botão do título); na gaveta rápida dá para mudar o prazo, mas não marcar `"Entrega concluída"`, e os `<label>` não possuem `htmlFor`.
- **Sugestão de melhoria:** Permitir clique no corpo do card (ignorando botões internos), associar `htmlFor`/`id` na gaveta e incluir checkbox de entrega concluída quando houver prazo.

---

### 5.4 Editor de Cards, Comentários, Fluxo, Colunas e E-mails

#### [Alta] Bloqueio de `"Salvar card"` por rascunhos ocultos sem indicar nem rolar até o campo

- **Onde ocorre:** `src/modules/kanban/components/card-editor.jsx:220-238,828-832`, `src/modules/kanban/components/card-comments.jsx:214-218`.
- **O que acontece na prática:** Se houver texto pendente em etiqueta, item de checklist, link/lead (mesmo com `"Opções avançadas"` fechada!) ou comentário (bastando abrir `"Editar comentário"` sem alterar nada), clicar em `"Salvar card"` falha com um `Alert` apenas no fim da coluna esquerda — sem abrir `"Opções avançadas"` nem focar o campo causador.
- **Por que atrapalha:** O usuário fica preso sem achar qual rascunho está bloqueando o salvamento.
- **Sugestão de melhoria:** Reabrir/focar automaticamente o campo pendente (ou adicionar etiqueta/item automaticamente ao salvar) e só marcar `hasCommentDraft` quando o texto do comentário realmente mudar.

#### [Alta] `CardComments`: editar comentário expõe `@{uuid}` cru e notificação se descola do texto `@Nome`

- **Onde ocorre:** `src/modules/kanban/components/card-comments.jsx:85-130,199-222`, `src/modules/kanban/pages/kanban-page.jsx:1055-1060,1108-1124`.
- **O que acontece na prática:**
  1. Ao clicar em `"Editar comentário"`, o textarea carrega o conteúdo bruto com `@{xxxxxxxx-xxxx-...}` em vez de `@Nome`.
  2. Apagar `@Nome` do texto não remove a pessoa dos chips `"Notificar"`, e digitar `@Nome` manualmente não notifica ninguém.
  3. Erros ao enviar/editar comentário aparecem no topo do `CardEditor` em vez de junto ao comentário.
- **Sugestão de melhoria:** Traduzir/preservar menções de forma legível na edição, sincronizar remoção de `@Nome` com os chips e exibir erros de comentário inline.

#### [Alta] Conflito (`changedElsewhere`) bloqueia salvamento sem diff, `initialTab="comments"` não foca comentários e scroll duplo no mobile

- **Onde ocorre:** `src/modules/kanban/components/card-editor.jsx:73,135,371-392,402-408,422,857,877`, `src/modules/kanban/components/kanban-card.jsx:214`.
- **O que acontece na prática:**
  1. Se qualquer campo do card mudar no servidor durante a edição, `"Salvar card"` fica travado permanentemente e `"Carregar versão atual"` apaga todo o rascunho sem mostrar o que mudou.
  2. Clicar no botão de comentários do card (`onOpen('comments')`) não rola nem foca o campo de comentário (no mobile, o usuário abre no topo dos detalhes e precisa rolar tudo para baixo).
  3. Em telas `< lg`, `<Form>` e `<aside>` mantêm dois containers `overflow-y-auto` empilhados dentro de `max-height: calc(100dvh - 2rem)`, criando rolagem dupla apertada.
- **Sugestão de melhoria:** Rolar/focar `#kb-comments-title` quando `initialTab === 'comments'`, unificar o scroll do modal em telas `< lg` e oferecer comparação simples ou cópia fácil antes de descartar o rascunho em conflito.

#### [Média] `CardExtensions` e `CardFlowFields`: sobrecarga visual, loading compartilhado e obrigatório sem `*`

- **Onde ocorre:** `src/modules/kanban/components/card-extensions.jsx:23,41,106,250,313-414`, `src/modules/kanban/components/card-flow-fields.jsx:23-78,112-164`.
- **O que acontece na prática:** `CardExtensions` renderiza todas as regras de automação para todas as colunas de uma vez (4 campos por coluna), usa o mesmo estado `loading` para verificar lead e enviar anexo, e só avisa o limite de 200 KB após selecionar o arquivo. Já `CardFlowFields` não marca `*` em título/data de `"Próxima ação"` apesar de bloquear o salvamento depois, e lista dependências em `<NativeSelect>` sem busca.
- **Sugestão de melhoria:** Permitir adicionar automações apenas para colunas escolhidas, separar estados de loading e sinalizar campos obrigatórios em `"Próxima ação"`.

#### [Média] Edição de coluna (`ColumnFlowFields` / `saveColumn`): erro genérico, vazamento ao fechar e regra ambígua

- **Onde ocorre:** `src/modules/kanban/pages/kanban-page.jsx:468-484,739,1253`, `src/modules/kanban/components/column-flow-fields.jsx:28`.
- **O que acontece na prática:** Validação de nome, WIP, dias sem movimento e prazo exibe apenas a frase genérica `'Informe um nome e limites válidos para a coluna.'`; o erro é compartilhado com o board e continua na tela depois de cancelar o modal. A regra `"Exigir checklist preenchido e concluído"` não esclarece se cards sem checklist são permitidos ou bloqueados.
- **Sugestão de melhoria:** Isolar o erro no modal de coluna, validar campo a campo com `FieldError` e adicionar texto auxiliar sobre cards sem checklist.

#### [Baixa] `EmailPreferences`: escopo global apresentado dentro de um quadro específico e sem toast de sucesso

- **Onde ocorre:** `src/modules/kanban/components/email-preferences.jsx:51-63,85-90,118-126`, `src/modules/kanban/pages/kanban-page.jsx:681-684`.
- **O que acontece na prática:** O botão `"E-mails"` fica na barra de ações de cada quadro, mas altera preferências globais de todos os quadros Kanban (`/kanban/email-preferences`), e fecha sem exibir confirmação de salvamento.
- **Sugestão de melhoria:** Explicitar no título/descrição que a preferência vale para **todos os quadros Kanban** e exibir `StatusToast` ao salvar.

---

## 6. Roadmap Sugerido de Correções

### Fase 1 — Correções Imediatas (Alto Impacto / Baixo Esforço)

- [ ] Remover aviso obsoleto `"ainda está em construção: por enquanto, ele não abre nada"` em `envio-do-link.jsx:155-157`.
- [ ] Corrigir `onDuplicate(false)` em `card-editor.jsx:317` para o botão `"Duplicar"` funcionar corretamente.
- [ ] Corrigir `confirmar.mutate({ jobId, acoes: null })` em `importacao-processar.jsx:128`.
- [ ] Corrigir estado visual e preservação de `editorRevision` no botão `"Seguir"` (`kanban-page.jsx:1036-1045`, `card-editor.jsx:142`).
- [ ] Manter `<FormularioRespondivel>` montado em erros transitórios de rede/5xx em `formulario-publico-page.jsx:109-120` (+ rascunho em `sessionStorage`).
- [ ] Mapear `crm_leads: 'CRM'` em `board-types.js` e ajustar empty state de colunas para `!canManage` em `kanban-page.jsx:1013-1022`.

### Fase 2 — Redução de Fricção Diária (Operação CRM + Kanban + Mobile)

- [ ] Explicar ou liberar movimentação entre colunas com filtros ativos no Kanban nativo (`kanban-page.jsx:548,813`).
- [ ] Melhorar usabilidade mobile no Kanban (alvos ≥36–40px, scroll unificado no `CardEditor`, foco em comentários quando `initialTab === 'comments'`, colapsar filtros/lote em telas pequenas).
- [ ] Unificar vínculo Card × Lead no Kanban (aposentar input de UUID manual em `card-extensions.jsx` quando `CardVinculo` estiver ativo).
- [ ] Corrigir `@{uuid}` na edição de comentários (`card-comments.jsx:199-222`) e focar/reabrir rascunhos pendentes ao bloquear save no `CardEditor`.
- [ ] Destacar botão `"Mudar status"` (ganhar/perder) com texto visível na aba _Oportunidades_ (`item-oportunidade.jsx`) e pré-destacar a oportunidade clicada ao abrir um card do `QuadroPage`.
- [ ] Proteger rascunhos contra descarte silencioso no `ConstrutorFiltro`, no `DuplicadosDialog`, no `BoardSettingsForm`, no `ImportarPage` e nas 14 seções de Configurações do CRM.

### Fase 3 — Consistência, Navegação e Curva de Aprendizado

- [ ] Conectar melhor CRM e Kanban na navegação (atalho para pipelines dentro do CRM, identificação clara na galeria e nota em `/kanban/quadros`).
- [ ] Padronizar salvamento inline vs rascunho (barra sticky de alterações pendentes + feedback visual nas edições inline) nas Configurações do CRM.
- [ ] Refinar terminologia voltada ao cliente (remover `DONO`/`MASTER`, `view`, `opt-out`, `Pessimista`/`Otimista` ambíguos e chaves técnicas em destaque).
- [ ] Adicionar planilha `.xlsx` modelo na Importação, comparação lado a lado no `RespostaDialog` e busca/coluna original no `BoardArchives`.
