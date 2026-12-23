# Sprint 2 — etapas menores (ondas)

> Quebra do [`sprint-2_1.md`](sprint-2_1.md) (v0.6) em **20 ondas pequenas**, de 3 a 14 pontos cada, para implementar uma de cada vez. Incorpora os ajustes do bot propostos em [`ajustes-bot-sprint-2.md`](ajustes-bot-sprint-2.md) (11 itens `S2-AJ01` a `S2-AJ11`, 27 pontos). O plano continua sendo a fonte das decisões, dos contratos e dos critérios; aqui só está **em que ordem e em que tamanho executar**.
> Mesmo modelo do [`sprint-1-tarefas.md`](sprint-1-tarefas.md): uma tarefa = um agente = um PR. Marque `[x]` ao concluir.

## Status das ondas (atualizado em 15/12/2026)

| Onda  | Situação                                                                                                                                                                                                                                                                                                                                             | Commit back       | Commit front      |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- | ----------------- |
| 1 a 4 | Concluídas                                                                                                                                                                                                                                                                                                                                           | f6fed38 a 9f56b14 | 60a2db8 a 9f818bd |
| 5     | Concluída                                                                                                                                                                                                                                                                                                                                            | 3760755           | a9027d5           |
| 6     | Concluída                                                                                                                                                                                                                                                                                                                                            | c6c0dd3           | e290327, 3c813b0  |
| 7     | Concluída (somente back)                                                                                                                                                                                                                                                                                                                             | 68fecc8           | —                 |
| 8     | Concluída                                                                                                                                                                                                                                                                                                                                            | bf6f953           | 6001769           |
| 9     | Concluída                                                                                                                                                                                                                                                                                                                                            | c6af46c           | e9dc3be           |
| 10    | Concluída (C15 completo fica para a Onda 12)                                                                                                                                                                                                                                                                                                         | 9b616e7           | fd3d7dc           |
| 11    | Concluída                                                                                                                                                                                                                                                                                                                                            | 8789b50           | c41cd9a           |
| 12    | Concluída (A17 no back: número de teste e `origem: whatsapp`; a publicação só pede confirmação se um caso de ouro reprova: bloqueio duro fica para decidir)                                                                                                                                                                                          | 8789b50, 51312f0  | 8dcd39d           |
| 13    | Concluída (B05, B06, B07, C02, C03 e E04 já estavam prontos; faltava só o A17)                                                                                                                                                                                                                                                                       | 8789b50           | 8dcd39d           |
| 14    | Concluída (B03, D01, D03, C04 já existiam; C05 ganhou "Vence em"). D-S2-6: mantido `pdfkit` gerado na hora, sem Chromium nem B2 (atende os 10 s). `enviar_arquivo` com teto de autonomia em SOMBRA por decisão de produto. Lacunas no back: validade no upload e validade por trecho                                                                 | 8789b50           | esta entrega      |
| 15    | Concluída (AJ10 e AJ08 já existiam; AJ08: divergência de prazo vira pergunta; AJ09: furo das contas e trava no "Ver fonte"; AJ02: política de preço e mídias por item). Decisões 2 a 4 adotadas como recomendadas                                                                                                                                    | 6861f98           | esta entrega      |
| 16    | Concluída, fecha o M3 e o núcleo (D04: aceite pela conversa move a etapa configurada, com ação `orcamento.aceitar` e ferramenta `registrar_aceite_do_orcamento`; D05, E06, C06 e AJ06 já existiam, com máscara do comprovante e linha "Usou:" no simulador). Lacunas: histórico da nota na tela e criação automática de documento a partir da lacuna | (esta entrega)    | (esta entrega)    |
| 17    | Concluída (cortável). F01: módulo `automacoes` com gatilho "entrou na etapa" (tarefa e template), com travas anti-laço e anti-cascata; F04: pesquisa de satisfação 1 a 5, desligada por padrão; H01/H02: página Números; H03: custo por mês, com o preço da Meta informado pelo dono. Falta: gatilhos "ganho" e "sem resposta" (F02/F03)             | 5936b17           | esta entrega      |
| 18    | Concluída (cortável). F02/F03: pós-venda com espera após o ganho e follow-up de lead sem resposta (sempre template aprovado, máximo configurável); G01/G02: sugestão de resposta, melhorar texto e resumo sob demanda; G03: respostas rápidas com "/", notas internas e menção                                                                       | 552b715           | esta entrega      |
| 19    | Concluída (cortável). G04: busca nas conversas; G05: resolvida, pendente e adiar (volta na data); G06: gravar áudio no navegador (WebM do Chrome antigo não é aceito pela Meta); G07: inbox responsivo (só 3 alvos de toque ajustados; falta conferir no aparelho); G08: bloqueio de contato, marca de ofensiva e assinatura                         | 0230676           | esta entrega      |
| 20    | Concluída (cortável). G09: irritação vira transbordo, resposta citada, resposta dividida e "ainda está aí?" (tudo desligado por padrão); G10: configuração guiada em 5 passos; G11: exportar conversas do titular (LGPD, só dono, JSON)                                                                                                              | 5f82cb4           | esta entrega      |

