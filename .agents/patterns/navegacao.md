# Rotas, menu, acesso e atalhos

## Regras

- Declare módulo e página em `src/lib/modules-registry.js`; menu, busca rápida e atalhos leem de lá.
- Decida o que aparece com `modulosVisiveis`, `paginaVisivel`, `podeVer` e `temFeature`; nunca com `user.role === …` no JSX.
- Proteja rota de gestão e de módulo contratável (`moduleKey`) com `RequireRole`; esconder no front é só conforto, quem autoriza é o back.
- Use a constante da flag (`constants.js` do módulo), nunca a string; flag ausente conta como desligada.
- Item ativo usa `useDestino` (muda no clique); a tela usa `useLocation` (muda ao montar).
- Rota que mudou de lugar vira redirecionamento com `search` e `state`: notificações antigas guardam o caminho.
- Não repita em abas nem em cartões o que já está no menu.
- Páginas que dividem um item do menu declaram `secoes` e usam `AbasDaPagina`, com `<AbasDoTitulo />` logo após o `PageHeader`.
- Ficha sobre outra tela é rota filha: a tela de origem segue montada e fechar volta para ela com a mesma busca.
- Filtro, aba e visão ficam na URL, para o voltar do navegador funcionar.
- Configuração só aparece para quem grava. Exceção: a consulta do OPERADOR no CRM, sem controle de edição.
- Atalho de tecla simples passa por `podeDispararAtalhoSimples`; com Ctrl ou ⌘, por `temModificadorPrincipal`.
- Na casca (busca rápida, atalhos, notificações, conta), navegue com `useNavegarComGuarda`, nunca com `useNavigate`: a tela com rascunho pergunta antes.
- Atalho global novo entra em `src/lib/keyboard-shortcuts.js` e no `ShortcutsHelpDialog`.

## Exemplar

- Visibilidade: `src/lib/acesso.js`
- Ficha por cima: `src/modules/atendimento/pages/inbox-page.jsx`
- Grupos do menu: `src/modules/shell/lib/grupos-menu.js`
- Atalhos de uma tela: `src/modules/atendimento/inbox/hooks/use-atalhos-do-inbox.js`

## Armadilhas

- `path` casa exato e `ativoEm` casa por prefixo: rota filha que não acende o menu precisa entrar em `ativoEm`.
- Seção que sai do menu entra em `SECOES_ANTIGAS`, senão o link salvo quebra.
- `moduleKey` novo exige o mesmo módulo no back.
- Atalho sem checar campo editável, composição de acento e janela aberta dispara enquanto a pessoa digita.

## Validar

- Entre como DONO e OPERADOR, com a flag ligada e desligada, e abra a rota direto pela URL.
- `node --test src/lib/*.test.js`
