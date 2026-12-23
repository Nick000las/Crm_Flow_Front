# Sprint 2 — O bot vira funcionário

> Versão 0.6 — 07/12/2026. Plano completo, **ainda sem divisão entre desenvolvedores** (seção 16 diz como dividir depois). Leia antes: [`README.md`](README.md), [`contratos.md`](contratos.md) e [`sprint-1.md`](sprint-1.md).
> Os IDs (AG-01, VEN-05…) são os da planilha "Bot de Atendimento — Backlog de Features". Itens **NOVO** não estão na planilha. Itens **KOMMO** vêm da comparação com a Kommo (seção 3).
> Esta sprint muda decisões da planilha: agendamento (AG), orçamento (VEN-05) e autonomia por assunto (SOM-04) estavam na Sprint 3 e sobem para a 2. Equipes e filas (EQP) e campanhas em massa (PRO-04 a 06, 13, 16) descem para a 3. Instagram (CAN-03, IG-*) vai para uma sprint própria, a 4.

## 1. Objetivo

O bot deixa de só responder e passa a **agir**: consulta e altera o CRM, agenda, manda arquivo, monta orçamento, segue rotinas escritas pelo dono em linguagem natural e trabalha **sozinho no que o dono liberar**, com aprovação humana no resto.

Ao fim da sprint, uma clínica consegue: o cliente chega pelo WhatsApp, o bot tira dúvidas usando o PDF da tabela de preços, qualifica, oferece horários, agenda, manda o orçamento em PDF, cria a oportunidade na etapa certa e lembra o cliente na véspera. O humano só entra quando a regra manda.

**Fica para a Sprint 3:** campanhas em massa, equipes e filas com distribuição, WhatsApp Flows, vários números, métricas avançadas, Copilot e Analista (Assessor Especializado), construtor visual (CFG-08), régua de mensagens (PRO-07). **Sprint 4:** Instagram completo (Direct, comentário vira DM, palavra-chave, stories).

## 2. Como vamos entregar (ordem de valor)

| Marco                        | Entrega                                                                                                                                                | Usável para quê                                                                      |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| **M0 — Sprint 1 revalidada** | Critério de saída da Sprint 1 conferido item a item, correções do piloto, fluxo CRM × quadro de vendas revisto, funis mais simples e menu lateral novo | Base confiável e fácil de usar antes de dar ações ao bot                             |
| **M1 — Bot que age**         | Ferramentas (C13), rotinas, autonomia por ação, ações no CRM, painel do contato                                                                        | O bot move etapa, cria tarefa e oportunidade, e o dono escolhe o que ele faz sozinho |
| **M2 — Agenda**              | Agenda do negócio, Google Calendar, ferramentas de agendamento, confirmação e lembrete                                                                 | O bot agenda de verdade                                                              |
| **M3 — Conhece e vende**     | RAG (PDF e site), mídia, orçamento em PDF                                                                                                              | O bot responde pelos documentos e manda orçamento                                    |
| **M4 — Gatilhos**            | Automação por etapa do pipeline, follow-up, pós-venda, pesquisa de satisfação                                                                          | O CRM puxa conversa sozinho                                                          |
| **M5 — Inbox e números**     | Copiloto do atendente, polimento do inbox, métricas básicas                                                                                            | Equipe mais rápida e o dono vê o resultado                                           |

M2 e M3 podem andar em paralelo com M1 a partir do contrato C13 assinado. **M4 e M5 são os cortáveis:** se o prazo apertar, saem inteiros sem quebrar o resto.

## 3. O que veio da Kommo

A Kommo é o concorrente de referência. O agente de IA dela combina **fontes de conhecimento** com **ações** (QUANDO acontece X, FAÇA Y), e cada etapa do pipeline pode ligar ou parar um agente. O Digital Pipeline dispara ações quando o lead entra numa etapa (criar tarefa, mandar mensagem, trocar responsável). Fontes aceitas: URL, DOC, DOCX, PDF e texto, mais o catálogo de produtos.

A Matiz não copia o QUANDO→FAÇA engessado: usa **rotinas em linguagem natural + ferramentas com regras em código** (decisão da arquitetura do agente). O resultado para o dono é o mesmo, com menos configuração.

| Função da Kommo                                                                            | Item na Matiz                          | Onde está                                                                                     |
| ------------------------------------------------------------------------------------------ | -------------------------------------- | --------------------------------------------------------------------------------------------- |
| Agente com persona, tom e idioma                                                           | RESP-01, 02                            | Entregue na Sprint 1                                                                          |
| Transcrição de áudio pelo agente                                                           | ENT-02                                 | Entregue na Sprint 1                                                                          |
| Catálogo de produtos como fonte                                                            | S1 (catálogo no contexto)              | Entregue na Sprint 1                                                                          |
| Modo de teste do agente                                                                    | TST-01                                 | Entregue na Sprint 1; casos de teste (TST-02) **nesta sprint**                                |
| Fontes por PDF, DOCX e URL                                                                 | BC-03, BC-02                           | **Nesta sprint** (Bloco C) — estava pendente                                                  |
| Ações do agente: mudar etapa, preencher campo, etiquetas, criar tarefa, trocar responsável | CRM-04, ENT-14, INB-20, CRM-07, CRM-13 | ENT-14 entregue; o resto **nesta sprint** (Bloco A) — CRM-04 estava pendente desde a Sprint 1 |
| Agente diferente por etapa do pipeline e "parar agente" ao entrar numa etapa               | **KOMMO** S2-A09                       | **Nesta sprint** — não existia no backlog                                                     |
| Digital Pipeline: gatilhos ao entrar na etapa                                              | **KOMMO** S2-F01                       | **Nesta sprint** — não existia no backlog                                                     |
| Agendamento pelo agente (Bookings)                                                         | AG-01 a AG-08                          | **Nesta sprint** (Bloco B)                                                                    |
| Modelos de agente prontos por setor                                                        | CFG-03                                 | **Nesta sprint**                                                                              |
| Sugestão de resposta, reescrita e resumo para o atendente                                  | COP-01, 02, 03                         | **Nesta sprint** — COP-01 estava pendente desde a Sprint 1                                    |
| Respostas rápidas, notas internas, gravar áudio                                            | INB-05, 06, 10                         | **Nesta sprint** — INB-05 e 06 estavam pendentes desde a Sprint 1                             |
| Broadcasting (disparo em massa)                                                            | PRO-04, 05, 06, 16                     | Sprint 3 (decisão do dono)                                                                    |
| Origem do anúncio Click-to-WhatsApp e link rastreado                                       | CAN-07, CAN-06                         | **Nesta sprint** — CAN-06 estava pendente desde a Sprint 1                                    |
| Vários agentes por canal ou idioma                                                         | BC-12, ENT-10                          | Sprint 3                                                                                      |
| Instagram no mesmo inbox, comentários e palavras-chave                                     | CAN-03, IG-01 a IG-06                  | Sprint 4                                                                                      |
| Salesbot (construtor visual)                                                               | CFG-08                                 | Sprint 3, como ferramenta secundária                                                          |
| Copilot (preencher a ficha por comando) e Analyst                                          | Assessor Especializado                 | Sprint 3                                                                                      |
| App de celular                                                                             | INB-19 (web responsiva)                | **Nesta sprint**, só o inbox responsivo                                                       |

## 4. Decisões fechadas (07/12/2026)

