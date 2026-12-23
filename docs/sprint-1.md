# Sprint 1 — Bot 100% mínimo

> Versão 0.2 — 01/12/2026. Plano para os dois desenvolvedores e as IAs deles. Leia antes: [`README.md`](README.md) e [`contratos.md`](contratos.md).
> Base: estado do back em 30/11/2026 (Sprint 0 concluída, telas da Sprint 0 prontas) e o corte "bot 100% mínimo" aprovado pelo dono.
> Os IDs (CAN-01, INB-03…) são os da planilha "Bot de Atendimento — Backlog de Features". Itens marcados **NOVO** não estão na planilha: nasceram do estado do software ou da pesquisa de mercado.
> **Mudança da 0.2:** o trabalho foi dividido em partes iguais entre Dev A e Dev B (seção 5). Na Sprint 1, o Dev A também trabalha dentro do módulo `atendimento`, em pastas próprias.

## 1. Objetivo

O dono conecta o WhatsApp, a equipe atende pelo inbox do CRMFlow e o bot responde **em modo sombra** dentro das regras do dono, registrando tudo no CRM e passando para humano quando precisa. Templates aprovados permitem falar com o cliente fora da janela de 24 h.

Fica para depois: visão 360, métricas, sugestões da IA, agendamento, campanhas em massa, Instagram, upload de PDF na base (RAG).

## 2. Como vamos entregar (ordem de valor)

| Marco                             | Entrega                                                             | Usável para quê                        |
| --------------------------------- | ------------------------------------------------------------------- | -------------------------------------- |
| **M1 — WhatsApp no CRM**          | Envio, pessoa criada e ligada, inbox com humano respondendo         | O piloto atende pelo CRMFlow sem o bot |
| **M2 — Bot em modo sombra**       | Cérebro do bot, base de conhecimento, transbordo, fila de aprovação | O bot redige, o humano aprova          |
| **M3 — Templates**                | Cadastro, aprovação na Meta, envio fora da janela                   | Puxar conversa no pós-venda            |
| **M4 — Configuração e simulador** | Telas do dono e teste antes de ligar                                | O dono ajusta o bot sozinho            |

M3 e M4 andam em paralelo com M2.

## 3. Decisões fechadas (01/12/2026)

- **Telas da Sprint 0:** prontas. Não há pré-requisito de front.
- **Melhorias aceitas:** vínculo manual de conversa, opt-out de contato sem pessoa, resumo como atividade, CRM-12 para a Sprint 2, atalho para a ficha, C6 com unidade de medida, SEG-13 conferido no provedor.
- **Templates na Sprint 1** (PRO-01, 02, 03 e INB-12).
- **Oportunidade criada pelo bot (CRM-03):** o dono escolhe pipeline e etapa por ação (padrão HubSpot).
- **Segunda venda:** se a pessoa já tem oportunidade **aberta** naquele pipeline, o bot atualiza essa; não cria outra.
- **Upload de PDF (BC-03):** Sprint 2, com o RAG. Na Sprint 1 o bot usa FAQ, dados fixos e catálogo no contexto.
- **Transcrição (ENT-02):** provedor da OpenAI em produção e Whisper da Groq em teste. Quem transcreve é o ator `sistema`. O C6 passa a medir também por minuto.
- **Pessoa arquivada:** o bot lê, não grava no CRM, e o atendente recebe aviso.
- **Número estrangeiro:** entra (decisão do dono de 29/11/2026).
- **Divisão do trabalho:** em partes iguais entre Dev A e Dev B. Cada um faz o back e o front dos seus itens.
- **Na dúvida, padrão de mercado** (HubSpot, Intercom, respond.io). Registrar no PR qual referência foi usada.

## 4. Decisões abertas

| #      | Decisão                                                                                                                                   | Bloqueia |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| D-S1-1 | API não oficial do WhatsApp (só para responder, sem disparo): entra ou não, e quando. Depende também do resultado de S1-X01 (Coexistence) | Bloco H  |

## 5. Divisão entre Dev A e Dev B

**Pontos de esforço:** P = 1, M = 2,5, G = 4,5. É uma estimativa para equilibrar, não um prazo.