Migrations aplicadas no banco real (Neon) até a 0202, em 16/12/2026. O banco também guarda as migrations 0105 a 0116 da outra branch, que não existem no repositório (numeração colide com as 0105 a 0116 locais): renomear ao unir as branches. Pendências humanas: template de utilidade `lembrete_de_agendamento` na Meta e ligar o lembrete por tenant.

## 1. Como usar

1. **Rode uma onda por vez.** Dentro da onda as tarefas são independentes e podem rodar em paralelo; a próxima onda só começa quando a anterior foi mergeada.
2. **Antes de cada onda**, confira a linha "Antes de começar": decisão a fechar, contrato a assinar ou pedido externo a fazer.
3. **Cada onda termina com algo que dá para ver funcionando** (linha "Dá para ver"). Se não der, a onda está mal fechada.
4. **Pontos:** P = 1, M = 2,5, G = 4,5. O plano (seção 12) soma **187,5**; os ajustes do bot somam mais **27**, total **214,5**. Os `S2-AJxx` têm ID provisório, como no arquivo de origem: renumere ao levar para o plano.
5. **Modelo sugerido** (mesmo critério da Sprint 1; o máximo é o Opus): **Opus** para o cérebro do bot, segurança, concorrência, idempotência e permissões; **Sonnet** para telas, CRUD e integrações desenhadas; **Haiku** para itens P de escopo fechado. Se um agente travar duas vezes, suba um nível.
6. **Os 12 testes obrigatórios** (seção 6 do plano e seis da Sprint 1) valem em todo PR. A onda que cria o teste é a dona dele.
7. **Pronto, para toda tarefa:** testes cobrindo o "Pronto quando" do plano; `pnpm check` no front e testes do back passando; tabela nova com `test:rls-coverage`, `test:tenant-isolation` e `test:fk-coverage`; doc da área atualizado; PR cita a referência de mercado usada.

## 2. Mapa das ondas

| Onda | Nome                                                                  | Pontos | Marco              | Acumulado |
| ---- | --------------------------------------------------------------------- | ------ | ------------------ | --------- |
| 1    | Chão: revalidar, medir e assinar contratos                            | 11     | M0                 | 11        |
| 2    | Correções, nomes na tela e menu lateral                               | 8      | M0                 | 19        |
| 3    | Funil: editor e modelos                                               | 9,5    | M0                 | 28,5      |
| 4    | Funil: regras e opções                                                | 9      | M0                 | 37,5      |
| 5    | Quadro dentro do CRM e eventos                                        | 6      | M0                 | 43,5      |
| 6    | Card abre o negócio, Ganhou/Perdeu e fluxo CRM × quadro               | 9,5    | **M0 fechado**     | 53        |
| 7    | Fundações: motor de ferramentas, agenda e conhecimento                | 13,5   | M1, M2, M3         | 66,5      |
| 8    | Rotinas, ações no CRM e estado do lead                                | 12,5   | M1                 | 79        |
| 9    | Autonomia, travas, variações de rotina e transferência                | 14     | M1                 | 93        |
| 10   | Telas do dono, bot por etapa e saída de rotina                        | 13,5   | M1                 | 106,5     |
| 11   | Testes do bot, reserva da agenda, orçamento e precedência etapa × bot | 12     | M1, M2, M3         | 118,5     |
| 12   | Google Calendar, bot agenda, visão 360 e casos de ouro                | 13,5   | **M1 fechado**, M2 | 132       |
| 13   | Lembretes, anamnese e busca no conhecimento                           | 9,5    | M2, M3             | 141,5     |
| 14   | Tela da agenda, arquivos e PDF do orçamento                           | 11,5   | **M2 fechado**, M3 | 153       |
| 15   | Catálogo, precedência de fontes e travas do bot                       | 14     | M3                 | 167       |
| 16   | Orçamento pelo bot, imagens, lacunas da base e simulador              | 11     | **M3 fechado**     | 178       |
| 17   | Gatilhos de etapa e números do bot                                    | 11,5   | M4, M5             | 189,5     |
| 18   | Pós-venda, follow-up e copiloto                                       | 9,5    | M4, M5             | 199       |
| 19   | Inbox no dia a dia                                                    | 9,5    | M5                 | 208,5     |
| 20   | Fechamento: transbordo, guia de ligar o bot e LGPD                    | 6      | M5                 | **214,5** |

