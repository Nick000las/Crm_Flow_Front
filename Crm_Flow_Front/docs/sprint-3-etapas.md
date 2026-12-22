# Sprint 3 — Plano por ondas

Status de 16/12/2026. Base: a Sprint 2 concluída (back e front na branch `Sprint3`, migrations aplicadas no Neon até a 0211; a próxima livre é a **0212**). O rascunho `docs/sprint3.txt` foi auditado item a item contra o código; este documento o substitui. Quando houver conflito, vale este.

## 1. Decisões já tomadas (16/12/2026)

| #     | Decisão                                                                                                                                                                                                                                                                  |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| D3-1  | **Instagram inteiro vai para a Sprint 4** (CAN-03, IG-01 a IG-06, CAN-12), como já decidia o `sprint-2_1.md`. Pendência humana: abrir o App Review e a verificação de negócio da Meta agora, porque levam semanas.                                                       |
| D3-2  | **Agendar não move o negócio** (vale a decisão 7 da Sprint 2). Entra só o vínculo da reserva com a oportunidade, para consulta. A opção "mover ao agendar" que existe na ficha da pessoa continua desligada por padrão.                                                  |
| D3-3  | **Canvas visual só com schema e edição**: schema único versionado, validador contra o catálogo do tenant, conversão de texto em grafo e canvas que exibe e edita. **Sem motor de execução**: as rotinas seguem sendo executadas como hoje. O motor fica para a Sprint 4. |
| D3-4  | **Ordem: agenda completa primeiro**, depois equipe e SLA, régua e consulta, canvas, e por último o que é cortável.                                                                                                                                                       |
| D3-5  | **Não criar a tabela `appointments`** do rascunho. O agendamento é `modulo_agenda.reserva` (migration 0143), com trava contra reserva dupla, eventos e Google já ligados. Unidade continua sendo um `recurso` do tipo `unidade`.                                         |
| D3-6  | O worker da agenda segue com `setInterval`; não migrar para BullMQ.                                                                                                                                                                                                      |
| D3-7  | **Ausente** (17/12/2026): o atendente marca disponível ou ausente; fora do horário de atendimento da empresa todos contam como ausentes.                                                                                                                                 |
| D3-8  | **Régua** (17/12/2026): qualquer resposta do cliente cancela todos os passos pendentes.                                                                                                                                                                                  |
| D3-9  | **MET-07** (22/12/2026): o ganho é influenciado se o bot enviou mensagem à pessoa nos 30 dias anteriores.                                                                                                                                                                |
| D3-10 | **MET-13** (22/12/2026): conversa qualificada é a que virou, ou já tinha, oportunidade no CRM.                                                                                                                                                                           |
| D3-11 | **VEN-12** (22/12/2026): o roteiro de retenção dispara quando o cliente pede para cancelar uma reserva; o bot oferece remarcar antes.                                                                                                                                    |
| D3-12 | **SEG-08** (22/12/2026): o expurgo anonimiza (não apaga), nasce desligado e mostra simulação antes de ligar.                                                                                                                                                             |
| D3-13 | **Canvas** (22/12/2026): `@xyflow/react`.                                                                                                                                                                                                                                |
| D3-14 | **Expurgo já existente** (22/12/2026): quem já tem o atendimento continua com a limpeza ligada (18 meses), passando a anonimizar em vez de apagar; empresa nova nasce desligada.                                                                                         |

## 2. Status das ondas

| Onda | Tema                                                        | Status    | Commit back       | Commit front           |
| ---- | ----------------------------------------------------------- | --------- | ----------------- | ---------------------- |
| 1    | Cadastro da agenda no front e arrumação herdada             | Concluída | 70a8e41           | esta entrega           |
| 2    | Agenda na conversa: vínculo, endereço, unidade, anamnese    | Concluída | 5379d67 e 5d0172b | 0d061aa e esta entrega |
| 3    | Link público de autoagendamento e lista de espera           | Concluída | 16ffc3e           | esta entrega           |
| 4    | Equipe: carteira, limite de chats, SLA e vários números     | Concluída | 8d2eeb6 e 45f3b39 | 50c6f9c e esta entrega |
| 5    | Régua, reativação, freio de qualidade, status e consulta    | Concluída | 77d6091           | esta entrega           |
| 6    | Canvas visual (schema, conversão, leitura e edição)         | Concluída | 27837a2           | esta entrega           |
| 7    | Cortável: ROI, expurgo, retenção, leitura de PDF e herdados | Pendente  | —                 | —                      |