|                        | Dev A                                                                                                  | Dev B                                                                              |
| ---------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| Blocos                 | B (Pessoa e CRM), E (Inbox), F (Templates), G (Configuração e teste) e a base de conhecimento (S1-C06) | A (Envio e canal), C (Cérebro do bot, menos S1-C06) e D (Transbordo e modo sombra) |
| Itens                  | 37 (mais itens, menores)                                                                               | 28 (menos itens, maiores)                                                          |
| Pontos                 | ~55,5                                                                                                  | ~57                                                                                |
| Pasta no `atendimento` | `inbox/`, `templates/`, `configuracao/`, `conhecimento/`                                               | `canais/`, `envio/`, `bot/`, `transbordo/`                                         |
| Fora do `atendimento`  | `src/modules/nucleo/crm/**` (catálogo, API pública, telefone internacional)                            | `src/core/**` só para o C6 v2                                                      |

**Regras para não dar conflito:**

- Cada um só edita as próprias pastas. Mexer na pasta do outro: PR pequeno e separado, com o dono como revisor.
- **Arquivos compartilhados do `atendimento`** (`index.js`, `constants.js`, `schemas` comuns): só por PR minúsculo, mergeado no mesmo dia. Cada um registra as próprias rotas e ganchos num arquivo da sua pasta (por exemplo `inbox/registro.js`), e o `index.js` só importa os dois.
- **Migrations:** cada dev segue a **própria** faixa, qualquer que seja o módulo. Dev A: `0056` a `0069`. Dev B: `0074` a `0089`.
- **O inbox tem espaços para componentes do Dev B:** a fila de aprovação e o painel do rascunho do bot (Bloco D) são componentes do Dev B montados dentro da tela do Dev A, como os app cards da HubSpot. O Dev A só deixa o espaço e a propriedade da conversa.

**Pontos de sincronização** (os dois juntos, curto):

1. **Início:** assinar C3 v2, C6 v2, C9, C10, C11 e C12 (seção 7).
2. **Depois de S1-A02 e S1-E01:** primeira mensagem ida e volta pelo inbox. Fecha o M1.
3. **Depois de S1-C01 e S1-D01:** primeiro rascunho do bot aprovado no inbox. Fecha o M2.
4. **Final:** roteiro de ponta a ponta e critério de saída.

## 6. Política de testes desta sprint

A decisão é entregar rápido e testar a fundo depois. Mesmo assim, **cada PR mantém estes testes**, porque falha neles causa dano que não se conserta depois:

1. Os três gates de RLS (`test:rls-coverage`, `test:tenant-isolation`, `test:fk-coverage`) em toda tabela nova.
2. **Envio idempotente:** o mesmo job rodando duas vezes não manda duas mensagens ao cliente.
3. **BOT só faz o que foi liberado** (ações e campos do C2).
4. **Opt-out antes de marketing:** template de marketing nunca sai para quem está em opt-out.
5. **Teto de IA:** chamada acima do teto não sai.
6. **Bot calado com humano na conversa** (TRA-07).

## 7. Contratos novos ou alterados

Mesmo rito da Sprint 0: entram em `contratos.md` e são assinados antes do código.

| Contrato                              | Dono  | Consumidor                | Resumo                                                                                                                                                                                                                  |
| ------------------------------------- | ----- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **C3 v2** — API pública do CRM        | Dev A | Dev B                     | `buscarPessoasParaVinculo`, `listarCatalogo`, `obterDestinoOportunidade`, telefone internacional em `identificarOuCriarPessoa`                                                                                          |
| **C6 v2** — Uso de IA por unidade     | Dev B | Dev A (simulador)         | `registrarUsoIA` com `unidade` (`tokens` ou `minutos`) e `quantidade`; `PRECOS_IA` com preço por minuto da transcrição, nova versão; teto único em centavos                                                             |
| **C9** — Adaptador de canal           | Dev B | Dev A (inbox e templates) | `enviar`, `marcarComoLida`, `indicarDigitando` e `capacidades` por canal (ver abaixo)                                                                                                                                   |
| **C10** — Templates                   | Dev A | Dev B (bot e transbordo)  | Cadastro, envio à Meta, status pelo webhook `message_template_status_update`, envio com variáveis só de campos que o BOT pode ler                                                                                       |
| **C11 — NOVO** Base de conhecimento   | Dev A | Dev B (orquestrador)      | `obterContextoDoNegocio(tenantId)` → FAQ ativo, dados fixos, persona, tom, instruções e horário, numa leitura só, em cache e invalidada a cada edição                                                                   |
| **C12 — NOVO** Tempo real da conversa | Dev A | Dev B                     | O Dev B chama `avisarConversa(tenantId, conversaId, tipo)` quando grava mensagem, status, rascunho ou transbordo; o Dev A entrega ao inbox pelo namespace `/atendimento` do socket, só com ids, como o quadro comercial |