- **Tema:** "o bot vira funcionário", com os blocos A a E aprovados pelo dono.
- **Instagram:** Sprint 4, dedicada a ele (Direct, comentário vira DM, palavra-chave, stories). O C9 já deixa a porta aberta.
- **Campanhas em massa:** Sprint 3.
- **Autonomia padrão:** a tabela da seção 8, editável pelo dono por ação.
- **Início:** a Sprint 2 começa logo após a Sprint 1, sem esperar semanas de piloto. O Bloco 0 fica como reserva para o que o piloto mostrar durante a sprint.
- **Tudo que é regra do negócio é configuração** (seção 9).
- **Agenda é um módulo do núcleo** (`src/modules/nucleo/agenda`), não do atendimento: a equipe também usa a agenda sem o bot. O atendimento só a consome pelo **C14**.
- **Orçamento é do CRM** (`src/modules/nucleo/crm/orcamentos`), porque é escrita comercial (regra "uma porta só" do README). O bot cria orçamento pelo **C3 v3**.
- **Gatilhos de etapa são um módulo novo do núcleo** (`src/modules/nucleo/automacoes`), que consome o outbox (C1) e chama as APIs públicas dos outros módulos. Serve ao CRM mesmo sem o bot.
- **Rotinas no lugar de "objetivos":** texto em linguagem natural, carregado só quando a conversa pede. O construtor visual não entra.
- **Funis (07/12):** na tela, "pipeline" vira **Funil** e "status" vira **Etapa** (código e API não mudam). O dono escolhe um **modelo** ao criar o funil, e não mais o tipo Vendas ou Atendimento; o tipo continua por trás e a tela explica o efeito. O pipeline "Atendimento" passa a se chamar **Pós-venda**. O quadro de vendas passa a abrir dentro do CRM (CRM → Negócios). Abrir o card mostra o **negócio**, não a ficha da pessoa. Itens S2-007 a S2-018.
- **Navegação (07/12):** menu lateral com os módulos, recolhível, e as seções de cada módulo dentro dele, também recolhíveis. Itens S2-019 e S2-020.
- **Uma configuração, um lugar só:** dias para esfriar e probabilidade de cada etapa são editados só no editor do funil. As outras telas mostram o valor e um link para lá (S2-010).
- **Na dúvida, padrão de mercado** (Kommo, HubSpot, Intercom, Calendly). Registrar no PR qual referência foi usada.

## 5. Decisões abertas

| #      | Decisão                                                                                                                                                                                      | Proposta                                                                                           | Bloqueia            |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------- |
| D-S2-4 | Google Calendar: bidirecional ou só leitura de ocupado?                                                                                                                                      | Bidirecional (padrão Calendly): lê ocupado e grava os agendamentos                                 | S2-B04              |
| D-S2-5 | Provedor de embeddings                                                                                                                                                                       | OpenAI `text-embedding-3-small` (1.536 dimensões), medido no C6                                    | S2-C01              |
| D-S2-6 | Gerar PDF com Chromium headless (HTML com o tema) ou biblioteca leve (pdfkit)                                                                                                                | Chromium no worker: o orçamento usa o mesmo HTML do tema Camaleão                                  | S2-D03              |
| D-S2-7 | Divisão do trabalho: um desenvolvedor, os dois, ou o dono volta ao código                                                                                                                    | Em aberto; a seção 16 traz o corte sugerido                                                        | Seção 16            |
| D-S1-1 | API não oficial do WhatsApp (herdada da Sprint 1)                                                                                                                                            | Continua em aberto                                                                                 | Bloco H da Sprint 1 |
| D-S2-8 | Alinhar com o desenvolvedor do Kanban: o quadro de vendas abre dentro do CRM (S2-012) e ganha zonas de Ganhou e Perdeu (S2-014). O back do Kanban não muda; a tela do quadro de entidade sim | Conversar antes de começar o Bloco 0B; o CRM continua publicando pelo provedor `crm_oportunidades` | S2-012, S2-014      |

## 6. Política de testes desta sprint

Os seis testes da Sprint 1 continuam valendo em todo PR. Entram mais seis, pelo mesmo motivo: falha neles causa dano que não se conserta depois.

7. **Ferramenta só roda se liberada:** ação do bot fora do C2 ou com autonomia `desligada` nunca executa; com autonomia `sombra`, nunca executa sem aprovação.
8. **Sem agendamento duplo:** duas reservas simultâneas no mesmo horário e recurso resultam em uma só (teste de concorrência).
9. **RAG isolado por tenant:** a busca vetorial nunca devolve trecho de outro tenant (RLS na tabela de trechos e filtro por `tenant_id` na consulta).
10. **Gatilho seguro:** respeita opt-out e janela de 24 h, não dispara duas vezes para o mesmo evento (idempotência pelo id do evento do C1) e tem limite de mensagens automáticas por pessoa por dia.
11. **Desconto nunca passa do teto:** o orçamento do bot com desconto acima do limite é recusado no código, não no prompt.
12. **Token do Google criptografado:** o refresh token só é gravado cifrado (KMS) e nunca aparece em log.

## 7. Contratos novos ou alterados

Mesmo rito da Sprint 0: entram em `contratos.md` e são assinados antes do código.

| Contrato                             | Dono                       | Consumidor                          | Resumo                                                                                                                                                                                                      |
| ------------------------------------ | -------------------------- | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **C3 v3** — API pública do CRM       | CRM                        | Atendimento, Automações             | `moverOportunidade`, `criarTarefa`, `atribuirResponsavel`, `etiquetar`, `criarCardServico`, `criarOrcamento`, `obterOrcamentoPdf`, `enviarFormulario`                                                       |
| **C11 v2** — Base de conhecimento    | Atendimento (conhecimento) | Orquestrador                        | `buscarConhecimento(tenantId, pergunta, { limite })` → trechos com `fonteId`, `titulo`, `pontuacao`; só itens dentro da validade                                                                            |
| **C13 — NOVO** Ferramentas do agente | Atendimento (bot)          | Atendimento, Agenda, CRM            | Registro de ferramentas com esquema de entrada (Zod), ação do C2 exigida, nível de autonomia, se precisa de confirmação do cliente e se é reversível (abaixo)                                               |
| **C14 — NOVO** Agenda                | Agenda                     | Atendimento, Automações             | `listarHorariosLivres`, `reservar` (idempotente por chave), `remarcar`, `cancelar`, `obterAgendamento`                                                                                                      |
| **C15 — NOVO** Gatilhos de etapa     | Automações                 | CRM (tela do pipeline), Atendimento | Catálogo de gatilhos (entrou na etapa, ficou X dias parada, oportunidade ganha, sem resposta há X horas) e de ações (enviar template, criar tarefa, trocar responsável, ligar ou parar rotina, mover etapa) |
| **C1 (uso)** — novos eventos         | Atendimento, Agenda        | Automações, Métricas                | `conversa_iniciada`, `transbordo`, `conversa_encerrada` (CRM-12), `agendamento_criado`, `agendamento_cancelado`, `orcamento_enviado`                                                                        |

```js
// C13 — src/modules/nucleo/atendimento/ferramentas/<nome>.ferramenta.js
export default {
  nome: 'mover_oportunidade',
  descricao: 'Move a oportunidade aberta da pessoa para outra etapa do mesmo pipeline.', // vai para o modelo
  entrada: z.object({ etapaId: z.string().uuid(), motivo: z.string().max(200) }),
  acaoC2: 'crm.oportunidade.mover', // permissão exigida do ator BOT
  autonomiaPadrao: 'sombra', // 'desligado' | 'sombra' | 'autonomo'
  confirmarComCliente: false, // true = o bot pergunta "posso confirmar?" antes
  reversivel: true, // false = sempre exige confirmação ou aprovação
  executar: async ({ tenantId, conversaId, pessoaId, entrada, ator }) => {
    /* chama a API pública */
  },
  resumoParaHumano: (entrada, resultado) => 'Moveu para "Orçamento enviado"',
};
```

Regras do C13:

- O modelo só vê as ferramentas liberadas para o tenant **e** para a rotina ativa.
- Toda chamada passa por: validação do esquema → permissão C2 → autonomia → confirmação → execução → auditoria (SEG-05).
- Uma ferramenta não chama outra. Encadeamento é decisão do orquestrador, com limite de 3 chamadas por rodada (anti-loop, SEG-15).