**Onda 1, o que ficou de fora (lacunas do back):** preço e anamnese por serviço não existem (o S3-A03 trouxe só as instruções de preparo); o vínculo do profissional com um usuário não tem seletor no front; bloqueio não tem edição na tela. As telas foram validadas só com a API simulada: falta conferir com o back real.

**Onda 3, o que saber:** o link público exige `AGENDA_LINK_TOKEN_KEY` (ou `FORMS_TOKEN_KEY`) no servidor; quem nunca conversou pelo WhatsApp não recebe confirmação, lembrete nem aviso de vaga; quem sabe o telefone de alguém consegue agendar em nome dessa pessoa (os limites contêm o abuso). A lista de espera exige o template `vaga_na_lista_de_espera` para avisar fora da janela de 24 h.

**Onda 4, parte 1 (S3-C01 a S3-C03), o que saber:** o roteamento nasce desligado; o dono liga em Atendimento → Configurações → Equipes e filas (migration 0210, contrato C16 em `docs/bot/contratos.md` do back). Ligado, a conversa nova que o bot não atende e a que o bot passa para a equipe vão para o responsável do cliente no CRM (dono do negócio aberto ou responsável da pessoa); ausente, fora do horário ou no limite, para a pessoa disponível da fila com menos conversas; sem ninguém, ficam na fila sem dono. "Disponível/Ausente" aparece no topo do inbox só com o roteamento ligado. A transferência mostra presença e carga e avisa, sem impedir, quem está no limite. O inbox filtra por fila e "Atribuir a mim" avisa quando passa do limite. Cada número de WhatsApp pode ser ligado a uma fila na tela de canais (S3-C06). Se ninguém puder receber uma conversa reencaminhada, ela fica na fila sem dono e não é roteada de novo sozinha.

**Onda 4, S3-C04 e S3-C05, o que saber:** o prazo de primeira resposta e o reencaminhamento nascem desligados; o dono define em Equipes e filas (migration 0211, contrato C17 no back). O prazo só corre no horário de atendimento, vale só para esperas que começam depois de ligado e para até a primeira resposta de uma pessoa. O reencaminhamento exige o roteamento ligado; a conversa volta para a fila e vai para quem ainda não a deixou passar (padrão: uma vez por espera). O `worker:atendimento` precisa estar rodando para o sino e o reencaminhamento.

## 3. Ondas

Tamanhos: P (até meio dia), M (1 a 2 dias), G (3 dias ou mais). Modelo: quem executa; o teto é Opus.

### Onda 1 — Cadastro da agenda no front e arrumação herdada

O back já tem as rotas de recursos, serviços, expediente, bloqueios e da regra de antecedência. O front só tem a grade, a aba Agendamentos, o Google Calendar e Lembretes. **Sem estas telas o dono não consegue configurar a agenda sozinho.**

| ID     | Item                                                                                                                                                         | Tam. | Modelo | Depende de |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---- | ------ | ---------- |
| S3-A01 | Telas de cadastro da agenda: recursos (profissional, sala, unidade), serviços, expediente semanal, bloqueios e regra de antecedência/limite diário (AG-06)   | G    | Sonnet | —          |
| S3-H01 | Menu lateral só mostra Kanban com o módulo contratado (a entrada não tem `moduleKey`; a chave real é `kanban_universal`) e o Dashboard não erra sem o módulo | P    | Haiku  | —          |
| S3-H02 | Migration 0203: trava no banco para `bot_publicacoes` (`reprovados = 0`), tratando os dados antigos                                                          | P    | Sonnet | —          |
| S3-H03 | Bloqueio de contato também vale para a automação `criar_tarefa` (hoje só `enviar_template` respeita)                                                         | P    | Haiku  | —          |
| S3-H04 | Inbox no celular: a lista de mensagens fica com 40 a 100 px quando cabeçalho, selos e compositor estão abertos                                               | P    | Sonnet | —          |

**Dá para ver:** um dono novo cadastra profissional, serviço, expediente e regra de antecedência sozinho, e o bot passa a oferecer horários.

### Onda 2 — Agenda na conversa