```js
// C9 — src/modules/nucleo/atendimento/canais/<tipo>.canal.js
{
  tipo: 'whatsapp',
  capacidades: { templates: true, janela24h: true, botoes: true, listas: true,
                 digitando: true, statusEntrega: true, midiaSaida: true },
  enviar({ tenantId, canalId, para, mensagem }) // -> { externalId } | erro com código
  marcarComoLida({ tenantId, canalId, externalId })
  indicarDigitando({ tenantId, canalId, para })
}
```

## 8. Itens da Sprint 1

### Dev A

#### Bloco B — Pessoa e CRM (M1 e M2)

| ID     | Item                                                                                                   | Tam. | Depende de | Pronto quando                                                |
| ------ | ------------------------------------------------------------------------------------------------------ | ---- | ---------- | ------------------------------------------------------------ |
| S1-B01 | **CAN-08 / CRM-01** criar a pessoa quando o telefone não acha ninguém (hoje só liga)                   | M    | C3 v2      | Toda conversa nova tem pessoa, com origem `whatsapp`         |
| S1-B02 | **CAN-09** conferir o 9º dígito no fluxo de criar                                                      | P    | B01        | Mesmo número com e sem o 9 vira uma pessoa só                |
| S1-B03 | **NOVO** pessoa com número estrangeiro: tipo Telefone do CRM aceita formato internacional              | M    | —          | Contato estrangeiro ganha pessoa; brasileiro continua igual  |
| S1-B04 | **NOVO** opt-out de contato sem pessoa: criar a pessoa antes de tratar "PARAR"                         | P    | B01        | Nenhum "PARAR" é perdido                                     |
| S1-B05 | **PRO-12** confirmação do opt-out ao cliente (pendência do C7)                                         | P    | A02, B04   | Cliente recebe a confirmação; teste 4 passa                  |
| S1-B06 | **CRM-02** gravar campos extraídos da conversa, só os liberados ao BOT                                 | M    | C2         | Campo sem permissão dá 403 e vai para o atendente            |
| S1-B07 | **CRM-03** criar oportunidade no pipeline e etapa que o dono escolheu por ação; regra de segunda venda | M    | C3 v2      | Oportunidade aberta no pipeline é atualizada, não duplicada  |
| S1-B08 | Tela do dono: destino da oportunidade por ação (pipeline e etapa)                                      | P    | B07        | Configurável em Configurações → Assistente                   |
| S1-B09 | **CRM-05** tags automáticas (só tags existentes, como o C3 já faz)                                     | P    | C3         | Tag aplicada aparece na pessoa                               |
| S1-B10 | **CRM-06 + CRM-11** resumo da conversa como **atividade concluída** do tipo WhatsApp                   | P    | C3         | Resumo na ficha; última interação atualizada; esfriando zera |
| S1-B11 | **NOVO** pessoa arquivada: o bot lê, não grava, e avisa o atendente                                    | P    | C3         | Escrita do bot em arquivada não acontece e há aviso no inbox |
| S1-B12 | **CAT-01** cadastro simples de produtos e serviços no CRM                                              | M    | —          | CRUD com nome, descrição, preço ou "a partir de", ativo      |
| S1-B13 | **BC-04** `listarCatalogo` na API pública para o bot                                                   | P    | B12        | Bot lê preço e descrição do cadastro                         |

#### Bloco E — Inbox (M1)

