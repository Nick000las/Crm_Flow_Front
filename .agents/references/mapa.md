# Mapa de pastas

- `src/main.jsx`: escolhe entre o app com sessão e as páginas públicas; `src/index.css`: tokens e tema.
- `src/components/`: peças compostas (cabeçalho, estados, confirmação, aviso, esqueletos).
- `src/components/ui/`: controles básicos; `src/components/motion/`: animações.
- `src/hooks/`: sessão, login, tema, tutorial, atalhos, pré-carregamento.
- `src/lib/`: menu (`modules-registry.js`), telas (`telas.jsx`), acesso, tutoriais, validação, monitoramento.
- `src/services/`: HTTP, erros, sessão e endereço do socket.
- `src/routes/`: árvore de rotas de empresa, login e MASTER.
- `src/pwa/`: instalação, atualização e service worker.
- `src/styles/`: tema claro, movimento, animações e tutorial.
- `src/modules/admin/`: área MASTER (empresas, armazenamento, uso de IA).
- `src/modules/agenda/`: agenda, cadastro, lista de espera e agendamento público.
- `src/modules/atendimento/`: bot, configurações, canais, métricas; em `inbox/`, conversas; em `templates/`, mensagens aprovadas.
- `src/modules/auth/`: login, ativação, MFA e recuperação.
- `src/modules/configuracoes/`: Minha conta e Google Agenda.
- `src/modules/crm/`: pessoas e negócios.
- `src/modules/dashboard/`: Início.
- `src/modules/kanban/`: quadros nativos.
- `src/modules/notificacoes/`: sino.
- `src/modules/shell/`: casca, menu lateral e busca rápida.
- `e2e/`: Playwright com API simulada; `e2e-real/`: com o back real em Docker.
- `tooling/`: formatação, pré-commit, medição de navegação, regras de lint e teste destas instruções. `tooling/marketing/`: oficina dos vídeos e artes ([LEIAME](../../tooling/marketing/LEIAME.md), [padrão](videos.md)); as entregas ficam em `docs/marketing/`.
- `build/`: plugin do PWA; `public/`: ícones e manifesto; `deploy/`: Caddy, com o `Dockerfile` da raiz.
- `docs/`: PWA, testes com o back real, estudos de tela e planos antigos (podem estar desatualizados).

## CRM por dentro (`src/modules/crm/components/`)

- Pessoa: `atividades`, `historico`, `projetos`, `agendamentos`, `formularios-da-pessoa`, `oportunidades`, `mesclagem` e a ficha na raiz.
- Vendas: `negocios`, `negocio`, `quadro`, `funil-editor`, `forecast`.
- Configurações: `config-*`, uma pasta por seção; lista ordenável em `ordenavel`.

## Atendimento por dentro (`src/modules/atendimento/components/`)

- Seções: `configuracoes`, com o catálogo em `configuracoes/catalogo`; primeiro uso em `configuracao-guiada`.
- Rotina do bot em desenho: `fluxo`. Números: `metricas`.
- Pessoa: `historico-da-pessoa` e `exportacao-do-titular`.