## 8. Autonomia padrão ao ligar o bot

O dono muda cada linha nas Configurações. Na tela, os níveis aparecem como **"Faz sozinho"** (`autonomo`), **"Pede minha aprovação"** (`sombra`) e **"Nunca faz"** (`desligado`).

| Ação                                        | Padrão proposto                      | Por quê                                      |
| ------------------------------------------- | ------------------------------------ | -------------------------------------------- |
| Responder dúvida com a base                 | autônomo                             | Baixo risco e é o maior volume               |
| Coletar dados e gravar campos liberados     | autônomo                             | Já funciona na Sprint 1                      |
| Criar oportunidade, etiquetar, criar tarefa | autônomo                             | Reversível e só interno                      |
| Mover etapa (exceto Ganho e Perdido)        | autônomo                             | Reversível                                   |
| Marcar Ganho ou Perdido                     | sombra                               | Mexe no forecast                             |
| Agendar, remarcar, cancelar                 | autônomo, com confirmação do cliente | É o que o cliente espera de um bot de agenda |
| Enviar arquivo da biblioteca                | autônomo                             | Só arquivos que o dono marcou como enviáveis |
| Enviar orçamento                            | sombra                               | Compromete preço                             |
| Dar desconto                                | desligado                            | Liga só com teto definido (VEN-08)           |

## 9. Configuração e experiência do dono (vale para toda tela da sprint)

O dono de uma clínica configura o bot sozinho, sem suporte. Cada PR com tela de configuração segue estas regras; o revisor confere a lista.

**O que é configuração**

1. **Nada de regra do negócio fixa no código.** Textos, prazos, horários, limites, etapas, modelos, níveis de autonomia, mensagens padrão e gatilhos ficam na configuração do tenant (S2-A18). No código ficam só as **travas de segurança**, que o dono não desliga: teto absoluto de IA, anti-loop, opt-out, LGPD, janela de 24 h, permissões do C2.
2. **Todo valor tem um padrão sensato**, de preferência o padrão de mercado. O tenant começa funcionando com o modelo do segmento (CFG-03); editar é opcional.
3. **Configuração é dado versionado:** esquema Zod por tela, histórico de quem mudou o quê e quando, botão "restaurar versão anterior".

**Onde configurar** 4. **Configurar onde se usa** (padrão HubSpot e Kommo): gatilhos na tela do pipeline, ao lado da etapa; autonomia ao lado de cada ação; disponibilidade dentro da agenda do profissional. As Configurações gerais reúnem tudo, com link para o lugar de origem. 5. **Atalhos a partir do uso:** no rascunho do bot, "corrigir a base" e "virar rotina"; na pergunta sem resposta, "adicionar à base"; na conversa, "criar gatilho parecido". O dono melhora o bot enquanto trabalha.

**Como a tela se comporta** 6. **Linguagem do dono, não técnica:** "Faz sozinho", "Pede minha aprovação", "Nunca faz" em vez de `autonomo`, `sombra`, `desligado`; "quando o cliente…" em vez de "trigger". 7. **Básico na frente, avançado recolhido:** cada tela mostra de 3 a 5 campos; o resto fica em "Opções avançadas". 8. **Prévia antes de valer:** o efeito aparece antes de salvar (CFG-07), mudanças do bot passam por rascunho e publicação (TST-03) e o simulador roda os casos de teste. 9. **Validação na hora, erro que ensina:** a mensagem diz o que fazer ("Defina um teto de desconto para liberar esta ação"), não só o que está errado. 10. **Estado vazio que ensina:** lista vazia mostra um exemplo pronto e o botão "usar este exemplo". 11. **Desfazer em vez de "tem certeza?":** ações reversíveis mostram "desfazer" por alguns segundos; confirmação só para o que não volta (apagar, enviar ao cliente). 12. **Mesmos componentes em todas as telas:** um só editor de regra ("quando… faça…"), um só seletor de pessoa, etapa e campo, no tema Camaleão. 13. **Permissões:** só o DONO edita a configuração do bot, das rotinas, da autonomia e dos gatilhos; o OPERADOR vê e sugere. 14. **Funciona no celular** o que o dono faz no dia a dia: aprovar rascunho, ligar e desligar o bot, mudar autonomia.

## 10. Metas de experiência (como validar cada marco)

Cada marco é validado por **jornadas** com **metas medidas antes e depois**, e não só por "a funcionalidade existe". Toda meta mede três coisas juntas:

- **Eficiência:** cliques ou gestos e tempo para concluir.
- **Eficácia:** a pessoa conclui **sozinha, na primeira tentativa**, sem perguntar nada.
- **Resultado:** o efeito no negócio ou na qualidade do bot.

**Regras**

1. O PR que mexe numa jornada informa na descrição a medida **antes** e **depois** (cliques, tempo, concluiu sozinho).
2. A meta é guia. Se bater o número piorar a clareza, a clareza ganha, e o PR registra o motivo.
3. **Teste com gente de verdade no fim de cada marco:** o dono do piloto (e, se der, mais 2 a 4 pessoas) faz as jornadas enquanto alguém só observa, sem ajudar. O que travar vira item.
4. Contagem de cliques e tempo de máquina podem ser medidos por roteiro automatizado (Playwright); "concluiu sozinho" só se mede com pessoa.

| Marco | Jornada                                                       | Meta                                           |
| ----- | ------------------------------------------------------------- | ---------------------------------------------- |
| Todos | Novo tenant liga o bot com o modelo do segmento               | Em até 15 min, sem suporte                     |
| M0    | Criar lead (pessoa + oportunidade) a partir do quadro         | Até 3 cliques e 20 s                           |
| M0    | Mover oportunidade de etapa                                   | 1 gesto; popup só se a etapa exigir campo      |
| M0    | Ver e editar a pessoa a partir do card                        | Sem sair do quadro                             |
| M0    | Marcar ganho ou perdido com motivo                            | Até 2 cliques                                  |
| M0    | Achar uma oportunidade pelo nome                              | Até 5 s                                        |
| M0    | Criar um funil a partir de um modelo                          | Até 1 min e 4 cliques                          |
| M0    | Adicionar ou renomear uma etapa                               | Até 3 cliques, sem sair do quadro              |
| M0    | Mover um negócio para outro funil                             | Até 3 cliques                                  |
| M0    | Configurar o pós-venda automático                             | Sozinho, na primeira tentativa                 |
| M0    | Achar onde mudar os dias para esfriar                         | Em até 30 s, sozinho; existe um lugar só       |
| M0    | Explicar a diferença entre os funis do próprio negócio        | Sem ajuda, no teste com pessoa                 |
| M0    | Recolher ou expandir o menu lateral                           | 1 clique; a escolha continua no próximo acesso |
| M0    | Chegar a qualquer seção de um módulo                          | Até 2 cliques a partir de qualquer tela        |
| M1    | Escrever, testar e publicar uma rotina                        | Em até 10 min, sozinho                         |
| M1    | Mudar a autonomia de uma ação                                 | Até 2 cliques, na tela onde a ação aparece     |
| M1    | Entender por que o bot fez uma ação                           | Até 2 cliques a partir da conversa             |
| M1    | Aprovar um rascunho do bot                                    | 1 clique ou atalho, também no celular          |
| M1    | Qualidade: rascunhos aprovados sem edição, em dúvidas da base | ≥ 70% antes de sugerir "Faz sozinho"           |
| M1    | Qualidade: ações do bot desfeitas por humano                  | < 5%                                           |
| M1    | Velocidade: primeira resposta do bot (p95)                    | < 10 s, fora a espera das mensagens picadas    |
| M2    | Cliente agenda pelo WhatsApp                                  | Até 4 trocas de mensagem                       |
| M2    | Atendente cria agendamento à mão                              | Até 4 cliques                                  |
| M2    | Profissional conecta o Google Calendar                        | Em até 2 min                                   |
| M2    | Agendamento duplo                                             | Zero (teste 8)                                 |
| M3    | Do upload do PDF ao bot respondendo com ele                   | Até 5 min                                      |
| M3    | Respostas da base com fonte visível ao atendente              | ≥ 90%                                          |
| M3    | Atendente gera e envia um orçamento                           | Até 3 cliques; PDF em até 10 s                 |
| M4    | Criar um gatilho na etapa do pipeline                         | Em até 1 min                                   |
| M5    | Responder com resposta rápida                                 | "/" + até 2 teclas                             |