| ID     | Item                                                                                                                                 | Tam. | Depende de | Pronto quando                                   |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------ | ---- | ---------- | ----------------------------------------------- |
| S1-E01 | **INB-01, INB-02** caixa de entrada com tempo real (C12) e status de entrega                                                         | G    | A02, C12   | Mensagem chega sem recarregar, com os tiques    |
| S1-E02 | **INB-03** filtros: minhas, sem dono, com bot, aguardando humano, encerradas                                                         | P    | E01        | Cinco filtros com contagem                      |
| S1-E03 | **INB-08** atribuir e transferir conversa                                                                                            | P    | E01        | Com nota opcional                               |
| S1-E04 | **INB-09** atendente envia áudio, imagem e documento, **inclusive colando na conversa**                                              | M    | A02        | Usa o armazenamento do core (C5)                |
| S1-E05 | **EQP-06** regra definitiva de quem vê conversa e mídia (substitui a regra provisória do B5)                                         | M    | E01        | OPERADOR vê as suas e as sem dono; DONO vê tudo |
| S1-E06 | **NOVO** vincular conversa a uma pessoa à mão (duplicidade sem escolha, estrangeiro)                                                 | P    | C3 v2      | Contato sem pessoa ganha vínculo pelo atendente |
| S1-E07 | **NOVO** atalho "abrir ficha" na conversa                                                                                            | P    | E01        | Um clique leva à ficha da pessoa                |
| S1-E08 | **NOVO** contexto da venda em cada linha da lista: status e valor da oportunidade, com troca de status ali mesmo (referência: Close) | P    | E01, C3    | Sem abrir a conversa                            |
| S1-E09 | **NOVO** atalhos básicos: J e K (próxima e anterior), ⌘↵ (enviar), ⌘E (resolver), ⌘/ (lista de atalhos) (referência: Chatwoot)       | P    | E01        | Funcionam sem o mouse                           |
| S1-E10 | **TRA-10** notificar o atendente (sino, navegador, contador)                                                                         | P    | E01, C12   | Som e notificação do navegador                  |

#### Bloco F — Templates (M3)

| ID     | Item                                                                         | Tam. | Depende de | Pronto quando                                |
| ------ | ---------------------------------------------------------------------------- | ---- | ---------- | -------------------------------------------- |
| S1-F01 | **PRO-01** cadastrar template (texto, variáveis, botões) e enviar à Meta     | M    | C10        | Template vai para aprovação                  |
| S1-F02 | **PRO-02** status e motivo de rejeição, sincronizados pelo webhook           | P    | F01        | Pendente, aprovado ou rejeitado com o motivo |
| S1-F03 | **PRO-03** variáveis do CRM, só de campos que o BOT pode ler                 | P    | F01, C2    | `{{nome}}` preenchido no envio               |
| S1-F04 | **INB-12** enviar template pelo inbox fora da janela                         | P    | F01, A08   | Atendente escolhe, preenche e envia          |
| S1-F05 | Aviso de categoria no cadastro: marketing custa cerca de 9 vezes a utilidade | P    | F01        | O dono vê a categoria antes de enviar        |

#### Bloco G — Configuração, base e teste (M4)

| ID     | Item                                                                                                                          | Tam. | Depende de | Pronto quando                                     |
| ------ | ----------------------------------------------------------------------------------------------------------------------------- | ---- | ---------- | ------------------------------------------------- |
| S1-C06 | **BC-01, BC-11** FAQ e dados fixos da empresa, lidos pelo bot via **C11**                                                     | M    | C11        | Editar a base reflete na próxima resposta         |
| S1-G01 | **CFG-02** ligar e desligar o bot, geral e por canal                                                                          | P    | —          | Desligar vale na hora                             |
| S1-G02 | **CFG-04** editor de instruções em linguagem natural                                                                          | P    | C11        | Com exemplos na tela                              |
| S1-G03 | **CFG-05** campos do CRM que o bot coleta (obrigatório ou opcional)                                                           | P    | B06        | Só aparecem campos liberados ao BOT               |
| S1-G04 | **RESP-01, RESP-02** tela de tom e persona                                                                                    | P    | C11        | Nome do assistente aparece na conversa            |
| S1-G05 | **EQP-01** horário de atendimento e feriados, no fuso da empresa                                                              | P    | C11        | Bot sabe se há humano disponível                  |
| S1-G06 | **TST-01** simulador de conversa nas Configurações (chama o orquestrador do Dev B em modo teste)                              | M    | C01        | Conversa de teste não vai à Meta nem grava no CRM |
| S1-C13 | **SEG-13** conferir na política do provedor que dados da API não treinam o modelo; Groq só com dados fictícios                | P    | —          | Texto pronto para o termo                         |
| S1-X01 | **NOVO** investigar o WhatsApp Coexistence: vale para número brasileiro? exige Embedded Signup? (só investigação, sem código) | P    | —          | Resposta escrita para o dono decidir D-S1-1       |

