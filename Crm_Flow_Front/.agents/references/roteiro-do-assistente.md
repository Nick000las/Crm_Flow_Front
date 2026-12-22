# Roteiro do assistente (M8.4)

Configuração guiada do DONO em `/roteiro` (`src/modules/onboarding/`). Contrato: seção M8.4 do handoff
do front M8, no repositório do back.

- **Passos:** sempre os de `GET /onboarding/roteiro`; nunca fixe a lista no front. O estado `feito` vem
  dos dados: depois de salvar, o roteiro é relido.
- **Tela de cada alvo:** o `link` do passo. O front só o mostra se a tela existir e estiver liberada
  (`telaDoLink` em `src/modules/onboarding/lib/roteiro.js`). "Ajustar" depende de `recebeProposta`: ao
  ensinar uma tela a receber a proposta (`ReceberProposta`), inclua o alvo ali. Sem desenho próprio em
  `PreviaDoPasso`, a prévia é a genérica.
- **Rotas do contrato:** `/alertas`, `/crm/configuracoes/lembretes` e `/financeiro/comissoes` são usadas
  pelo back: não renomeie sem avisar.
- **Abertura:** `useAberturaDoRoteiro` (no `AppLayout`) olha só o usuário da entrada; a página chama
  `POST /onboarding/roteiro/oferecido`. Depois, só pelo menu ou pelo guia.
- **Conversa:** o mesmo `AssistenteCard` das telas. "Ajustar" navega com
  `state.propostaDoAssistente`, e `ReceberProposta` abre o formulário da tela preenchido.
- **Sugestões prontas:** salvas sem `textoOriginal`, uma por vez, travadas até o roteiro ser relido.
- **Comissão:** salvar gera rascunho; a `PreviaDialog` abre para ativar.
- **Suporte:** só leitura; sem conversa, sem confirmar, sem pular.
