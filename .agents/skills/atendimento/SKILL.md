---
name: atendimento
description: Atendimento no frontend (caixa de conversas, bot, rotinas, autonomia, aprovações, base de conhecimento, templates, canais, métricas e uso de IA). Usar em src/modules/atendimento/.
---

# Atendimento

## Regras

Conversas (`src/modules/atendimento/inbox/`):

- Monte links com `linkDaConversa` e `caminhoDaLista` para manter conversa, filtro, etiquetas e busca.
- Diga o que cada aviso do socket invalida em `queriesDoAviso` (`src/modules/atendimento/inbox/lib/tempo-real.js`).
- Invalide `crmKeys` quando a ação mudar pessoa ou negócio.
- Mostre quem responde pelo que o back diz (`bot.quemResponde`), sem deduzir da etapa.
- Fora da janela de 24 h, desabilite o envio livre e diga o motivo ao lado.
- Carregue cada bloco do painel da conversa em separado; ação da pessoa vai no `EspacoDasAcoesDoPainel`.
- Só DONO e OPERADOR etiquetam; só o DONO gerencia as etiquetas.

Bot:

- Toda resposta passa pela aprovação da equipe; "Faz sozinho" só aparece em consulta (`ehConsulta`).
- Título, explicação e resumo de aprovação vêm do back; não monte valor na tela.
- Rotina nova: "Salvar e ativar" (principal) ou "Salvar desativada"; exemplo só preenche, nunca grava.
- Rotina se edita pelo texto; o desenho fica em "Avançado". Salvar o texto sobre um desenho publicado pede confirmação, porque apaga o desenho.
- Configuração guiada: passo só conclui com dado que o bot usa (rotina **ativa**, número ativo com token). Ligar usa a lista de números da resposta do PUT (`numerosParaLigar`), nunca a da tela, e avisa se nenhum ficou respondendo. IA parada (`motivoDoBloqueio`) avisa no topo e bloqueia ligar. Um botão cheio por vez: a ação do passo enquanto ele está pendente, depois "Próximo".
- Lista de conversas vazia com filtro ligado diz "Nenhuma conversa neste filtro", nunca "Nenhuma conversa ainda". Telefone na tela passa por `formatarTelefone`.
- Tela aberta com `?guia=<passo>` mostra a faixa do passo; concluído, ela leva ao próximo.
- Criar ou editar número relê também a configuração do bot (`relerNumeros` em `use-canais.js`).
- Lembrete com mensagem aprovada: a pessoa escolhe o que entra em cada lacuna do texto (`lembretes-lacunas.jsx`); nome, idioma e ordem à mão só em "Avançado".
- Caso reprovado ou conferência com bloqueio impede publicar e ligar o bot; não crie "publicar mesmo assim". Desligar sempre funciona.
- Recurso que gasta ou manda dado a terceiro nasce desligado, com o aviso de custo antes de rodar (`confirmaCusto`).
- Leitura de imagem leva "Lido por IA, confira" e nunca confirma pagamento.
- Interesse só informa: não move etapa, não atribui, não silencia o bot. Mostre-o por `SeloPontuacao`, com número e rótulo.
- Resposta para pergunta sem resposta é pré-preenchida; só resolve depois de Salvar.

Configurações:

- Registre seção em `src/modules/atendimento/lib/secoes-configuracoes.js`, com o papel e a flag da rota do back.
- Use `useRascunhoDaSecao` no formulário: a barra de salvar é uma só.
- Use os papéis de `src/modules/atendimento/constants.js`: ligar e autorizar o bot é do DONO; canais e jeito de conversar, de DONO e MASTER.
- Ativar e desativar rotina oferece "Desfazer"; só apagar pede confirmação.

## Exemplar

- Página: `src/modules/atendimento/pages/respostas-rapidas-page.jsx`
- Gravação otimista: `src/modules/atendimento/hooks/use-autonomia.js`
- Regra e textos: `src/modules/atendimento/lib/lembretes.js` e `src/modules/atendimento/lib/lembretes-textos.js`

## Armadilhas

- Gatilhos de etapa e lembretes gravam a lista inteira; `interativas` vai sempre no corpo da rotina (`[]` limpa).
- Autonomia e Rotinas dividem a mesma chave de cache (`ferramentasDoBot()`).
- A conferência é lida sempre fresca (`staleTime: 0`).
- A tela do catálogo fica aqui, mas o dado e a flag são do CRM (`crm.catalogo`).
- `src/lib/origem-whatsapp.js` repete a regra do back para `[origem:código]`: mude os dois.
- Abra a aba antes de pedir a URL do arquivo, senão o navegador bloqueia a janela.
- A lista de motivos de rejeição repete a do back.

## Validar

- `node --test "src/modules/atendimento/**/*.test.js"` e o `e2e/atendimento-*.spec.js` da área.
- Entre como DONO, MASTER e OPERADOR, com a IA ligada e desligada.