**Núcleo = ondas 1 a 16 (178 pontos: 151 do plano e 27 dos ajustes do bot).** As ondas **17 a 20 (36,5 pontos)** são cortáveis (M4 e M5) e vão inteiras para a Sprint 3 se o prazo apertar, sem quebrar o resto. Antes da onda 8, leia a seção 4: sete decisões do dono ainda abertas mudam o desenho de itens do bot.

## 3. Ondas

### Onda 1 — Chão: revalidar, medir e assinar contratos (11 pts)

**Antes de começar:** decidir D-S2-7 (quem desenvolve o quê). **Pedir já** a verificação do app no Google para o Calendar e publicar a política de privacidade (seção 14 do plano): a fila da Google é lenta e só é preciso na onda 12.

| ID     | Item                                                                               | Tam. | Modelo | Depende de |
| ------ | ---------------------------------------------------------------------------------- | ---- | ------ | ---------- |
| S2-001 | Revalidar a Sprint 1 item a item e registrar as falhas                             | M    | Sonnet | —          |
| S2-003 | Roteiro de ponta a ponta da Sprint 1 no CI                                         | M    | Sonnet | —          |
| S2-004 | Medir o custo real de IA por conversa e ajustar o teto                             | P    | Haiku  | —          |
| S2-005 | Auditoria do fluxo CRM × quadro (só investigação)                                  | M    | Sonnet | —          |
| S2-A18 | Camada de configuração por tenant (Zod versionado, padrão por segmento, histórico) | M    | Opus   | —          |
| CT     | Assinar **C13, C3 v3 e C14** em `contratos.md` (sem código)                        | —    | Opus   | —          |

**Dá para ver:** lista de falhas da Sprint 1 com gravidade; documento da auditoria aprovado; configuração versionada funcionando numa tela de teste.

### Onda 2 — Correções, nomes na tela e menu lateral (8 pts)

| ID     | Item                                                            | Tam. | Modelo | Depende de |
| ------ | --------------------------------------------------------------- | ---- | ------ | ---------- |
| S2-002 | Corrigir as falhas que bloqueiam e as do piloto                 | G    | Opus   | 001        |
| S2-007 | "Pipeline" vira Funil e "status" vira Etapa na tela             | P    | Haiku  | —          |
| S2-019 | Menu lateral dos módulos, recolhível, escolha salva por usuário | M    | Sonnet | —          |

**Dá para ver:** nenhuma falha "bloqueia" aberta; menu recolhe e lembra a escolha; busca no front não acha "pipeline" nem "status" em texto visível.

### Onda 3 — Funil: editor e modelos (9,5 pts)

**Antes de começar:** conversar com o desenvolvedor do Kanban sobre a **D-S2-8** (o quadro de vendas abre dentro do CRM; o back do Kanban não muda).

| ID     | Item                                                                                    | Tam. | Modelo | Depende de |
| ------ | --------------------------------------------------------------------------------------- | ---- | ------ | ---------- |
| S2-009 | Editor de funil único (abas Etapas, Cartão, Automações e Acesso; Ganho e Perdido fixos) | G    | Sonnet | 007        |
| S2-008 | Criar funil por modelo (clínica, serviço, pós-venda…); "Atendimento" vira "Pós-venda"   | M    | Sonnet | A18        |
| S2-020 | Seções de cada módulo dentro do menu, recolhíveis                                       | M    | Sonnet | 019        |

**Dá para ver:** o dono cria um funil de clínica em até 1 min e 4 cliques; adiciona ou renomeia uma etapa em até 3 cliques; chega a qualquer seção em até 2 cliques.

### Onda 4 — Funil: regras e opções (9 pts)

| ID     | Item                                                                         | Tam. | Modelo | Depende de |
| ------ | ---------------------------------------------------------------------------- | ---- | ------ | ---------- |
| S2-010 | Dias para esfriar e probabilidade num lugar só (migração sem perder valores) | M    | Opus   | 009        |
| S2-011 | Pós-venda automático configurado no funil de origem                          | P    | Haiku  | 009        |
| S2-015 | Mover o negócio para outro funil                                             | M    | Sonnet | 009        |
| S2-016 | Etapa Entrada, opcional por funil                                            | P    | Haiku  | 009        |
| S2-017 | Limite de funis pelo plano, não pela constante                               | P    | Haiku  | A18        |
| S2-018 | Duplicar funil                                                               | P    | Haiku  | 009        |

**Dá para ver:** existe um único lugar para editar os dias para esfriar; mover o negócio entre funis em até 3 cliques. **Primeiros cortes se faltar tempo:** S2-016, S2-017 e S2-018 (3 pontos).

### Onda 5 — Quadro dentro do CRM e eventos (6 pts)