| ID     | Item                                                                                                                                                                                     | Tam. | Modelo | Depende de |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------ | ---------- |
| S3-A02 | AG-02: vincular a reserva à oportunidade (só o vínculo e a consulta, sem mover etapa, conforme D3-2) e mostrar no painel do negócio                                                      | M    | Sonnet | —          |
| S3-A03 | AG-03: endereço, pin e instruções de preparo por serviço (campos novos) e uso na confirmação imediata; a confirmação deixa de nascer desligada no tenant novo                            | M    | Sonnet | A01        |
| S3-A04 | AG-04: lembrete nas duas antecedências (24 h e 2 h) em vez de uma ou outra                                                                                                               | P    | Haiku  | —          |
| S3-A05 | AG-07: filtrar profissionais pela unidade e fazer a pergunta determinística quando há ambiguidade de serviço, profissional ou unidade                                                    | M    | Opus   | A01        |
| S3-A06 | AG-08: enviar a anamnese ao confirmar (hoje o mínimo é 1 h antes) e avisar o profissional quando o cliente preencher                                                                     | M    | Sonnet | —          |
| S3-A07 | SOM-04: modo "Bloqueado" por ferramenta que transborda, além de Nunca faz, Pede aprovação e Faz sozinho; separar `informar_preco` e `aplicar_desconto`                                   | M    | Opus   | —          |
| S3-A08 | VEN-05: o dono sobe a própria logo para o PDF do orçamento. Não havia upload nem para o admin: o PDF já lê `tema.logo` (PNG ou JPEG em data URI, até 200 KB), que nenhuma tela preenchia | P    | Haiku  | —          |

### Onda 3 — Link público e lista de espera

| ID     | Item                                                                                                                                                                                                                          | Tam. | Modelo | Depende de |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------ | ---------- |
| S3-B01 | Link público de autoagendamento por tenant, unidade ou profissional: o cliente escolhe serviço, data e horário; grava na mesma reserva e dispara confirmação, lembrete e anamnese. Reaproveita a página pública do formulário | G    | Opus   | A01, A03   |
| S3-B02 | AG-05: lista de espera. Quando não há vaga, o bot oferece entrar na fila; ao cancelar, avisa os compatíveis por ordem de entrada. Exige um template novo na Meta                                                              | G    | Opus   | A01        |

### Onda 4 — Equipe, SLA e vários números

Itens desenhados juntos: carteira, limite e SLA dependem do mesmo conceito de equipe e de "ausente".

| ID     | Item                                                                                                                                              | Tam. | Modelo | Depende de |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------ | ---------- |
| S3-C01 | Desenho: equipes/filas, presença (ausente) e o responsável do CRM chegando ao atendimento                                                         | M    | Opus   | —          |
| S3-C02 | TRA-08: roteamento por carteira com fallback para a fila quando o responsável está ausente                                                        | M    | Opus   | C01        |
| S3-C03 | EQP-04: limite de chats simultâneos por operador                                                                                                  | M    | Sonnet | C02        |
| S3-C04 | EQP-05: alerta visual de SLA por conversa (selo no inbox e aviso)                                                                                 | M    | Sonnet | C01        |
| S3-C05 | TRA-11: reencaminhar automaticamente quando ninguém responde no prazo                                                                             | M    | Sonnet | C04        |
| S3-C06 | CAN-04: cada número de WhatsApp ligado a uma fila e a um bot padrão (hoje ~60% pronto: o cadastro já aceita vários canais e o bot liga por canal) | M    | Sonnet | C01        |

### Onda 5 — Régua, reativação, freio de qualidade, status e consulta

Reaproveita o módulo `automacoes`; cada novo gatilho exige migration no CHECK de `automacoes_execucoes`.

| ID     | Item                                                                                                                                                                | Tam. | Modelo | Depende de |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------ | ---------- |
| S3-D01 | PRO-07: régua D+0, D+3, D+7 como atalho; a resposta do cliente cancela os passos pendentes do pós-venda; checagem de horário comercial                              | M    | Sonnet | —          |
| S3-D02 | PRO-08: gatilho por data de campo do CRM (retorno, vencimento, renovação), varredura diária e idempotência                                                          | M    | Sonnet | —          |
| S3-D03 | PRO-10: reativação por dias sem interação, disparando template (hoje só detecta e avisa)                                                                            | M    | Sonnet | D02        |
| S3-D04 | PRO-14: freio de qualidade. Assinar `phone_number_quality_update`, estado do número, pausar as automações de envio e avisar o dono (escopo reduzido, sem campanhas) | M    | Opus   | —          |
| S3-D05 | CRM-09: texto público por etapa e ferramenta do bot que responde o status; sem texto, transborda                                                                    | M    | Sonnet | —          |
| S3-D06 | COP-04: barra de consulta à base de conhecimento no inbox (resposta com fonte); as peças `buscarConhecimento` e "Fonte da resposta" já existem                      | M    | Sonnet | —          |

### Onda 6 — Canvas visual (D3-3)

Hoje as rotinas são texto livre conduzido pela IA, sem grafo, e o front não tem biblioteca de canvas. Ordem obrigatória: schema, validador, conversão, canvas só de leitura, edição, rascunho e publicação.

