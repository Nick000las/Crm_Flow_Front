# Agentes em paralelo

## Regras

- Use o máximo de agentes que a tarefa permitir; o limite é a independência das partes, não um número.
- Divida por área, por camada ou por etapa que não depende da anterior; testes e docs andam junto com o código.
- Cada arquivo tem um dono por vez.
- Arquivo comum (`package.json`, `src/index.css`, `src/styles/`, `src/components/`, `src/lib/telas.jsx`, `src/lib/modules-registry.js`, `src/lib/tours.js`, `src/routes/`, `.agents/`) fica com um só agente ou com quem coordena.
- Rode sozinho: mover pastas, atualizar dependências, formatar em massa.
- Cada agente usa porta e pasta de build próprias e encerra só o que iniciou; `test:e2e` usa a porta 4173 e a pasta `dist-e2e`, então roda um por vez.
- Agente não faz commit nem push, não lê `.env` e não acessa banco ou serviço real.
- Comando pesado (lint, testes, build) usa o limite de memória do [CLAUDE.md](../../CLAUDE.md).

Modelo, na dúvida o mais capaz:

- Haiku: busca, inventário, conferência de texto, ajuste mecânico.
- Sonnet: implementação comum, testes, correções, documentação.
- Opus: arquitetura, segurança, sessão, concorrência, revisão final.

## Exemplar

- O pedido traz: objetivo, arquivos do agente, o que não tocar, o que ler em `.agents/`, checagens exigidas e formato do relatório.

## Armadilhas

- Relatório não é prova: quem coordena lê o diff e roda a validação do conjunto; em mudança visual, olha os prints.

## Validar

- `git status` só mostra arquivos esperados, e a validação padrão passa com tudo junto.