| ID     | Item                                                        | Tam. | Modelo | Depende de |
| ------ | ----------------------------------------------------------- | ---- | ------ | ---------- |
| S2-012 | CRM → Negócios, com alternância Quadro \| Lista             | M    | Sonnet | D-S2-8     |
| S2-E01 | Eventos da conversa no outbox (C1)                          | M    | Opus   | C1         |
| S2-E05 | Link wa.me com origem e origem do anúncio Click-to-WhatsApp | P    | Haiku  | —          |

**Dá para ver:** do menu ao quadro do funil em 1 clique; o quadro de vendas não aparece misturado aos quadros de projeto.

### Onda 6 — Card abre o negócio, Ganhou/Perdeu e fluxo CRM × quadro (9,5 pts)

| ID     | Item                                                                                       | Tam. | Modelo | Depende de |
| ------ | ------------------------------------------------------------------------------------------ | ---- | ------ | ---------- |
| S2-013 | Clicar no card abre o painel do negócio, com resumo da pessoa                              | M    | Sonnet | 012        |
| S2-014 | Faixas Ganhou e Perdeu ao arrastar, com motivo                                             | M    | Sonnet | 012        |
| S2-006 | Implementar o que sobrou da auditoria do S2-005 (PR próprio, revisado pelo dono do Kanban) | G    | Opus   | 005        |

**Dá para ver:** ver e editar negócio e pessoa sem sair do quadro; ganhar ou perder em 1 gesto. **Fecha o M0:** o dono do piloto cria o funil, ajusta uma etapa e liga o pós-venda sozinho, com as jornadas da seção 10 medidas.

### Onda 7 — Fundações: motor de ferramentas, agenda e conhecimento (13,5 pts)

**Antes de começar:** fechar **D-S2-5** (provedor de embeddings) e confirmar a extensão `vector` no Neon de produção. Assinar o **C11 v2**. Três agentes independentes.

| ID     | Item                                                                                       | Tam. | Modelo | Depende de |
| ------ | ------------------------------------------------------------------------------------------ | ---- | ------ | ---------- |
| S2-A01 | C13: registro e execução de ferramentas (validação, C2, autonomia, confirmação, auditoria) | G    | Opus   | C13        |
| S2-B01 | Módulo `agenda`: recursos, serviços, expediente, bloqueios, antecedência                   | G    | Sonnet | —          |
| S2-C01 | Subir PDF, DOCX e TXT, extrair, dividir em trechos e gerar embeddings (pgvector)           | G    | Opus   | C5, C6     |

**Dá para ver:** teste 7 (ferramenta só roda se liberada); módulo agenda com RLS e os três gates; documento enviado vira trechos pesquisáveis com custo no C6.

### Onda 8 — Rotinas, ações no CRM e estado do lead (12,5 pts)

**Antes de começar:** decidir a **precedência entre "parar o bot na etapa" e a ferramenta mover etapa** (decisão 7 dos ajustes): a regra muda o desenho do A04 e do A09, e o bot não pode se silenciar sozinho ao mover o card.

**Nota:** as funções da API pública do CRM (C3 v3) nascem aqui, dentro de cada ferramenta que as usa.

| ID      | Item                                                                                                                                                                                                     | Tam. | Modelo | Depende de    |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------ | ------------- |
| S2-A02  | Rotinas em linguagem natural (título, quando usar, passos, ferramentas)                                                                                                                                  | G    | Opus   | A01           |
| S2-A04  | Ferramenta mover etapa (Ganho e Perdido com regra própria; respeita a precedência da decisão 7)                                                                                                          | M    | Sonnet | A01           |
| S2-A05  | Ferramentas criar tarefa e atribuir responsável                                                                                                                                                          | P    | Haiku  | A01           |
| S2-A06  | Ferramenta abrir card no funil de serviço                                                                                                                                                                | P    | Haiku  | A01           |
| S2-A07  | Etiquetas de conversa e ferramenta etiquetar                                                                                                                                                             | P    | Haiku  | A01           |
| S2-AJ01 | Estado atual do lead: bloco fixo no prompt a cada turno (nome, perfil, interesse, prazo, restrições, dúvidas respondidas), janela de 12 a 15 mensagens; confirmar no código como o RESP-10 funciona hoje | M    | Sonnet | S1-C01, C3 v3 |

**Dá para ver:** o dono escreve "Orçamento de transplante" e o bot segue; a oportunidade muda de etapa pela conversa; em conversa de 60 mensagens o bot ainda usa o nome dado na 2ª e não repete pergunta já respondida (custo por conversa medido no C6).

### Onda 9 — Autonomia, travas, variações de rotina e transferência (14 pts)