### Dev B

#### Bloco A — Envio e canal (M1)

| ID     | Item                                                                           | Tam. | Depende de | Pronto quando                                            |
| ------ | ------------------------------------------------------------------------------ | ---- | ---------- | -------------------------------------------------------- |
| S1-A01 | **C9** adaptador de canal + adaptador do WhatsApp oficial                      | M    | —          | Inbox e bot só enviam pelo adaptador                     |
| S1-A02 | **CAN-01** envio: texto, botões e listas (ENT-06), mídia                       | G    | A01        | Mensagem sai, recebe `external_id` e status de entrega   |
| S1-A03 | **OPS-01** fila de envio com retentativa e respeito ao limite da Meta          | M    | A02        | Falha transitória reenvia; envio idempotente (teste 2)   |
| S1-A04 | **OPS-08** ordem das mensagens de saída por conversa                           | P    | A03        | Duas respostas seguidas chegam na ordem                  |
| S1-A05 | **OPS-07** motivo do erro de entrega (usa `erro_codigo` já gravado)            | P    | A02        | Motivo em português disponível ao inbox                  |
| S1-A06 | **RESP-08** marcar como lida e "digitando…"                                    | P    | A01        | Cliente vê os dois tiques azuis e o indicador            |
| S1-A07 | **OPS-06** alerta de canal desconectado ou token expirado (canal em `erro`)    | P    | A02        | DONO e MASTER avisados no sino                           |
| S1-A08 | **INB-11** janela de 24 h: fora dela, bloqueia texto livre                     | P    | A02        | Envio livre fora da janela é recusado antes de ir à Meta |
| S1-A09 | **C12** chamar `avisarConversa` a cada mensagem, status, rascunho e transbordo | P    | C12        | O inbox atualiza sozinho                                 |

#### Bloco C — Cérebro do bot (M2)

| ID     | Item                                                                                                                                                                                                                    | Tam. | Depende de   | Pronto quando                                               |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------------ | ----------------------------------------------------------- |
| S1-C01 | Orquestrador da resposta: monta contexto (conversa, pessoa, base via C11), chama `gerarRespostaIA`, decide responder, perguntar ou transbordar; modo teste para o simulador                                             | G    | A01, C6, C11 | Uma resposta por rodada, registrada e auditável             |
| S1-C02 | **ENT-03** juntar mensagens picadas antes de responder                                                                                                                                                                  | P    | C01          | Três mensagens seguidas geram uma resposta                  |
| S1-C03 | **ENT-01, ENT-08, ENT-12** português informal, intenção, figurinha e reação                                                                                                                                             | M    | C01          | Intenção gravada na conversa; figurinha não quebra o fluxo  |
| S1-C04 | **ENT-14** extrair dados da conversa para o CRM (grava pelo S1-B06)                                                                                                                                                     | M    | C01, B06     | Proposta de preenchimento sai só para campos liberados      |
| S1-C05 | **ENT-02 + INB-22** transcrição de áudio pelo ator `sistema` + **C6 v2**                                                                                                                                                | M    | C6 v2        | Áudio tem texto abaixo do player; uso por minuto registrado |
| S1-C07 | **BC-05, SEG-04** responder só com a base; promessas proibidas                                                                                                                                                          | M    | C01          | Sem informação, diz que vai verificar e transborda          |
| S1-C08 | **RESP-01, 02, 03, 04, 06, 09, 10, 11, 17** aplicar tom, persona, aviso de assistente virtual, instruções do dono, respostas curtas, pergunta quando ambíguo, memória, recusa fora do negócio, personalização com o CRM | G    | C01, C11     | Cada regra coberta por um caso no simulador                 |
| S1-C09 | **CAN-10, RESP-14, RESP-16** boas-vindas, encerrar por inatividade, mensagem fora do horário                                                                                                                            | M    | C01, G05     | Os três textos são configuráveis                            |
| S1-C10 | **VEN-01, VEN-04, VEN-09** perguntas de qualificação, regra de preço, passar lead quente com resumo                                                                                                                     | M    | C01, B13     | Lead quente notifica o responsável com resumo               |
| S1-C11 | **SEG-02, SEG-03, SEG-14, SEG-15** mascarar dados sensíveis, resistir a manipulação, propósito definido, limite anti-loop                                                                                               | M    | C01          | Cartão e senha não vão ao modelo; loop pausa e chama humano |
| S1-C12 | **OPS-03** plano B se a IA cair ou bater o teto (`semIA`)                                                                                                                                                               | P    | C01          | Mensagem padrão e transbordo automático                     |