As metas de qualidade do bot (aprovação sem edição, ações desfeitas) viram números no painel do H01 e continuam medidas depois da sprint.

## 11. Itens da Sprint 2

**Pontos de esforço:** P = 1, M = 2,5, G = 4,5. Estimativa para equilibrar, não um prazo.

### Bloco 0 — Revalidação da Sprint 1 e fluxo CRM × quadro (M0)

A Sprint 1 foi entregue sem teste a fundo, por decisão do dono. Este bloco fecha essa dívida **antes** de o bot ganhar ações, e corrige o fluxo entre o CRM e o quadro de vendas, que o dono acha travado e pouco intuitivo.

| ID     | Item                                                                                                                                                                                                                                     | Tam. | Depende de | Pronto quando                                                                    |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ---------- | -------------------------------------------------------------------------------- |
| S2-001 | **NOVO** revalidar a Sprint 1: percorrer o critério de saída (`sprint-1.md`, seção 13) item a item — M1 a M4, os 6 testes, contratos assinados, docs — e registrar cada falha em `docs/bot/revalidacao-sprint-1.md`                      | M    | —          | Lista de falhas com gravidade (bloqueia, incomoda, cosmético)                    |
| S2-002 | **NOVO** corrigir as falhas que bloqueiam e as do piloto, em lista priorizada pelo dono                                                                                                                                                  | G    | 001        | Nenhuma falha "bloqueia" aberta                                                  |
| S2-003 | **NOVO** roteiro de ponta a ponta automatizado da Sprint 1 (mensagem entra, bot responde em sombra, humano aprova, CRM atualiza)                                                                                                         | M    | 001        | Roda no CI a cada PR                                                             |
| S2-004 | **NOVO** medir custo real de IA por conversa no piloto e ajustar o teto padrão                                                                                                                                                           | P    | C6         | Número documentado para a precificação                                           |
| S2-005 | **NOVO** auditoria do fluxo CRM × quadro de vendas (só investigação, sem código): mapear as jornadas da lista abaixo, contar cliques e telas, comparar com HubSpot, Pipedrive e Kommo e propor mudanças em `docs/ux/fluxo-crm-quadro.md` | M    | —          | Documento com fricções, proposta e antes × depois em cliques, aprovado pelo dono |
| S2-006 | **NOVO** implementar as mudanças aprovadas no S2-005                                                                                                                                                                                     | G    | 005        | As jornadas medidas caem no número de cliques proposto e o dono aprova o fluxo   |

**Jornadas que o S2-005 precisa medir** (do ponto de vista de quem usa todo dia):

1. Chega um lead novo: criar pessoa e oportunidade a partir do quadro e a partir da ficha.
2. Mover a oportunidade de etapa, inclusive quando a etapa exige campo preenchido.
3. Abrir um card no quadro, consultar e editar a pessoa sem perder o lugar no quadro.
4. Ir da ficha da pessoa para a oportunidade no quadro, e do quadro para a ficha.
5. Marcar ganho ou perdido com motivo, e ver o card nascer no funil de Pós-venda.
6. Segunda venda para a mesma pessoa: criar outra oportunidade sem duplicar a pessoa.
7. Encontrar uma oportunidade (busca, filtros, filtro salvo) e trocar entre pipelines.
8. Fazer as tarefas mais comuns pelo celular.

**O que a auditoria confere em cada jornada** (padrão de mercado):

- **Criação rápida no próprio quadro:** botão "+" na coluna, com poucos campos (nome, telefone, valor); o resto completa depois (HubSpot, Pipedrive).
- **Painel lateral em vez de trocar de página:** clicar no card abre a ficha ao lado, com edição no lugar, e fechar volta ao mesmo ponto do quadro (HubSpot, Kommo).
- **Arrastar sem barreira desnecessária:** campo obrigatório só quando a etapa exige, pedido num popup no momento do arraste (Pipedrive, campos obrigatórios por etapa).
- **Uma fonte da verdade:** o card do quadro e a ficha mostram o mesmo dado; editar num reflete no outro na hora, sem recarregar.
- **Ganho e perdido em um gesto:** botões no card ou zona de soltar no rodapé do quadro, com motivo em lista (Pipedrive).
- **Caminho de volta sempre visível:** link da oportunidade para a ficha e da ficha para o card, com o nome do pipeline e da etapa.
- **Estados vazios e mensagens que ensinam,** conforme a seção 9.
- **Medida objetiva:** cliques e telas por jornada, antes e depois. Meta: criar lead em até 3 cliques, mover etapa em 1 gesto, abrir e editar a pessoa sem sair do quadro.

Prompt para o agente de código, para colar como está:

```text
Leia docs/bot/sprint-2.md, item S2-005, e as regras da seção 9. Sem escrever código, audite o fluxo entre o CRM (ficha, tabela) e o quadro de vendas (kanban-universal) no estado atual da main. Para cada uma das 8 jornadas listadas no item: descreva o caminho atual passo a passo com os arquivos e componentes envolvidos, conte cliques e trocas de tela, aponte onde o usuário trava ou se perde, e compare com HubSpot, Pipedrive e Kommo. Entregue docs/ux/fluxo-crm-quadro.md com: (1) mapa atual de cada jornada, (2) fricções em ordem de gravidade, (3) proposta de mudança por jornada com o antes e depois em cliques, (4) o que a mudança toca no código (módulo, componente, API pública) e o risco de conflito com o módulo kanban-universal. Não altere nada; pare e me mostre o documento.
```

O S2-005 continua valendo para as jornadas de uso diário. As mudanças de estrutura que já foram decididas (Bloco 0B) não esperam a auditoria: o S2-005 mede o antes delas, e o S2-006 fica para o que sobrar.

### Bloco 0B — Funis mais simples (M0)

Hoje o dono escolhe entre dois tipos de pipeline (Vendas e Atendimento) sem ver o que o tipo muda, edita a estrutura longe do quadro, cria funil que nasce vazio e encontra a mesma configuração em quatro telas. Este bloco segue o padrão de Pipedrive, Kommo, HubSpot e RD Station: editar o funil a partir do quadro, modelos prontos, Ganho e Perdido fixos no fim e tudo de um funil numa tela só.

