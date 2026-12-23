# Textos de tela

## Regras

- Escreva em português simples, para quem usa o sistema e não para quem programa.
- Nunca mostre código, chave, nome de flag ou termo interno (`sombra`, `autonomo`, `tenant`); diga o que a pessoa pode fazer. A área MASTER pode dizer "tenant".
- Chame a mesma coisa pelo mesmo nome em menu, título, botão, aviso, tutorial e notificação; troque todos juntos.
- Botão diz a ação ("Excluir quadro"), nunca "OK" ou "Sim".
- Erro diz o que aconteceu e o que fazer; vazio diz como começar.
- Configuração sem uso evidente tem explicação visível (`SectionIntro`), não só dica no mouse.
- Junte os textos de um assunto num `*-textos.js` ao lado da regra, e não os repita no JSX.
- Traduza a recusa do back pelo código (`details.motivo`); código desconhecido mostra a mensagem do back.
- Texto que o back já manda pronto (ação do bot, resumo de aprovação) não é refeito aqui.
- Mostre como texto puro o que veio do cliente, nunca como HTML.

Nomes já decididos:

- "Perfil" é a nota do cadastro; "Interesse" é a da conversa. Não escreva "Pontuação" nem "score" para o usuário.
- "Quem atende" no uso da agenda e "Equipe e salas" no cadastro, não "Recurso".
- "Arquivar" dá para desfazer; não chame de "Excluir", nem o contrário.
- Etiqueta é da conversa; tag é da pessoa no CRM.

## Exemplar

- `src/modules/atendimento/lib/rotinas-textos.js`
- Recusas do back em texto: `src/modules/agenda/lib/recusas.js`

## Armadilhas

- Nome antigo de página vai em `termos` no registry, para a busca continuar achando.
- Mudar rótulo quebra teste de navegador que procura pelo texto: `rg "<texto antigo>" src e2e e2e-real`.
- Renomear na tela não renomeia chave, faixa nem API.

## Validar

- Leia a tela inteira sem conhecer o código: nenhum termo interno pode aparecer.
