# Flow CRM Frontend: regras para IA

Comece por [.agents/AGENTS.md](.agents/AGENTS.md): a tabela diz o que ler e como validar cada tarefa. Leia só o que ela indicar.

## Inegociáveis

- React 19 com JavaScript (JSX), Vite, Tailwind 4 e Base UI: sem TypeScript e sem framework ou biblioteca de interface nova.
- Use os controles de `src/components/ui/` e as peças que já existem; não crie padrão paralelo.
- Nada surge nem some do nada, e a animação respeita "reduzir movimento" e nunca atrasa o clique.
- Toda tela funciona de 320 a 1440 px, nos temas claro e escuro; erro de formulário não quebra o layout.
- Nenhuma tela deixa erro ou aviso no console.
- Texto de tela em português simples, sem termo interno.
- Quem autoriza é o back; esconder no front é só conforto.
- Nada de token ou dado de pessoa em `localStorage`, cache, console ou monitoramento.
- Não desligue regra de lint para passar.
- Não leia nem altere `.env`; não envie e-mail ou mensagem real.
- O usuário pode estar com `pnpm dev` aberto e editando: não reinicie o servidor nem encerre processo que você não iniciou.
- Trabalhe com o máximo de agentes em paralelo (Haiku, Sonnet, Opus), sem dividir arquivo: [agentes em paralelo](.agents/patterns/agentes-em-paralelo.md).
- Rode comando pesado com limite de memória: `systemd-run --user --scope -q -p MemoryMax=4G -p MemorySwapMax=0 <comando>`.
- Mudou comportamento, padrão, comando ou deploy: atualize `.agents/` na mesma entrega.
- Commit só quando pedido e só dos arquivos da tarefa (nunca `git add -A`): `[ Tipo ] => descrição (front)`.

Regra nova vai em `.agents/`, não aqui.