| ID     | Item                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Tam. | Depende de  | Pronto quando                                                                                                                                                         |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S2-007 | **NOVO** nomes na tela: "pipeline" vira **Funil** e "status" vira **Etapa** em menus, títulos, botões, mensagens de erro e e-mails. Código, rotas e chaves não mudam                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | P    | —           | Busca no front não acha "pipeline" nem "status" em texto visível ao usuário                                                                                           |
| S2-008 | **NOVO** criar funil por **modelo**: Vendas simples; Clínica com agendamento (Novo contato, Qualificado, Consulta agendada, Compareceu, Fechou tratamento); Serviço com orçamento (Novo, Orçamento enviado, Negociação, Fechado); Pós-venda; Em branco. Cada modelo já traz probabilidade e dias para esfriar por etapa e diz em uma frase o efeito ("Ganhar aqui conta como venda: a pessoa vira Cliente e entra na previsão"). O tipo Vendas/Atendimento continua no banco, escolhido pelo modelo. O "Atendimento" de fábrica passa a se chamar **Pós-venda** (migração do nome nos tenants que não o renomearam). Os modelos ficam na configuração (S2-A18), não no código                                                                                          | M    | A18         | Dono cria um funil de clínica em até 1 min e 4 cliques; nenhum funil novo nasce só com Novo, Ganho e Perdido                                                          |
| S2-009 | **NOVO** **editor de funil único**, aberto pelo lápis ao lado do seletor de funil no próprio quadro (e também em Configurações → Funis). Mostra as etapas como colunas, com "+" entre elas para inserir, arrastar para reordenar e clique para editar. Abas: **Etapas** (nome, cor, probabilidade, dias para esfriar, campos obrigatórios para entrar), **Cartão** (o que aparece no card), **Automações** (S2-011 e, depois, os gatilhos do Bloco F) e **Acesso** (quem vê, a visibilidade D4 de hoje). **Ganho** e **Perdido** ficam fixos no fim: renomeáveis, nunca removidos, o que elimina o erro de "precisa de um status em cada categoria". Etapa em uso só se desativa, com a mensagem dizendo quantos negócios estão nela e um botão "Mover negócios para…" | G    | 007         | Adicionar ou renomear etapa a partir do quadro em até 3 cliques, sem trocar de tela                                                                                   |
| S2-010 | **NOVO** **dias para esfriar e probabilidade num lugar só**: hoje os dias ficam em Configurações → Qualidade ("Lead esfriando", por status) e a probabilidade em Configurações → Pipelines, além da sugestão ao criar o funil. Passam a ser editados só na aba Etapas do S2-009. A tela de Qualidade mantém o liga/desliga do "esfriando" e as notificações, e mostra os dias por etapa **só para leitura**, com o link "Editar no funil". O Forecast faz o mesmo com a probabilidade. Um único service grava os dois valores; a rota antiga passa a chamá-lo (sem quebrar contrato). Migração sem perder nenhum valor já configurado                                                                                                                                  | M    | 009         | Existe uma única tela onde se editam dias para esfriar; teste confere que a rota antiga e o editor gravam no mesmo lugar; o dono acha onde mudar em até 30 s, sozinho |
| S2-011 | **NOVO** pós-venda automático configurado **no funil de origem**, na aba Automações: "Quando ganhar, criar negócio no funil [Pós-venda], na etapa [X], com o responsável [da pessoa / fixo / ninguém]". Hoje a regra fica no funil de destino. Mesmo back (só muda onde a tela mostra); o funil de destino mostra "Recebe negócios de: Vendas" com link                                                                                                                                                                                                                                                                                                                                                                                                                | P    | 009         | Dono configura sozinho, na primeira tentativa                                                                                                                         |
| S2-012 | **NOVO** **quadro dentro do CRM**: menu CRM → **Negócios**, com alternância **Quadro \| Lista**, seletor de funil no topo e o lápis do S2-009. A lista é a lista de oportunidades (hoje só existe a de pessoas; usa o mesmo filtro e as views). O módulo Kanban continua com os quadros da equipe; os quadros de funil deixam de aparecer na galeria dele (ou aparecem com atalho para o CRM, a combinar na D-S2-8)                                                                                                                                                                                                                                                                                                                                                    | M    | D-S2-8      | Do menu ao quadro do funil em 1 clique; o quadro de vendas não aparece misturado aos quadros de projeto                                                               |
| S2-013 | **NOVO** **card abre o negócio**: clicar no card abre um painel lateral com a oportunidade (título, valor, etapa, responsável, data prevista, próxima tarefa, histórico) e um resumo da pessoa (nome, telefone, etiquetas, botão "Abrir conversa"), com o link "Abrir ficha completa". Editar no painel reflete no card na hora (tempo real que já existe). Fechar volta ao mesmo ponto do quadro                                                                                                                                                                                                                                                                                                                                                                      | M    | 012         | Ver e editar o negócio e a pessoa sem sair do quadro                                                                                                                  |
| S2-014 | **NOVO** **Ganhou e Perdeu em um gesto**: ao arrastar um card, aparecem no rodapé duas faixas, **Ganhou** e **Perdeu** (padrão Pipedrive); o painel do S2-013 tem os mesmos dois botões. Perdeu abre a lista de motivos. As etapas de ganho e perda saem do quadro como colunas e ganham um filtro "Ganhos / Perdidos" no topo. Mesmo service de status de hoje                                                                                                                                                                                                                                                                                                                                                                                                        | M    | 012, D-S2-8 | Ganhar ou perder em 1 gesto, com motivo em até 2 cliques                                                                                                              |
| S2-015 | **NOVO** **mover para outro funil**: ação no card e no painel, escolhendo funil e etapa de destino. Passa pelo service único de oportunidade (regras de obrigatoriedade do destino, outbox, histórico "Movido de Vendas para Pós-venda"). Hoje o card só se move dentro do próprio funil                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | M    | 009         | Mover em até 3 cliques; teste de obrigatoriedade e de evento passa                                                                                                    |
| S2-016 | **NOVO** etapa **Entrada**, opcional por funil (padrão Kommo, "Leads recebidos"): contatos novos do WhatsApp e de formulário caem nela, e a equipe ou o bot aceita (vai para a primeira etapa) ou descarta. É o destino padrão das oportunidades criadas pelo bot (C3 v3) quando o dono liga                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | P    | 009         | Contato novo do WhatsApp aparece na Entrada; aceitar e descartar em 1 clique                                                                                          |
| S2-017 | **NOVO** limite de funis pelo **plano**, não mais pela constante fixa de 5 no código; o número vem da configuração do tenant. A tela de criar funil explica quando vale criar outro ("Crie outro funil só se o processo tiver etapas diferentes; para separar equipes, use o Acesso")                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | P    | A18         | Mudar o limite de um tenant não exige deploy                                                                                                                          |
| S2-018 | **NOVO** **duplicar funil**, copiando etapas, valores por etapa, automações e acesso                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | P    | 009         | Funil duplicado funciona sem ajuste                                                                                                                                   |

### Bloco 0C — Navegação (M0)

| ID     | Item                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Tam. | Depende de | Pronto quando                                                                                                             |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ---------- | ------------------------------------------------------------------------------------------------------------------------- |
| S2-019 | **NOVO** **menu lateral dos módulos**: cada módulo contratado aparece com ícone e nome (CRM, Atendimento, Agenda, Kanban, Configurações); módulo não contratado não aparece. Um botão no rodapé do menu (e o atalho `[`) **recolhe para só os ícones**, com o nome em dica ao passar o mouse. A escolha fica salva **por usuário no servidor** (segue em outro navegador e no celular). No celular, o menu vira gaveta que abre pelo ícone ☰ e fecha ao escolher                                                                                                                                                                           | M    | —          | Recolher e expandir em 1 clique; a escolha continua depois de sair e entrar de novo; nenhum módulo não contratado aparece |
| S2-020 | **NOVO** **seções do módulo dentro do menu**: cada módulo abre um grupo com as suas seções (ex.: CRM → Negócios, Pessoas, Formulários, Previsão; Atendimento → Conversas, Assistente, Base de conhecimento; Agenda → Agenda, Serviços, Profissionais). O grupo **abre e fecha** pela seta ao lado do nome, e o menu lembra quais grupos estavam abertos (por usuário). A seção atual fica destacada e o grupo dela abre sozinho. Com o menu recolhido, passar o mouse no ícone mostra as seções numa lista flutuante. As configurações de cada módulo ficam no fim do próprio grupo ("Configurar CRM"), além da tela geral de Configurações | M    | 019        | Chegar a qualquer seção de qualquer módulo em até 2 cliques; o grupo da tela atual sempre aparece aberto                  |