| ID      | Item                                                                                                                                                                                                                                  | Tam. | Modelo | Depende de          |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------ | ------------------- |
| S2-A08  | Autonomia por ação (Faz sozinho, Pede minha aprovação, Nunca faz) e modo observação                                                                                                                                                   | G    | Opus   | A01                 |
| S2-A10  | Teto de desconto e validação de valores em código                                                                                                                                                                                     | M    | Opus   | A01                 |
| S2-A03  | Seleção de rotina pela descrição, no máximo uma por conversa                                                                                                                                                                          | M    | Opus   | A02                 |
| S2-A11  | Recomendar produto e respostas para objeções (duas rotinas de exemplo)                                                                                                                                                                | P    | Sonnet | A02                 |
| S2-A12  | Rotina com botões e listas                                                                                                                                                                                                            | P    | Sonnet | A02                 |
| S2-AJ03 | Extração de entidades a cada turno (nome, cidade, interesse, itens) gravando só campos liberados ao bot, e ferramenta `transferir_para_equipe(resumo, motivo, etapa_destino)`; confirmar no código se a extração já roda a cada turno | M    | Opus   | A01, S1-B06, S1-D05 |

**Dá para ver:** cada ação respeita o nível escolhido; teste 11 (desconto nunca passa do teto); a auditoria mostra a rotina escolhida; o cliente diz nome e cidade e o card é preenchido sem pergunta de confirmação; a transferência gera resumo natural, motivo e etapa de destino na auditoria. As regras por palavra de risco (TRA-12) continuam valendo.

### Onda 10 — Telas do dono, bot por etapa e saída de rotina (13,5 pts)

**Antes de começar:** assinar o **C15** (gatilhos) e fechar o **limite de turnos de uma rotina sem progresso** (decisão 5 dos ajustes; começar conservador e calibrar no simulador). Se o Bloco F for cortado, A09 entra só com a parte "parar o bot ao entrar na etapa", lida do evento do C1.

| ID      | Item                                                                                                                                                                              | Tam. | Modelo | Depende de |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------ | ---------- |
| S2-A13  | Modelos prontos por segmento (clínica, tatuagem, genérico)                                                                                                                        | M    | Sonnet | A02        |
| S2-A14  | Tela de rotinas, ferramentas e autonomia, com prévia ao editar                                                                                                                    | M    | Sonnet | A02, A08   |
| S2-A15  | Rejeitar com motivo e taxa de aprovação sem edição por ação                                                                                                                       | M    | Sonnet | A08        |
| S2-A09  | Rotina ou bot por etapa; "parar o bot" ao entrar numa etapa (respeita a precedência da decisão 7)                                                                                 | M    | Opus   | A02, C15   |
| S2-AJ07 | Saída de rotina: a cada turno reavalia se a conversa ainda é daquele assunto, responde pergunta fora do roteiro sem perder o fio e encerra rotina parada além do limite de turnos | M    | Opus   | A02, A03   |
| S2-AJ05 | Políticas estruturadas na camada de configuração (A18): estilo de fechamento de turno e regra geográfica (raio de cidades e convite para visita), com padrão por segmento         | P    | Haiku  | A18        |

**Dá para ver:** o dono aplica um modelo, edita rotinas e muda a autonomia em até 2 cliques; lead em "Negociação" fica só com humano; o cliente muda de assunto no meio de uma rotina e o bot responde e retoma ou sai; o dono liga e desliga as duas políticas sem escrever instrução.

### Onda 11 — Testes do bot, reserva da agenda, orçamento e precedência etapa × bot (12 pts)

| ID      | Item                                                                                                                                                                                                                    | Tam. | Modelo | Depende de    |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------ | ------------- |
| S2-A16  | Casos de teste com resposta esperada; rascunho e publicação                                                                                                                                                             | M    | Sonnet | A14           |
| S2-B02  | C14: disponibilidade e reserva com trava contra duplo agendamento                                                                                                                                                       | M    | Opus   | B01           |
| S2-D02  | Orçamento no CRM: itens, quantidade, desconto dentro do teto, validade                                                                                                                                                  | G    | Sonnet | C3 v3, A10    |
| S2-AJ04 | Etapa do funil e quem responde (bot ativo, pausado, humano, dono) em campos separados, com precedência definida; nenhuma rotina de fechamento como "agendar conversa" vem ligada por padrão no modelo genérico (CFG-03) | M    | Opus   | A04, A09, C15 |

**Dá para ver:** publicar roda os casos antes; teste 8 (sem agendamento duplo) passa; orçamento salvo na oportunidade; o bot move o card para uma etapa com "parar o bot" e a regra de precedência decide o resultado de forma documentada; o transbordo não altera a etapa a menos que o dono configure.

### Onda 12 — Google Calendar, bot agenda, visão 360 e casos de ouro (13,5 pts)

**Antes de começar:** fechar **D-S2-4** (Google Calendar bidirecional ou só leitura). Enviar à Meta o **template de utilidade do lembrete**, para estar aprovado na onda 13.