#### Bloco D — Transbordo e modo sombra (M2)

| ID     | Item                                                                                                                                             | Tam. | Depende de | Pronto quando                                          |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------ | ---- | ---------- | ------------------------------------------------------ |
| S1-D01 | **SOM-01, SOM-02** resposta do bot fica pendente; humano **aprova, edita ou assume** (referência: Intercom). Componente do Dev B dentro do inbox | M    | C01, E01   | Nada do bot sai sem aprovação em modo `shadow`         |
| S1-D02 | **SOM-07** prazo de aprovação e o que fazer se ninguém aprovar                                                                                   | P    | D01        | Configurável: enviar, segurar ou avisar o cliente      |
| S1-D03 | **SOM-08** fila de aprovações (componente dentro do inbox)                                                                                       | P    | D01        | Filtro "aguardando aprovação" com contador             |
| S1-D04 | **TRA-01, TRA-02, TRA-12** pedir humano, transbordo por regra, palavras de risco                                                                 | M    | C01        | Os três disparam transbordo com motivo                 |
| S1-D05 | **TRA-03** resumo para o atendente no transbordo                                                                                                 | P    | D04        | Motivo, resumo e dados coletados na conversa           |
| S1-D06 | **TRA-05** transbordo fora do horário com promessa de retorno                                                                                    | P    | D04, G05   | Cliente sabe quando a equipe responde                  |
| S1-D07 | **TRA-06, TRA-07, TRA-13** devolver ao bot, bot calado com humano, pausar o bot na conversa                                                      | P    | D04        | Teste 6 passa; pausa usa o modo `desativado` com prazo |
| S1-D09 | **SEG-05** auditoria das respostas do bot: o que respondeu, com base em quê, quem aprovou                                                        | M    | D01        | Consulta por conversa, sem o prompt no log             |

### Bloco H — Canal não oficial (condicional, D-S1-1) · Dev B

Só entra se o dono aprovar, e depois do resultado de S1-X01. Se entrar, como **segundo adaptador do C9** (`tipo: 'whatsapp_nao_oficial'`), atrás de flag própria, com termo de risco aceito pelo dono e capacidades sem templates nem janela de 24 h. Nenhum disparo proativo por esse canal. Entrando, a divisão da seção 5 é refeita.

## 9. Ordem sugerida

| Semana  | Dev A                                          | Dev B                                                    |
| ------- | ---------------------------------------------- | -------------------------------------------------------- |
| Início  | Assinar contratos · C3 v2 · B03 · B12 · S1-X01 | Assinar contratos · A01 · C6 v2                          |
| M1      | B01, B02, B04 · E01 a E10                      | A02 a A09                                                |
| M2      | B05 a B11, B13 · C06 (C11)                     | C01 a C05, C07 a C12 · D01 a D09                         |
| M3 e M4 | F01 a F05 · G01 a G06 · C13                    | Ajustes do bot no simulador (G06) · buffer de calibração |

## 10. Saem da Sprint 1 (vão para a Sprint 2, salvo outra indicação)

- **Visão 360 e análise:** INB-04 (fica o atalho S1-E07 e o contexto S1-E08), INB-16, MET-01, 02, 04, 06, MET-11, BC-07.
- **Polimento:** ENT-09, ENT-13, RESP-05, RESP-07, RESP-15, BC-10, VEN-02, CRM-04, CAN-06, INB-05, INB-06, INB-21, COP-01, CFG-01, SEG-12, CAN-13.
- **CRM-08** (anamnese pela conversa) e **CRM-12** (eventos da conversa no outbox).
- **BC-03** (upload de PDF), com o RAG.
- **CAN-02** (Embedded Signup): só quando a CRMFlow for Tech Provider. Hoje o canal é cadastrado à mão. O S1-X01 pode antecipar isso, se o Coexistence exigir.