Prompt para o agente de código, para colar como está:

```text
Leia docs/bot/sprint-2.md, seções 4, 9 e 10 e os Blocos 0B e 0C (itens S2-007 a S2-020), e os docs docs/crm-oportunidades-e-pipelines.md, docs/crm-quadro-comercial.md, docs/crm-qualidade-e-produtividade.md, docs/crm-forecast.md e docs/kanban.md. Antes de escrever código, entregue em docs/ux/funis-e-navegacao.md: (1) para cada item, os arquivos de back e de front que ele toca; (2) as rotas que mudam e como a rota antiga continua funcionando; (3) a migração de dados do S2-008 (nome "Atendimento" para "Pós-venda") e do S2-010 (dias para esfriar e probabilidade num só service), dizendo como garantir que nenhum valor configurado se perde; (4) o que toca em src/modules/nucleo/kanban-universal e precisa ser combinado com o desenvolvedor do Kanban (decisão D-S2-8); (5) a medida atual, em cliques, das jornadas de M0 da seção 10. Não altere o módulo kanban-universal. Pare e me mostre o documento antes de implementar.
```

### Bloco A — Bot que age (M1)

| ID     | Item                                                                                                                                                                               | Tam. | Depende de | Pronto quando                                                    |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ---------- | ---------------------------------------------------------------- |
| S2-A01 | **C13** registro e execução de ferramentas no orquestrador (validação, C2, autonomia, confirmação, auditoria)                                                                      | G    | C13        | Teste 7 passa                                                    |
| S2-A02 | **RESP-05** rotinas em linguagem natural: título, quando usar, passo a passo, ferramentas permitidas                                                                               | G    | A01        | O dono escreve "Orçamento de transplante" e o bot segue          |
| S2-A03 | **NOVO** seleção de rotina: o orquestrador escolhe a rotina pela descrição "quando usar" e carrega só ela                                                                          | M    | A02        | No máximo uma rotina ativa por conversa, registrada na auditoria |
| S2-A04 | **CRM-04** ferramenta mover etapa (Ganho e Perdido com regra própria)                                                                                                              | M    | A01, C3 v3 | Oportunidade muda de etapa pela conversa                         |
| S2-A05 | **CRM-07, CRM-13** ferramentas criar tarefa e atribuir responsável                                                                                                                 | P    | A01, C3 v3 | Tarefa aparece para o atendente                                  |
| S2-A06 | **CRM-10** ferramenta abrir card no pipeline de serviço                                                                                                                            | P    | A01, C3 v3 | Card nasce no pipeline escolhido                                 |
| S2-A07 | **INB-20** etiquetas de conversa e ferramenta etiquetar                                                                                                                            | P    | A01        | Filtro por etiqueta no inbox                                     |
| S2-A08 | **SOM-04** autonomia por ação (seção 8) e **SOM-09** modo observação                                                                                                               | G    | A01        | Cada ação respeita o nível escolhido                             |
| S2-A09 | **KOMMO** rotina ou bot por etapa do pipeline; "parar o bot" ao entrar numa etapa                                                                                                  | M    | A02, C15   | Lead em "Negociação" fica só com humano                          |
| S2-A10 | **VEN-08** teto de desconto e **NOVO** validação de valores das ferramentas em código                                                                                              | M    | A01        | Teste 11 passa                                                   |
| S2-A11 | **VEN-03, VEN-07** recomendar produto pela necessidade e respostas aprovadas para objeções (como rotinas prontas)                                                                  | P    | A02        | Duas rotinas de exemplo funcionando                              |
| S2-A12 | **RESP-13** rotina pode mandar botões e listas (C9)                                                                                                                                | P    | A02        | Passo com botões no WhatsApp                                     |
| S2-A13 | **CFG-03** modelos prontos por segmento: clínica, estúdio de tatuagem, genérico (rotinas, FAQ e campos)                                                                            | M    | A02        | O dono aplica um modelo e edita                                  |
| S2-A14 | Tela de rotinas, ferramentas e autonomia, com **CFG-07** prévia ao editar                                                                                                          | M    | A02, A08   | O dono configura tudo sem suporte                                |
| S2-A15 | **SOM-03, SOM-05** rejeitar com motivo e taxa de aprovação sem edição por ação                                                                                                     | M    | A08        | O dono vê o acerto antes de liberar autonomia                    |
| S2-A16 | **TST-02, TST-03** casos de teste com resposta esperada; rascunho e publicação das configurações                                                                                   | M    | A14        | Publicar roda os casos antes                                     |
| S2-A18 | **NOVO** camada de configuração por tenant: esquema Zod versionado, valores padrão por segmento, leitura em cache invalidada na edição, histórico com "restaurar versão" (seção 9) | M    | —          | Toda tela de configuração da sprint usa essa camada              |
| S2-A17 | **TST-04, TST-05** testar no próprio WhatsApp e 👍/👎 por resposta                                                                                                                 | P    | A16        | Números de teste não gravam no CRM                               |

### Bloco B — Agenda (M2)

| ID     | Item                                                                                                                                                               | Tam. | Depende de | Pronto quando                                    |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---- | ---------- | ------------------------------------------------ |
| S2-B01 | **NOVO** módulo `agenda`: recursos (profissional, sala, unidade), serviços com duração e intervalo, expediente, bloqueios, **AG-06** antecedência e limite por dia | G    | —          | RLS e os três gates passam                       |
| S2-B02 | **C14** disponibilidade e reserva com trava contra duplo agendamento                                                                                               | M    | B01        | Teste 8 passa                                    |
| S2-B03 | Tela da agenda (dia e semana, por recurso), criar e mover agendamento à mão                                                                                        | G    | B01        | A equipe usa sem o bot                           |
| S2-B04 | **NOVO** sincronização com o Google Calendar (OAuth por usuário, lê ocupado, grava agendamentos)                                                                   | G    | B02        | Evento no Google bloqueia o horário na Matiz     |
| S2-B05 | **AG-01, AG-02, AG-07** ferramentas: oferecer horários, agendar, remarcar, cancelar, escolher profissional e serviço                                               | M    | B02, A01   | O bot agenda com confirmação do cliente          |
| S2-B06 | **AG-03, AG-04** confirmação e lembrete com botões confirmar e remarcar (template de utilidade)                                                                    | M    | B05, C10   | Lembrete sai na véspera; "remarcar" volta ao bot |
| S2-B07 | **AG-08** anamnese antes da consulta (usa S2-E02)                                                                                                                  | P    | B05, E02   | Link pessoal enviado X horas antes               |
| S2-B08 | **NOVO** agendamento aparece na ficha da pessoa e pode mover a oportunidade                                                                                        | P    | B02, C3 v3 | Atividade na linha do tempo                      |

### Bloco C — Base de conhecimento com RAG (M3)

| ID     | Item                                                                                                        | Tam. | Depende de | Pronto quando                                    |
| ------ | ----------------------------------------------------------------------------------------------------------- | ---- | ---------- | ------------------------------------------------ |
| S2-C01 | **BC-03** subir PDF, DOCX e TXT (B2), extrair texto, dividir em trechos, gerar embeddings (pgvector) em job | G    | C5, C6     | Documento vira trechos pesquisáveis; custo no C6 |
| S2-C02 | **BC-02** importar página do site por URL (limite de páginas por tenant)                                    | M    | C01        | Conteúdo do site entra como fonte                |
| S2-C03 | **C11 v2** busca híbrida (vetor + texto) usada pelo orquestrador                                            | M    | C01        | Teste 9 passa                                    |
| S2-C04 | **BC-06** mostrar ao atendente a fonte de cada resposta                                                     | P    | C03        | Rascunho mostra "Tabela de preços, p. 2"         |
| S2-C05 | **BC-10** validade da informação (promoção até dia X)                                                       | P    | C03        | Depois da data o trecho some da busca            |
| S2-C06 | **BC-07, MET-11** perguntas sem resposta agrupadas viram sugestão de conteúdo                               | M    | C03        | Lista com "adicionar à base"                     |