| ID      | Item                                                                                                                                                                                                                                                          | Tam. | Modelo | Depende de |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------ | ---------- |
| S2-B04  | Sincronização com o Google Calendar (OAuth por usuário, token cifrado)                                                                                                                                                                                        | G    | Opus   | B02        |
| S2-B05  | Ferramentas: oferecer horários, agendar, remarcar, cancelar                                                                                                                                                                                                   | M    | Opus   | B02, A01   |
| S2-B08  | Agendamento na ficha da pessoa e pode mover a oportunidade                                                                                                                                                                                                    | P    | Haiku  | B02, C3 v3 |
| S2-E03  | Painel lateral da conversa com pessoa, etiquetas, oportunidades e agendamentos                                                                                                                                                                                | M    | Sonnet | C3 v3, B02 |
| S2-E02  | Enviar anamnese pela conversa e saber quando foi preenchida                                                                                                                                                                                                   | P    | Haiku  | E01, C3 v3 |
| S2-A17  | Testar no próprio WhatsApp e 👍/👎 por resposta                                                                                                                                                                                                               | P    | Haiku  | A16        |
| S2-AJ11 | Casos de ouro de regressão no A16: esquece o nome dado na 2ª mensagem; oferece como opcional pago o que já é de série; lead de cidade vizinha sem convite para visita; fechamento passivo; repete conta óbvia; pergunta formal de repasse no meio da conversa | P    | Haiku  | A16        |

**Dá para ver:** o bot agenda com confirmação do cliente em até 4 trocas; evento do Google bloqueia o horário na Matiz; teste 12 (token do Google cifrado) passa; a suíte de casos de ouro roda ao publicar e falha se algum regredir. **Fecha o M1.**

### Onda 13 — Lembretes, anamnese e busca no conhecimento (9,5 pts)

| ID     | Item                                                   | Tam. | Modelo | Depende de |
| ------ | ------------------------------------------------------ | ---- | ------ | ---------- |
| S2-B06 | Confirmação e lembrete com botões confirmar e remarcar | M    | Sonnet | B05, C10   |
| S2-B07 | Anamnese antes da consulta                             | P    | Haiku  | B05, E02   |
| S2-E04 | Histórico completo da pessoa                           | P    | Haiku  | E03        |
| S2-C02 | Importar página do site por URL, com limite por tenant | M    | Sonnet | C01        |
| S2-C03 | C11 v2: busca híbrida (vetor + texto) no orquestrador  | M    | Opus   | C01        |

**Dá para ver:** lembrete sai na véspera e "remarcar" volta ao bot; teste 9 (RAG isolado por tenant) passa.

### Onda 14 — Tela da agenda, arquivos e PDF do orçamento (11,5 pts)

**Antes de começar:** fechar **D-S2-6** (Chromium headless ou biblioteca leve para o PDF).

| ID     | Item                                                                        | Tam. | Modelo | Depende de  |
| ------ | --------------------------------------------------------------------------- | ---- | ------ | ----------- |
| S2-B03 | Tela da agenda (dia e semana, por recurso), criar e mover agendamento à mão | G    | Sonnet | B01         |
| S2-D01 | Biblioteca de arquivos enviáveis e ferramenta enviar arquivo                | M    | Sonnet | A01, C9     |
| S2-D03 | PDF do orçamento com a marca do tenant (tema Camaleão)                      | M    | Sonnet | D02, D-S2-6 |
| S2-C04 | Mostrar ao atendente a fonte de cada resposta                               | P    | Haiku  | C03         |
| S2-C05 | Validade da informação (promoção até dia X)                                 | P    | Haiku  | C03         |

**Dá para ver:** a equipe usa a agenda sem o bot; o bot manda o cardápio quando pedem; PDF do orçamento em até 10 s. **Fecha o M2.**

### Onda 15 — Catálogo, precedência de fontes e travas do bot (14 pts)

**Antes de começar:** fechar as decisões 1 a 4 dos ajustes: preço e composição vêm do catálogo estruturado e o RAG fica para FAQ e política (1); ordem de precedência entre fontes (2); divergência entre fontes, perguntar ou transbordar (3); quantas regenerações antes de transbordar (4). A decisão 1 deve estar fechada **antes da onda 13**, para o C03 não nascer lendo preço do RAG.

| ID      | Item                                                                                                                                                                                | Tam. | Modelo | Depende de    |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------ | ------------- |
| S2-AJ02 | Catálogo estruturado de produtos e variantes: itens inclusos, opcionais compatíveis, política de exibição de preço por item ou etapa (estende o VEN-04) e mídias enviadas nativas   | G    | Sonnet | D02, D01, C03 |
| S2-AJ08 | Precedência entre fontes em código: regra do dono, catálogo e orçamento, rotina, documentos; divergência vira pergunta ou transbordo, registrada na auditoria                       | M    | Opus   | C03, C11 v2   |
| S2-AJ09 | Trava para números e afirmações comerciais: valor, prazo ou "incluso" precisa existir nas fontes ou numa ferramenta; senão regenera uma vez e transborda; contas saem de ferramenta | G    | Opus   | A10, SEG-04   |
| S2-AJ10 | Verificador de configuração ao publicar: contradições entre autonomia, rotinas, etapas e gatilhos, com a linha em conflito indicada                                                 | M    | Sonnet | A18, A16      |

