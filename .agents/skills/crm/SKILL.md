---
name: crm
description: CRM no frontend (leads, ficha, campos, regras, duplicidade, LGPD, CNPJ, importação, distribuição, configurações e formulários públicos). Usar em src/modules/crm/; para negócios, funis, previsão e orçamentos, use vendas.
---

# CRM: pessoas e configurações

## Regras

Rotas, cache e acesso:

- Monte caminho e id de foco com `src/modules/crm/rotas.js`.
- A ficha abre por cima da lista ou do quadro, sem desmontar a tela de origem.
- Mantenha tudo que depende de lead sob `leads()` em `crmKeys`; invalide à parte `atividades`, `historico`, `projetos`, `linksDeFormulario` e `oportunidades`.
- `src/modules/crm/constants.js` espelha o back: mude os dois juntos.
- Em Configurações, o OPERADOR edita o próprio Layout e só consulta Funis e Catálogo; o resto é DONO e MASTER, e a marca do orçamento é só DONO.

Campos:

- Pegue rótulo, opção, permissão e layout da API de campos (`src/modules/crm/lib/opcoes.js`).
- Tire do envio campo `view`, calculado, só leitura ou sem acesso (`podeEditarCampo`): o back trata até `null` como escrita.
- CPF, CNPJ e CEP trafegam sem máscara; formate pelo tipo do campo, nunca pela chave. CNPJ pode ter letras.
- Campo escondido por regra não perde o valor.
- `src/modules/crm/lib/regras.js` repete a regra do back: mude junto `regras.casos.json` nos dois repositórios.
- Permissão padrão por campo: OPERADOR edita; BOT não vê.

Ações:

- `DUPLICATE_WARNING` deixa salvar mesmo assim (`ignorarDuplicados`); `DUPLICATE_BLOCKED` não.
- A busca de CNPJ só preenche o formulário; quem salva é a pessoa.
- Edição em massa vai até 200 leads e responde por item: mantenha marcados os que falharam.
- Distribuição salva cada mudança na hora, com a lista inteira num PUT; a ordem é a prioridade. Desligada, a tela avisa que as regras não valem.
- No Perfil, a pessoa só informa onde a faixa começa: o `maximo` sai de `comAteCalculado` (`lib/score.js`).
- Regra de campo aparece como frase (`descreverRegra`): "Para entrar em Proposta, exigir Empresa".
- Formulário só publica com uma pergunta e o termo: `pendenciasParaPublicar` diz o que falta.
- Telefone na ficha e no painel ganha WhatsApp e Ligar por `components/acoes-do-telefone.jsx`; em tabela, não.
- Recusa sem campo a marcar usa `components/lista-de-erros.jsx`.
- Lead anonimizado não edita nem mescla; anonimizar pede o nome digitado.
- Reconheça o assistente por `autor.papel === 'BOT'`, nunca pelo nome.

Formulário público (`/f/:token`):

- Não importe nada que dependa de sessão; o token só vive na URL.
- Erro 400, 429 ou de rede mantém as respostas; 404 não explica o motivo.
- Versão publicada não edita; "Usar este valor" grava no lead e não muda a resposta.
- Arquivar ou excluir a pessoa cancela os links, e restaurar não reativa.

## Exemplar

- Seção com rascunho: `src/modules/crm/components/config-duplicidade/secao-duplicidade.jsx`
- Seção ordenável: `src/modules/crm/components/config-distribuicao/form-distribuicao.jsx`
- Ficha com conflito de versão: `src/modules/crm/components/lead-sheet.jsx`

## Armadilhas

- A seção `pontuacao` do CRM é o Perfil, mas a coluna `pontuacao` de Negócios é o Interesse.
- `status: null` no lead quer dizer negócio principal em funil oculto: trave só o bloco comercial.
- Lead na lixeira responde 404 no detalhe: a linha só restaura.
- `semResponsavel` junto com `usuarioResponsavelId` dá 400.
- A confirmação da importação manda `{ jobId, acoes }`, nunca só o `jobId`.
- O link do formulário com token só vem do POST: "Copiar de novo" repete o POST.
- O título da atividade é texto livre: não filtre as da agenda por ele.

## Validar

- `node --test "src/modules/crm/**/*.test.js"` e o teste de navegador da área.
- Entre como DONO e OPERADOR, com campo oculto e campo só de leitura.