## 11. Já entregues na Sprint 0

OPS-02, OPS-09, SEG-09, SEG-10, SEG-11, CFG-09, CRM-14, CRM-15, OPS-05 (medição e teto), SEG-08 (retenção) e a parte de exclusão do SEG-07 (anonimização). O recebimento do CAN-01 e o registro do PRO-12 também.

## 12. Antes de ligar no piloto

Situação em 08/12/2026. "A definir" = este plano não dá base para apontar um responsável. Caminhos de código são do repositório do back, salvo indicação.

### Bloqueio

| Item                                                                                                                                                                                                                                                                                                 | Dono                                     | Status                          |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------- |
| **Um tenant pode cadastrar o número de WhatsApp (`phone_number_id` e WABA) de outro:** o cadastro não confere a posse na Meta (`src/modules/nucleo/atendimento/services/canais.service.js`). A unicidade só recusa o número **já** cadastrado; quem cadastrar primeiro um número alheio fica com ele | dono do produto (decide); Dev B (código) | **BLOQUEIO** — decisão pendente |

### Ambiente e operação

| Item                                                                                                                                                                                                                               | Dono                      | Status                                                               |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | -------------------------------------------------------------------- |
| Aplicar no banco real as migrations da sprint (`0074` a `0102`, entre elas `0081`, `0083`, `0084` e `0085`)                                                                                                                        | a definir                 | Pendente                                                             |
| Fumaça do B2 (`STORAGE_SMOKE=1`)                                                                                                                                                                                                   | Dev A                     | Pendente                                                             |
| Teste do webhook e do envio com a Meta de verdade (app, número de teste, URL pública)                                                                                                                                              | a definir                 | Pendente                                                             |
| Tempo real em produção: o front monta o caminho do socket a partir da URL da API (`<caminho da URL>/socket.io`, em `src/modules/atendimento/inbox/hooks/use-inbox-tempo-real.js`, no front); o proxy precisa repassar esse caminho | Dev A                     | Pendente: conferir com a URL e o proxy de produção                   |
| `TRUST_PROXY` configurado                                                                                                                                                                                                          | Dev A                     | Pendente                                                             |
| Workers no deploy de produção (inclui o do atendimento)                                                                                                                                                                            | Dev A                     | Pendente: o `compose.yaml` já tem os workers; produção não conferida |
| CI rodando num PR real                                                                                                                                                                                                             | Dev A                     | Pendente: não houve PR                                               |
| Teste intermitente `src/modules/nucleo/crm/controllers/quadro-tempo-real.db.test.js` pode derrubar o CI                                                                                                                            | Dev A                     | Pendente                                                             |
| Teto de IA definido para o tenant piloto (sem teto, a IA fica bloqueada)                                                                                                                                                           | MASTER (pessoa a definir) | Pendente                                                             |
| Termo e política citando o B2 no exterior, o envio de mensagens ao provedor de IA e a transcrição                                                                                                                                  | dono do produto           | Pendente                                                             |
| Aviso ao dev do Kanban: o BOT aparece no seletor de membros                                                                                                                                                                        | a definir                 | Pendente                                                             |
| Conferir os tutoriais das telas novas num navegador (`src/lib/tours.js`, no front)                                                                                                                                                 | a definir                 | Pendente: não conferidos                                             |

### Comportamentos conhecidos do bot

Cada um precisa ser corrigido ou aceito antes do piloto.

| Item                                                                                                                                                                                      | Dono                            | Status           |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ---------------- |
| Não há rota nem tela para pôr uma conversa em `autopilot`: toda conversa nasce em `shadow`. O que só vale em `autopilot` (como o encerramento por inatividade) não acontece no uso normal | dono do produto (decide); Dev B | Decisão pendente |
| "CANCELAR" conta como opt-out, junto de "PARAR", "SAIR" e "STOP" (`PALAVRAS_DE_SAIDA`)                                                                                                    | dono do produto                 | Decisão pendente |
| O anti-loop conta só as respostas entregues pela rodada do bot; não conta os envios feitos pelo prazo de aprovação                                                                        | Dev B                           | Pendente         |
| Com a fila de envio fora, a mensagem fica `falhou`, mas o rascunho fica como aprovado, sem nada ter sido enviado                                                                          | Dev B                           | Pendente         |
| O encerramento por inatividade não entra no histórico da conversa                                                                                                                         | Dev B                           | Pendente         |
| Texto seguido de áudio pode gerar resposta que não considera o áudio ou, em `autopilot`, duas respostas                                                                                   | Dev B                           | Pendente         |
| Mensagens recebidas no mesmo segundo podem ficar fora de ordem (o horário da Meta vem em segundos)                                                                                        | a definir                       | Pendente         |