**Dá para ver:** produto com "ar-condicionado incluso" nunca é oferecido como opcional pago e o bot manda a foto junto da explicação; catálogo diz "incluso" e o PDF omite, e o bot afirma incluso; preço inventado em teste não sai e o motivo aparece na auditoria; publicar detecta "orçamento em Nunca faz" com uma rotina que envia orçamento, e "parar o bot ao entrar" com uma rotina que move o card para essa etapa.

### Onda 16 — Orçamento pelo bot, imagens, lacunas da base e simulador (11 pts)

**Nota:** o orçamento e o bot leem preço e composição do catálogo da onda 15; o RAG fica para FAQ e política.

| ID      | Item                                                                                                      | Tam. | Modelo | Depende de       |
| ------- | --------------------------------------------------------------------------------------------------------- | ---- | ------ | ---------------- |
| S2-D04  | Ferramenta montar e enviar orçamento; aceite pela conversa move a oportunidade                            | M    | Opus   | D02, D03, A04    |
| S2-D05  | Entender imagens (print, comprovante, foto do produto)                                                    | M    | Sonnet | C6               |
| S2-E06  | Pontuação do lead pela conversa (0 a 100)                                                                 | M    | Sonnet | C01              |
| S2-C06  | Perguntas sem resposta viram sugestão de conteúdo                                                         | M    | Sonnet | C03              |
| S2-AJ06 | Simulador mais útil: "resetar memória do lead" e, em cada resposta, qual regra, rotina e fonte o bot usou | P    | Haiku  | TST-01, C04, A03 |

**Dá para ver:** "Aceito" leva à etapa configurada; comprovante de Pix vira nota na conversa; o dono testa uma regra, vê qual respondeu e recomeça a conversa sem criar lead novo. **Fecha o M3 e o núcleo (178 pontos).** A partir daqui, tudo é cortável.

### Onda 17 — Gatilhos de etapa e números do bot (11,5 pts) · cortável

| ID     | Item                                                                                  | Tam. | Modelo | Depende de |
| ------ | ------------------------------------------------------------------------------------- | ---- | ------ | ---------- |
| S2-F01 | Módulo `automacoes`: gatilhos por etapa do funil (C15), configurados na tela do funil | G    | Opus   | C15, E01   |
| S2-F04 | Pesquisa de satisfação após o atendimento                                             | P    | Haiku  | E01        |
| S2-H01 | Resolução pelo bot, transbordo e motivos, leads e oportunidades gerados               | M    | Sonnet | E01        |
| S2-H02 | Tempo de primeira resposta e de resolução, volume por dia, hora e canal               | M    | Sonnet | E01        |
| S2-H03 | Custo de mensagens da Meta e de IA por mês                                            | P    | Haiku  | C6         |

**Dá para ver:** entrar em "Proposta" cria tarefa e manda template; teste 10 (gatilho seguro, sem disparo duplicado) passa; painel com período.

### Onda 18 — Pós-venda, follow-up e copiloto (9,5 pts) · cortável

| ID     | Item                                                               | Tam. | Modelo | Depende de |
| ------ | ------------------------------------------------------------------ | ---- | ------ | ---------- |
| S2-F02 | Pós-venda após oportunidade ganha                                  | P    | Haiku  | F01        |
| S2-F03 | Follow-up de lead que parou de responder (respeita janela de 24 h) | M    | Sonnet | F01        |
| S2-G01 | Sugestão de resposta da IA para o atendente                        | M    | Sonnet | C03        |
| S2-G02 | Melhorar texto e resumo da conversa sob demanda                    | P    | Haiku  | C6         |
| S2-G03 | Respostas rápidas com "/", notas internas e menção a colega        | M    | Sonnet | —          |

**Dá para ver:** mensagem sai X dias depois do ganho; rascunho de resposta no campo de texto; menção notifica o colega.

### Onda 19 — Inbox no dia a dia (9,5 pts) · cortável

| ID     | Item                                                               | Tam. | Modelo | Depende de |
| ------ | ------------------------------------------------------------------ | ---- | ------ | ---------- |
| S2-G04 | Buscar nas conversas por texto, pessoa e etiqueta                  | M    | Sonnet | —          |
| S2-G05 | Resolvida, pendente e adiar                                        | P    | Haiku  | —          |
| S2-G06 | Gravar áudio pelo navegador                                        | M    | Sonnet | C9         |
| S2-G07 | Inbox responsivo no celular                                        | M    | Sonnet | —          |
| S2-G08 | Nome do atendente na mensagem, bloquear contato, conteúdo ofensivo | P    | Haiku  | —          |