### Bloco D — Orçamento e arquivos (M3)

| ID     | Item                                                                                                                      | Tam. | Depende de    | Pronto quando                            |
| ------ | ------------------------------------------------------------------------------------------------------------------------- | ---- | ------------- | ---------------------------------------- |
| S2-D01 | **RESP-12** biblioteca de arquivos enviáveis (foto, PDF, localização) e ferramenta enviar arquivo                         | M    | A01, C9       | O bot manda o cardápio quando pedem      |
| S2-D02 | **VEN-05** orçamento no CRM: itens do catálogo, quantidade, desconto dentro do teto, validade, vínculo com a oportunidade | G    | C3 v3, A10    | Orçamento salvo na oportunidade          |
| S2-D03 | PDF do orçamento com a marca do tenant (tema Camaleão)                                                                    | M    | D02, D-S2-6   | PDF gerado no worker e guardado no B2    |
| S2-D04 | Ferramenta montar e enviar orçamento; aceite pela conversa move a oportunidade                                            | M    | D02, D03, A04 | "Aceito" leva à etapa configurada        |
| S2-D05 | **ENT-04** entender imagens (print, comprovante, foto do produto)                                                         | M    | C6            | Comprovante de Pix vira nota na conversa |

### Bloco E — CRM e visão 360 (M1)

| ID     | Item                                                                                   | Tam. | Depende de | Pronto quando                              |
| ------ | -------------------------------------------------------------------------------------- | ---- | ---------- | ------------------------------------------ |
| S2-E01 | **CRM-12** eventos da conversa no outbox (C1)                                          | M    | C1         | Automações e métricas leem os eventos      |
| S2-E02 | **CRM-08** enviar anamnese pela conversa e saber quando foi preenchida                 | P    | E01, C3 v3 | Bot recebe o evento de preenchida          |
| S2-E03 | **INB-04** painel lateral com dados da pessoa, etiquetas, oportunidades e agendamentos | M    | C3 v3, B02 | Editar sem sair da conversa                |
| S2-E04 | **INB-16** histórico completo da pessoa                                                | P    | E03        | Conversas anteriores em ordem              |
| S2-E05 | **CAN-06, CAN-07** link wa.me com origem e origem do anúncio Click-to-WhatsApp         | P    | —          | Origem gravada na pessoa e na oportunidade |
| S2-E06 | **VEN-02** pontuação do lead pela conversa (0 a 100)                                   | M    | C01        | Nota visível no card e no painel           |

### Bloco F — Gatilhos de etapa (M4, cortável)

| ID     | Item                                                                                                  | Tam. | Depende de | Pronto quando                                                     |
| ------ | ----------------------------------------------------------------------------------------------------- | ---- | ---------- | ----------------------------------------------------------------- |
| S2-F01 | **KOMMO** módulo `automacoes`: gatilhos por etapa do pipeline (C15), configurados na tela do pipeline | G    | C15, E01   | Entrar em "Proposta" cria tarefa e manda template; teste 10 passa |
| S2-F02 | **PRO-11** pós-venda após oportunidade ganha (gatilho pronto)                                         | P    | F01        | Mensagem sai X dias depois do ganho                               |
| S2-F03 | **VEN-10** follow-up de lead que parou de responder (gatilho por tempo)                               | M    | F01        | Respeita janela de 24 h e template                                |
| S2-F04 | **PRO-09** pesquisa de satisfação após o atendimento                                                  | P    | E01        | Nota gravada na conversa                                          |

### Bloco G — Inbox e copiloto (M5)

| ID     | Item                                                                                                                      | Tam. | Depende de | Pronto quando                      |
| ------ | ------------------------------------------------------------------------------------------------------------------------- | ---- | ---------- | ---------------------------------- |
| S2-G01 | **COP-01** sugestão de resposta da IA para o atendente                                                                    | M    | C03        | Rascunho no campo de texto         |
| S2-G02 | **COP-02, COP-03** melhorar texto e resumo da conversa sob demanda                                                        | P    | C6         | Dois botões no editor              |
| S2-G03 | **INB-05, INB-06, INB-07** respostas rápidas com "/", notas internas e menção a colega                                    | M    | —          | Menção notifica o colega           |
| S2-G04 | **INB-13** buscar nas conversas                                                                                           | M    | —          | Busca por texto, pessoa e etiqueta |
| S2-G05 | **INB-15** resolvida, pendente e adiar                                                                                    | P    | —          | Conversa adiada volta na data      |
| S2-G06 | **INB-10** gravar áudio pelo navegador                                                                                    | M    | C9         | Áudio chega como mensagem de voz   |
| S2-G07 | **INB-19** inbox responsivo no celular                                                                                    | M    | —          | Atender pelo navegador do celular  |
| S2-G08 | **INB-21, CAN-13, SEG-12** nome do atendente na mensagem, bloquear contato, conteúdo ofensivo                             | P    | —          | Os três configuráveis              |
| S2-G09 | **ENT-09, ENT-13, RESP-07, RESP-15** irritação vira transbordo, resposta citada, dividir resposta longa, "ainda está aí?" | M    | C01        | Cada um com caso no simulador      |
| S2-G10 | **CFG-01** configuração guiada em poucos passos (conectar, empresa, modelo do segmento, testar, ligar)                    | M    | A13        | Novo tenant liga o bot sem suporte |
| S2-G11 | **SEG-07** exportar as conversas de um titular (a exclusão já existe)                                                     | P    | —          | Arquivo gerado para o pedido LGPD  |

### Bloco H — Números do bot (M5)

| ID     | Item                                                                                               | Tam. | Depende de | Pronto quando         |
| ------ | -------------------------------------------------------------------------------------------------- | ---- | ---------- | --------------------- |
| S2-H01 | **MET-01, MET-02, MET-06** resolução pelo bot, transbordo e motivos, leads e oportunidades gerados | M    | E01        | Painel com período    |
| S2-H02 | **MET-03, MET-04** tempo de primeira resposta e de resolução, volume por dia, hora e canal         | M    | E01        | Gráficos no painel    |
| S2-H03 | **MET-09** custo de mensagens da Meta e de IA por mês                                              | P    | C6         | Valor em R$ no painel |

## 12. Esforço

| Bloco                                | Itens  | Pontos    |
| ------------------------------------ | ------ | --------- |
| 0 — Revalidação e fluxo CRM × quadro | 6      | 17,5      |
| 0B — Funis mais simples              | 12     | 24,5      |
| 0C — Navegação                       | 2      | 5         |
| A — Bot que age                      | 18     | 42        |
| B — Agenda                           | 8      | 23        |
| C — Conhecimento                     | 6      | 14        |
| D — Orçamento e arquivos             | 5      | 14,5      |
| E — CRM e visão 360                  | 6      | 10,5      |
| **Núcleo (0 a E)**                   | **63** | **151**   |
| F — Gatilhos de etapa (cortável)     | 4      | 9         |
| G — Inbox e copiloto (cortável)      | 11     | 21,5      |
| H — Números (cortável)               | 3      | 6         |
| **Total**                            | **81** | **187,5** |

O núcleo ficou cerca de 35% maior que a Sprint 1 (~112 pontos) por causa da revalidação, dos funis e da navegação. Se faltar tempo, os primeiros cortes do Bloco 0B são S2-016 (Entrada), S2-017 (limite pelo plano) e S2-018 (duplicar), 3 pontos ao todo, que vão para a Sprint 3 sem quebrar o resto. Com um só desenvolvedor, F, G e H tendem a ir para a Sprint 3; com dois, cabem F, H e parte de G.