| ID     | Item                                                                                                                                                                                            | Tam. | Modelo | Depende de |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------ | ---------- |
| S3-E01 | CFG-08: schema único versionado de nós e arestas (gatilho, pergunta, condição, ação de CRM, ação de agenda, bloco de IA com escopo, transbordo), tabela e validação contra o catálogo do tenant | G    | Opus   | —          |
| S3-E02 | Conversão do texto da rotina em grafo (e do grafo de volta ao texto), sempre passando pelo mesmo validador                                                                                      | G    | Opus   | E01        |
| S3-E03 | Canvas visual (biblioteca de grafo, a decidir; candidata `@xyflow/react`): abre qualquer fluxo convertido, sem erro, e edita textos, botões e ações                                             | G    | Sonnet | E01        |
| S3-E04 | TST-03: rascunho e publicação das rotinas e gatilhos, reaproveitando a publicação do bot e a conferência                                                                                        | M    | Sonnet | E01        |

**Fora desta sprint:** o motor que executa o grafo de forma determinística (Sprint 4).

### Onda 7 — Cortável

| ID     | Item                                                                                                                     | Tam. | Modelo | Depende de |
| ------ | ------------------------------------------------------------------------------------------------------------------------ | ---- | ------ | ---------- |
| S3-F01 | MET-07: receita influenciada. Definir "influência do bot", somar o valor dos negócios ganhos e mostrar na página Números | M    | Sonnet | —          |
| S3-F02 | MET-13: funil da conversa (iniciada, qualificada, agendada ou orçada, ganha). Definir o que é "qualificada"              | M    | Sonnet | —          |
| S3-F03 | SEG-08: o dono configura o expurgo; anonimizar em vez de apagar, prazo próprio da mídia, simulação e relatório           | M    | Opus   | —          |
| S3-F04 | ENT-05: leitura de PDF enviado pelo cliente (extrator `unpdf` já existe); sem OCR, que depende de provedor               | G    | Opus   | —          |
| S3-F05 | VEN-12: roteiro de retenção no cancelamento; falta definir o que é cancelar serviço ou pacote e o gatilho                | M    | Opus   | —          |
| S3-F06 | Follow-ups: tentar de novo os pulados, incluir conversas além das abertas e respeitar o horário comercial                | M    | Sonnet | D01        |
| S3-F07 | Validade no upload de documentos e por trecho; tela de auditoria da validade da base                                     | M    | Sonnet | —          |
| S3-F08 | Nota interna com edição e histórico (decidir se é editável); criar documento a partir de uma lacuna                      | M    | Sonnet | —          |
| S3-F09 | Gravador: converter o áudio WebM do Chrome antigo (hoje só aviso)                                                        | M    | Sonnet | —          |

## 4. Pendências humanas (fora do código)

- **Instagram (Sprint 4):** abrir o App Review e a Business Verification na Meta agora; leva semanas e é o caminho crítico.
- **Templates na Meta:** `lembrete_de_agendamento` (Sprint 2), os de régua (D+0, D+3, D+7), reativação e lista de espera.
- **Google Cloud:** OAuth e verificação do app, com credenciais reais; a agenda com Google ainda não foi testada em rede.
- **PRO-14:** assinar o campo `phone_number_quality_update` no app da Meta.
- **SEG-08:** decisão jurídica sobre os prazos e sobre apagar ou anonimizar.
- **Sprint 2:** ligar o lembrete por tenant e os 4 comportamentos do bot, e testar no piloto (`docs/runbook-sprint-2-pendencias-humanas.md`, no back).
- **Branches:** as migrations 0105 a 0116 que só existem no Neon (outra branch) colidem com as locais e precisam ser renomeadas ao unir as branches.

## 5. Decisões de produto ainda abertas

Nenhuma. As antigas Q3-2, Q3-3 e Q3-5 a Q3-7 viraram D3-9 a D3-13.

## 6. Critério de saída

- O dono do piloto cadastra profissional, serviço, expediente e regra de antecedência, e o bot agenda, remarca e cancela, com confirmação e lembrete, sozinho.
- O cliente agenda pelo link público e, sem vaga, entra na lista de espera.
- Conversa nova chega ao responsável da carteira, com limite de chats e alerta de SLA.
- A régua e a reativação disparam sem repetir e param quando o cliente responde; a queda de qualidade do número pausa os envios.
- Um fluxo escrito em texto abre no canvas sem erro e a edição passa pelo mesmo validador.
- Docs atualizados e os itens que falharem registrados como Sprint 4.