**Dá para ver:** atender pelo navegador do celular; conversa adiada volta na data.

### Onda 20 — Fechamento: transbordo, guia de ligar o bot e LGPD (6 pts) · cortável

| ID     | Item                                                                                 | Tam. | Modelo | Depende de |
| ------ | ------------------------------------------------------------------------------------ | ---- | ------ | ---------- |
| S2-G09 | Irritação vira transbordo, resposta citada, dividir resposta longa, "ainda está aí?" | M    | Opus   | C01        |
| S2-G10 | Configuração guiada em poucos passos (conectar, empresa, modelo, testar, ligar)      | M    | Sonnet | A13        |
| S2-G11 | Exportar as conversas de um titular (LGPD)                                           | P    | Haiku  | —          |

**Dá para ver:** um tenant novo liga o bot com o modelo do segmento em até 15 min, sem suporte. **Depois dela:** conferir o critério de saída da seção 15 do plano.

## 4. Decisões, contratos e pedidos externos por onda

| Quando           | O que                                                                                                                      | Onde está no plano   |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| Onda 1           | Decidir **D-S2-7** (divisão do trabalho); assinar **C13, C3 v3, C14**; pedir a verificação do Google e publicar a política | Seções 5, 7, 14 e 16 |
| Antes da onda 3  | Alinhar com o dev do Kanban (**D-S2-8**)                                                                                   | Seção 5              |
| Antes da onda 7  | Fechar **D-S2-5** (embeddings); assinar **C11 v2**; confirmar a extensão `vector`                                          | Seções 5, 7 e 14     |
| Antes da onda 8  | Decidir a precedência "parar o bot na etapa" × ferramenta mover etapa (decisão 7 dos ajustes)                              | Ajustes, seção 3     |
| Antes da onda 10 | Assinar **C15**; fechar o limite de turnos de uma rotina sem progresso (decisão 5 dos ajustes)                             | Seção 7; ajustes     |
| Antes da onda 9  | Decidir que a transferência para a equipe vira ferramenta da IA, mantendo as regras por palavra de risco (decisão 6)       | Ajustes, seção 3     |
| Antes da onda 13 | Decidir que preço e composição vêm do catálogo e o RAG fica para FAQ e política (decisão 1)                                | Ajustes, seção 3     |
| Antes da onda 15 | Fechar as decisões 2, 3 e 4 dos ajustes (ordem das fontes, divergência, regenerações da trava de números)                  | Ajustes, seção 3     |
| Antes da onda 12 | Fechar **D-S2-4** (Google Calendar); enviar o template do lembrete à Meta                                                  | Seções 5 e 14        |
| Antes da onda 14 | Fechar **D-S2-6** (PDF)                                                                                                    | Seção 5              |
| Fim da onda 16   | Termo e política citando embeddings e Google Calendar                                                                      | Seção 14             |

## 5. Se o prazo apertar

1. **Primeiro corte:** S2-016, S2-017 e S2-018 (onda 4), 3 pontos.
2. **Segundo corte:** ondas 19 e 20 (G04 a G11), 15,5 pontos.
3. **Terceiro corte:** ondas 17 e 18 (gatilhos, pós-venda, follow-up, copiloto e números), 21 pontos. A09 (onda 10) continua só com "parar o bot".
4. **Corte dos ajustes do bot:** S2-AJ06, S2-AJ05 e S2-AJ11 (3 pontos) saem primeiro e voltam na Sprint 3; depois S2-AJ10 (2,5). **Não cortar** S2-AJ09, S2-AJ04 e S2-AJ08: são as travas de preço e de silêncio do bot.
5. Com **um só desenvolvedor**, o plano prevê que F, G e H vão para a Sprint 3, ou seja, o trabalho termina na onda 16.

## 6. Aviso sobre a conferência

Os `S2-AJxx` vêm de `ajustes-bot-sprint-2.md`, escrito só a partir dos documentos: os pontos marcados "confirmar no código" (RESP-10 e a extração por turno) precisam ser conferidos antes de dimensionar. As sete decisões da seção 3 daquele arquivo ainda são do dono do produto; aqui estão encaixadas na onda em que travam. O `sprint-2_1.md` não foi alterado: ao aprovar, leve os itens e as decisões para o plano.

Os pontos de cada onda foram somados a partir dos tamanhos do plano e fecham em 187,5, igual à seção 12 do plano, mais 27 dos ajustes do bot (214,5). As **dependências** foram checadas onda a onda (nenhuma tarefa depende de outra da mesma onda), e a sugestão de modelo é uma proposta para o dono ajustar. A divisão por repositório (front e back) e as faixas de migrations (`0090` a `0119`) não foram refeitas aqui: valem as da seção 16 do plano.