## 13. Vão para a Sprint 3 e para a Sprint 4

- **Campanhas em massa:** PRO-04 disparo para segmento, PRO-05 estimativa de custo, PRO-06 agendar, PRO-13 qualidade do número, PRO-15 limite de frequência, PRO-16 relatório.
- **Canais:** CAN-04 vários números, ENT-07 WhatsApp Flows.
- **Equipe:** EQP-02, 03, 04, 05, 07, 08, TRA-04, TRA-08, TRA-09, TRA-11, INB-14, INB-17.
- **IA:** ENT-05, ENT-10, BC-08, BC-09, BC-12, BC-13, COP-04, COP-05, SOM-06, OPS-04, Copilot e Analista (Assessor Especializado).
- **Vendas e campanhas:** VEN-06, VEN-11, VEN-12, PRO-07, PRO-08, PRO-10, PRO-14, PRO-17.
- **Métricas:** MET-05, 07, 08, 10, 12, 13 e OPS-10.
- **Outros:** INB-18, SEG-06, TST-06, CFG-08 e CAN-02 (Embedded Signup, quando a Matiz for Tech Provider).
- **Sprint 4 — Instagram:** CAN-03 Direct no inbox, IG-01 comentário vira DM por palavra-chave, IG-02 respostas a stories e menções, IG-03 janela de 24 h e tag Human Agent, IG-04 janela de 7 dias do Click-to-Direct, IG-05 ice breakers, IG-06 palavra-chave no Direct, CAN-12 unir a mesma pessoa entre WhatsApp e Instagram.
- **Backlog:** AG-05, CAN-05, ENT-11, COP-06, PRO-19.

## 14. Antes de começar

- **Verificação do app no Google** para o escopo do Calendar. Sem ela o app funciona para poucos usuários de teste, com tela de aviso: dá para o piloto, mas a fila é lenta, então pedir já.
- **Tela de consentimento OAuth** com a política de privacidade publicada em `matiz.site`.
- **Termo e política** citando embeddings no provedor de IA e o Google Calendar.
- **Template de utilidade** do lembrete de agendamento aprovado na Meta antes do S2-B06.
- **Extensão `vector`** confirmada no Neon do ambiente de produção.

## 15. Critério de saída

- [ ] M0: critério de saída da Sprint 1 conferido, nenhuma falha "bloqueia" aberta, e o fluxo CRM × quadro aprovado pelo dono com as jornadas medidas antes e depois.
- [ ] M0: o dono do piloto cria um funil por modelo, ajusta uma etapa e os dias para esfriar a partir do quadro, e liga o pós-venda automático, **sozinho**; o menu lateral recolhe e lembra a escolha.
- [ ] M1: o bot move etapa, cria tarefa e oportunidade por rotina, e cada ação respeita a autonomia escolhida.
- [ ] M2: um cliente agenda, recebe confirmação e lembrete, e o evento aparece no Google Calendar.
- [ ] M3: o bot responde por um PDF enviado pelo dono, com a fonte visível, e manda um orçamento em PDF.
- [ ] M4 (se entrou): um gatilho de etapa manda template e cria tarefa, sem disparar duas vezes.
- [ ] O dono do piloto configura uma rotina, a agenda e um gatilho **sozinho, sem ajuda**, e o que travou vira item da Sprint 3.
- [ ] As metas da seção 10 foram medidas no fim de cada marco; as que falharam viraram itens da Sprint 3 ou têm o motivo registrado.
- [ ] Os 12 testes da seção 6 passam. Contratos C3 v3, C11 v2, C13, C14 e C15 assinados.
- [ ] Docs atualizados (`atendimento.md`, `agenda.md`, `automacoes.md`, `crm-*.md`).

## 16. Quando dividir

Se forem dois desenvolvedores, o corte com menos fronteira cruzada é:

|                      | Desenvolvedor 1 — "o cérebro"                        | Desenvolvedor 2 — "o negócio"                                                      |
| -------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Blocos               | 0 (S2-001 a 004), A, C, G01, G02, G09, H             | 0 (S2-005 e 006), B, D, E, F, G restante                                           |
| Pastas               | `atendimento/{bot,ferramentas,rotinas,conhecimento}` | `nucleo/agenda`, `nucleo/automacoes`, `nucleo/crm/orcamentos`, `atendimento/inbox` |
| Contratos que é dono | C11 v2, C13                                          | C3 v3, C14, C15                                                                    |

O Desenvolvedor 1 consome C3 v3 e C14 para criar as ferramentas; o 2 consome C13 para registrar as ferramentas de agenda e orçamento. Por isso **C13, C3 v3 e C14 são assinados no primeiro dia**.

**Módulo `kanban-universal`:** na Sprint 1 ele ficou fora da frente do bot. O S2-006 é a exceção: quem o fizer mexe no quadro, num PR próprio, revisado pelo dono e por quem desenvolveu o Kanban.

**Migrations:** a Sprint 2 usa a faixa `0090` a `0119`. Dividindo: Desenvolvedor 1 `0090–0104`, Desenvolvedor 2 `0105–0119`.

## 17. Depois da Sprint 2: metas de experiência para todo o software

Ao concluir a Sprint 2, aplicar o método da seção 10 ao produto inteiro (CRM, quadros, formulários, configurações, atendimento), usando a documentação que já descreve cada módulo e como eles se comunicam. É uma etapa curta, de investigação e medição, antes da Sprint 3.

**Como fazer**

1. **Catálogo de jornadas:** a partir dos docs de cada módulo, listar as jornadas de quem usa o sistema (dono, operador), com frequência (diária, semanal, rara) e valor (gera receita, evita perda, só organiza).
2. **Priorizar:** metas só para as jornadas **diárias** ou que **geram receita**. As raras ficam listadas, sem meta, até alguém reclamar delas.
3. **Medir o estado atual** de cada jornada priorizada: cliques, tempo, concluiu sozinho.
4. **Definir a meta** comparando com o padrão de mercado (HubSpot, Pipedrive, Kommo, RD Station) e registrar no doc do módulo, numa seção "Metas de experiência".
5. **Teste com pessoas:** o dono do piloto e mais 2 a 4 pessoas fazem as jornadas principais, só com observação.
6. **Resultado:** uma lista de fricções em ordem de gravidade, que entra no planejamento da Sprint 3.

**Métricas de produto que valem para o software todo** (medidas por telemetria, além das jornadas):

- **Tempo até o primeiro valor:** do cadastro do tenant até o primeiro lead criado e a primeira conversa atendida.
- **Uso por módulo:** quantos tenants ativos usaram cada módulo na semana (o que ninguém usa é candidato a simplificar ou esconder).
- **Abandono de configuração:** quantos começam uma configuração e não terminam.
- **Retenção:** tenants ativos na semana 4 em relação à semana 1.

Prompt para o agente de código, para colar quando a Sprint 2 terminar:

```text
Leia docs/bot/sprint-2.md, seções 10 e 17, e a documentação de todos os módulos em docs/. Sem escrever código: (1) monte docs/ux/jornadas.md com o catálogo de jornadas por módulo, cada uma com quem faz, frequência (diária, semanal, rara) e valor (receita, evita perda, organiza); (2) para as jornadas diárias ou de receita, descreva o caminho atual com componentes e arquivos, conte cliques e trocas de tela, e proponha uma meta comparando com HubSpot, Pipedrive, Kommo e RD Station; (3) liste as fricções em ordem de gravidade; (4) proponha onde registrar eventos de telemetria para tempo até o primeiro valor, uso por módulo, abandono de configuração e retenção, respeitando RLS e LGPD (sem conteúdo de mensagem, só ids e tempos). Pare e me mostre o documento antes de qualquer mudança.
```