## 13. Critério de saída

Situação em 08/12/2026. Não houve PRs: a evidência é por teste e commit (back `b46e99f` e `92dcb83`; front `0232474` e `4608d55`). O roteiro `src/modules/nucleo/atendimento/sprint1.e2e.db.test.js` (back, `CRM_DB_TESTS=1`) passa 8/8 com **Meta, IA e fila simuladas**: ele não prova aprovação real de template nem entrega num aparelho.

- [ ] M1: o piloto atende pelo inbox, com pessoa criada e ligada em toda conversa.
  - Falta o piloto usar com número real. No software: caso "M1" do roteiro.
- [x] M2: o bot responde em modo sombra, transborda pelas regras e nunca fala com humano na conversa.
  - Casos "M2" do roteiro (rascunho aprovado sai uma vez, pedido de atendente transborda, bot calado com humano) e `bot/services/orquestrador.humano.test.js`. Commit `92dcb83`. No front, `e2e/atendimento-fluxo-completo.spec.js` (API e socket simulados), commit `4608d55`. Provado só com IA e Meta simuladas.
- [ ] M3: um template aprovado pela Meta sai pelo inbox fora da janela.
  - Depende da Meta real. No software: casos "M3" do roteiro, com a aprovação simulada.
- [ ] M4: o dono configura tom, instruções, FAQ, horário e campos, e testa no simulador.
  - Falta o dono fazer. No software: casos "M4" do roteiro; telas até os commits `0232474` e `4608d55`.
- [x] Os 6 testes da seção 6 passam (T1 a T6).
  - T1: `test:rls-coverage`, `test:tenant-isolation` e `test:fk-coverage`. T2: `envio-fila.db.test.js`. T3: `crm/campos-pelo-bot.db.test.js`. T4: `envio/services/envio.service.test.js`. T5: `bot/services/orquestrador.protecao.test.js`. T6: `bot/services/orquestrador.humano.test.js`.
- [ ] Contratos C3 v2, C6 v2, C9, C10, C11 e C12 assinados.
  - Não assinados: `docs/bot/contratos.md` (back) os marca como aguardando assinatura de Dev A e Dev B.
- [x] Docs das áreas atualizados (`atendimento.md`, `crm-*.md`, `plataforma.md`). Back `ed5e989`. Falta citar a unidade em minutos na seção "Uso de IA" do `atendimento.md`.

## 14. Texto para substituir a seção 13 do `docs/bot/README.md`

Cole no lugar da tabela "Área / Dono" e da linha de migrations da seção 13:

```markdown
| Área                                                                                                               | Dono                                               |
| ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------- |
| `src/core/**` (exceto o C6), `src/modules/nucleo/crm/**`, `compose.yaml`, CI                                       | **Dev A**                                          |
| `src/modules/nucleo/atendimento/{inbox,templates,configuracao,conhecimento}/**`                                    | **Dev A**                                          |
| `src/modules/nucleo/atendimento/{canais,envio,bot,transbordo}/**`, `src/workers/atendimento.worker.js`, C6 no core | **Dev B**                                          |
| `src/modules/nucleo/atendimento/{index.js,constants.js}`                                                           | Compartilhado: PR minúsculo, mergeado no mesmo dia |
| `src/modules/nucleo/kanban-universal/**`                                                                           | Fora desta frente: não tocar                       |
| `contratos.md`, este README                                                                                        | Compartilhado: só por PR aprovado pelos dois       |

**Migrations — faixas por desenvolvedor, qualquer que seja o módulo:** Dev A usa `0056–0069`, Dev B usa `0074–0089`. Quem esgotar a faixa pede outra.
```
