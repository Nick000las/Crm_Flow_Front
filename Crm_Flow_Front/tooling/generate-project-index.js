/** @file Gera o índice particionado de arquivos em .agents/references/project-index/ a partir de src/. */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

const MAX_SUMMARY_LENGTH = 105;
const MAX_EXPORTS_SHOWN = 6;

const GENERIC_PURPOSE_PATTERNS = [
  /^Renderiza .+ expondo os estados e eventos/,
  /^Organiza a tela de .+ e coordena navegação/,
  /^Compartilha estado e efeitos de .+ entre consumidores/,
  /^Reúne operações reutilizáveis de .+ mantendo cálculos/,
  /^Módulo de aplicação\.$/,
];

const SLICES = [
  {
    file: 'core-and-shared.md',
    title: 'Índice do Projeto — Core, Rotas e Componentes Compartilhados',
    description:
      'Entrada da aplicação, rotas, controles em `src/components/ui/`, componentes compartilhados, hooks globais, `lib/`, `services/`, PWA e estilos.',
    match: (rel) => !rel.startsWith('src/modules/'),
    groupOf: (rel) => {
      const parts = rel.split('/');

      if (parts.length === 2) {
        return 'Entrada (`src/`)';
      }

      if (parts[1] === 'components' && parts[2] === 'ui') {
        return 'Controles UI (`src/components/ui/`)';
      }

      if (parts[1] === 'components' && parts[2] === 'motion') {
        return 'Motion (`src/components/motion/`)';
      }

      const labels = {
        routes: 'Rotas (`src/routes/`)',
        components: 'Componentes compartilhados (`src/components/`)',
        hooks: 'Hooks compartilhados (`src/hooks/`)',
        lib: 'Utilitários puros (`src/lib/`)',
        services: 'Serviços HTTP e sessão (`src/services/`)',
        pwa: 'PWA (`src/pwa/`)',
        styles: 'Estilos (`src/styles/`)',
      };

      return labels[parts[1]] ?? `Outros (\`src/${parts[1]}/\`)`;
    },
  },
  {
    file: 'shell-auth-admin.md',
    title: 'Índice do Projeto — Shell, Auth, Dashboard, Conta, Notificações e Admin',
    description:
      'Navegação (`shell/`), visão geral (`dashboard/`), login/recuperação (`auth/`), aceite legal (`legal/`), guia de configuração (`onboarding/`), acessos do suporte (`suporte/`), página de status (`status/`), preferências (`configuracoes/`), notificações (`notificacoes/`), alertas da equipe (`alertas/`), equipe da empresa (`equipe/`) e painel master (`admin/`).',
    match: (rel) =>
      /^src\/modules\/(shell|dashboard|auth|legal|onboarding|suporte|status|configuracoes|notificacoes|alertas|equipe|admin)\//.test(
        rel,
      ),
    groupOf: (rel) => {
      const mod = rel.split('/')[2];
      const labels = {
        shell: 'Shell e navegação (`src/modules/shell/`)',
        dashboard: 'Dashboard (`src/modules/dashboard/`)',
        auth: 'Autenticação (`src/modules/auth/`)',
        legal: 'Aceite legal (`src/modules/legal/`)',
        onboarding: 'Guia de configuração (`src/modules/onboarding/`)',
        suporte: 'Suporte e impersonação (`src/modules/suporte/`)',
        status: 'Página pública de status (`src/modules/status/`)',
        configuracoes: 'Configurações da conta (`src/modules/configuracoes/`)',
        notificacoes: 'Notificações (`src/modules/notificacoes/`)',
        alertas: 'Alertas da equipe (`src/modules/alertas/`)',
        equipe: 'Equipe da empresa (`src/modules/equipe/`)',
        admin: 'Administração Master (`src/modules/admin/`)',
      };

      return labels[mod] ?? mod;
    },
  },
  {
    file: 'atendimento.md',
    title: 'Índice do Projeto — Módulo Atendimento (Inbox, Canais e IA)',
    description:
      'Caixa de entrada com tempo real (`/atendimento/inbox`, pasta `inbox/`), templates (`/atendimento/templates`, pasta `templates/`), canais do WhatsApp (`/atendimento/canais`), uso mensal de IA (`/atendimento/uso-ia`), APIs, hooks, constantes e regras puras em `src/modules/atendimento/`.',
    match: (rel) => rel.startsWith('src/modules/atendimento/'),
    groupOf: (rel) => {
      const parts = rel.split('/');

      if (parts.length === 4) {
        return 'Base do módulo (`src/modules/atendimento/`)';
      }

      const labels = {
        pages: 'Páginas (`pages/`)',
        components: 'Componentes (`components/`)',
        api: 'Transporte HTTP (`api/`)',
        hooks: 'Hooks (`hooks/`)',
        lib: 'Regras puras (`lib/`)',
        inbox: 'Caixa de entrada (`inbox/`)',
        templates: 'Templates do WhatsApp (`templates/`)',
      };

      return labels[parts[3]] ?? parts[3];
    },
  },
  {
    file: 'assinaturas.md',
    title: 'Índice do Projeto — Módulo Assinaturas (Ciclo, Clientes, Planos, Add-ons e Cupons)',
    description:
      'Uso interno da Matiz: assinaturas e o ciclo delas (`/assinaturas/assinaturas`), a regra do ciclo (`/assinaturas/regras`), clientes e ficha fiscal (`/assinaturas/clientes`), planos (`/assinaturas/planos`), add-ons (`/assinaturas/addons`) e cupons (`/assinaturas/cupons`), APIs, hooks e regras puras em `src/modules/assinaturas/`.',
    match: (rel) => rel.startsWith('src/modules/assinaturas/'),
    groupOf: (rel) => {
      const labels = {
        pages: 'Páginas (`pages/`)',
        components: 'Componentes (`components/`)',
        api: 'Transporte HTTP (`api/`)',
        hooks: 'Hooks (`hooks/`)',
        lib: 'Regras puras (`lib/`)',
      };
      const pasta = rel.split('/')[3];

      return labels[pasta] ?? pasta;
    },
  },
  {
    file: 'financeiro.md',
    title: 'Índice do Projeto — Módulo Financeiro (Lançamentos, Fluxo, Contas e Categorias)',
    description:
      'Contas a receber e a pagar com baixas, estorno e comprovante (`/financeiro/lancamentos`), fluxo de caixa (`/financeiro/fluxo`), contas e transferências (`/financeiro/contas`), conciliação do extrato (`/financeiro/conciliacao`), comissões (`/financeiro/comissoes`), categorias (`/financeiro/categorias`), APIs, hooks e regras puras em `src/modules/financeiro/`.',
    match: (rel) => rel.startsWith('src/modules/financeiro/'),
    groupOf: (rel) => {
      const labels = {
        pages: 'Páginas (`pages/`)',
        components: 'Componentes (`components/`)',
        api: 'Transporte HTTP (`api/`)',
        hooks: 'Hooks (`hooks/`)',
        lib: 'Regras puras (`lib/`)',
      };
      const pasta = rel.split('/')[3];

      return labels[pasta] ?? pasta;
    },
  },
  {
    file: 'regras.md',
    title: 'Índice do Projeto — Regras do tenant (M8.1)',
    description:
      'Regras configuráveis da empresa com rascunho, prévia, ativação, versões e restauração, sem rota própria (usadas pelas comissões do financeiro, M7.4, e pelo ciclo das assinaturas, M9.2): páginas, APIs, hooks e regras puras em `src/modules/regras/`.',
    match: (rel) => rel.startsWith('src/modules/regras/'),
    groupOf: (rel) => {
      const labels = {
        pages: 'Páginas (`pages/`)',
        components: 'Componentes (`components/`)',
        api: 'Transporte HTTP (`api/`)',
        hooks: 'Hooks (`hooks/`)',
        lib: 'Regras puras (`lib/`)',
      };
      const pasta = rel.split('/')[3];

      return labels[pasta] ?? pasta;
    },
  },
  {
    file: 'kanban.md',
    title: 'Índice do Projeto — Módulo Kanban Nativo',
    description:
      'Galeria, quadro nativo, gestão de quadros/equipe, editor de cards, ações em lote, relatório e tempo real em `src/modules/kanban/`.',
    match: (rel) => rel.startsWith('src/modules/kanban/'),
    groupOf: (rel) => {
      const sub = rel.split('/')[3];
      const labels = {
        pages: 'Páginas e CSS (`pages/`)',
        components: 'Componentes (`components/`)',
        hooks: 'Hooks (`hooks/`)',
        lib: 'Regras puras (`lib/`)',
      };

      return labels[sub] ?? 'Raiz do módulo';
    },
  },
  {
    file: 'crm-core.md',
    title: 'Índice do Projeto — CRM (Páginas, APIs, Hooks e Libs)',
    description:
      'Páginas, camada `.api.js`, hooks TanStack Query, funções puras `lib/`, constantes, rotas e query keys de `src/modules/crm/`.',
    match: (rel) =>
      rel.startsWith('src/modules/crm/') && !rel.startsWith('src/modules/crm/components/'),
    groupOf: (rel) => {
      const parts = rel.split('/');

      if (parts.length === 4) {
        return 'Base do módulo (`src/modules/crm/`)';
      }

      const labels = {
        pages: 'Páginas (`pages/`)',
        api: 'Transporte HTTP (`api/`)',
        hooks: 'Hooks (`hooks/`)',
        lib: 'Regras puras (`lib/`)',
        inbox: 'Caixa de entrada (`inbox/`)',
      };

      return labels[parts[3]] ?? parts[3];
    },
  },
  {
    file: 'crm-components.md',
    title: 'Índice do Projeto — CRM (Componentes Operacionais)',
    description:
      'Lista e ficha de leads, atividades, histórico, mesclagem, oportunidades, quadro comercial, forecast, formulários na ficha e projetos.',
    match: (rel) =>
      rel.startsWith('src/modules/crm/components/') &&
      !rel.startsWith('src/modules/crm/components/config-'),
    groupOf: (rel) => {
      const parts = rel.split('/');

      if (parts.length === 5) {
        return 'Leads, busca, filtros e importação (`components/`)';
      }

      const labels = {
        atividades: 'Atividades (`components/atividades/`)',
        forecast: 'Forecast e Assertividade (`components/forecast/`)',
        'formularios-da-pessoa': 'Formulários na ficha (`components/formularios-da-pessoa/`)',
        historico: 'Histórico (`components/historico/`)',
        mesclagem: 'Mesclagem (`components/mesclagem/`)',
        oportunidades: 'Oportunidades (`components/oportunidades/`)',
        ordenavel: 'Listas ordenáveis (`components/ordenavel/`)',
        projetos: 'Projetos vinculados (`components/projetos/`)',
        quadro: 'Quadro comercial (`components/quadro/`)',
      };

      return labels[parts[4]] ?? `Subpasta (\`components/${parts[4]}/\`)`;
    },
  },
  {
    file: 'crm-config-components.md',
    title: 'Índice do Projeto — CRM (Componentes de Configurações)',
    description: 'Todas as 14 subseções de `/crm/configuracoes/:secao` (`components/config-*`).',
    match: (rel) => rel.startsWith('src/modules/crm/components/config-'),
    groupOf: (rel) => {
      const folder = rel.split('/')[4];

      return `\`${folder}/\``;
    },
  },
];

export function collectProductionSourceFiles(rootDir = ROOT_DIR) {
  const srcDir = path.join(rootDir, 'src');
  const files = [];

  function walk(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);

      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (/\.(js|jsx|css)$/.test(entry.name) && !entry.name.endsWith('.test.js')) {
        files.push(path.relative(rootDir, fullPath).split(path.sep).join('/'));
      }
    }
  }

  walk(srcDir);

  return files.sort();
}

function cleanSummary(raw) {
  const normalized = raw
    .replace(/\r?\n/g, ' ')
    .replace(/^\s*\*\s?/gm, ' ')
    .replace(/@layer\s+\S+/g, '')
    .replace(/`/g, "'")
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized) {
    return '';
  }

  if (normalized.length <= MAX_SUMMARY_LENGTH) {
    return normalized;
  }

  return `${normalized.slice(0, MAX_SUMMARY_LENGTH - 1).trimEnd()}…`;
}

function isGenericPurpose(text) {
  return GENERIC_PURPOSE_PATTERNS.some((pattern) => pattern.test(text));
}

function extractExports(content) {
  const symbols = new Set();

  for (const match of content.matchAll(
    /^export\s+(?:default\s+)?(?:async\s+)?(?:function|class|const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)/gm,
  )) {
    symbols.add(match[1]);
  }

  for (const match of content.matchAll(/^export\s*\{([^}]+)\}/gm)) {
    for (const part of match[1].split(',')) {
      const cleaned = part
        .replace(/\/\/.*$/g, '')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .trim();

      if (!cleaned) {
        continue;
      }

      const alias = cleaned.split(/\s+as\s+/);
      const exported = (alias[1] ?? alias[0]).trim();

      if (exported && exported !== 'default') {
        symbols.add(exported);
      }
    }
  }

  return [...symbols];
}

function formatExportsLabel(symbols) {
  if (symbols.length === 0) {
    return '';
  }

  const head = symbols.slice(0, MAX_EXPORTS_SHOWN).join(', ');
  const extra = symbols.length > MAX_EXPORTS_SHOWN ? ` +${symbols.length - MAX_EXPORTS_SHOWN}` : '';

  return `\`${head}${extra}\``;
}

function describeFile(filePath) {
  const content = readFileSync(filePath, 'utf8');

  if (filePath.endsWith('.css')) {
    const cssComment = content.match(/\/\*\s*([\s\S]*?)\s*\*\//);
    const cleaned = cssComment ? cleanSummary(cssComment[1]) : '';

    return cleaned || 'Folha de estilos.';
  }

  const exportsLabel = formatExportsLabel(extractExports(content));
  const jsdocMatch = content.match(/\/\*\*([\s\S]*?)\*\//);
  let purpose = '';

  if (jsdocMatch) {
    const fileTag = jsdocMatch[1].match(/@file\s+([\s\S]*?)(?=@\w+|$)/);

    if (fileTag) {
      purpose = cleanSummary(fileTag[1].replace(/\n\s*\*/g, ' '));
    }
  }

  const usefulPurpose = purpose && !isGenericPurpose(purpose) ? purpose : '';

  if (exportsLabel && usefulPurpose) {
    return `${exportsLabel} · ${usefulPurpose}`;
  }

  if (exportsLabel) {
    return exportsLabel;
  }

  return purpose || 'Ponto de entrada / efeitos colaterais.';
}

function renderSlice(slice, relFiles, rootDir) {
  const groups = new Map();

  for (const rel of relFiles) {
    const groupName = slice.groupOf(rel);

    if (!groups.has(groupName)) {
      groups.set(groupName, []);
    }

    groups.get(groupName).push(rel);
  }

  const lines = [
    `# ${slice.title}`,
    '',
    `> Gerado automaticamente por \`pnpm index:update\` (${relFiles.length} arquivos).`,
    `> ${slice.description}`,
    '',
  ];

  for (const [groupName, items] of groups.entries()) {
    lines.push(`## ${groupName}`, '');

    for (const rel of items) {
      const description = describeFile(path.join(rootDir, rel));

      lines.push(`- \`${rel}\` — ${description}`);
    }

    lines.push('');
  }

  lines.push('Voltar ao [Índice de Arquivos](INDEX.md) ou ao [Índice Geral](../../INDEX.md).', '');

  return lines.join('\n');
}

function renderMasterIndex(sliceStats, totalFiles) {
  const rows = sliceStats.map(
    ({ slice, count }) => `| [${slice.file}](${slice.file}) | ${count} | ${slice.description} |`,
  );

  return [
    '# Índice Completo de Arquivos do Projeto (`src/`)',
    '',
    `> Gerado automaticamente por \`pnpm index:update\` — cobre todos os **${totalFiles} arquivos de produção** em \`src/\`.`,
    '> Abra **apenas o slice da área que você vai alterar** para localizar arquivos e símbolos exportados sem ler o repositório inteiro.',
    '',
    '## Mapa de Rotas (URL → Página)',
    '',
    '| Rota / URL | Página principal | Slice do índice |',
    '| --- | --- | --- |',
    '| `/login` | `src/modules/auth/pages/email-login.jsx` | [shell-auth-admin.md](shell-auth-admin.md) |',
    '| `/dashboard` | `src/modules/dashboard/pages/dashboard-page.jsx` | [shell-auth-admin.md](shell-auth-admin.md) |',
    '| `/configuracoes` | `src/modules/configuracoes/pages/configuracoes-page.jsx` | [shell-auth-admin.md](shell-auth-admin.md) |',
    '| `/configuracoes/equipe` | `src/modules/equipe/pages/equipe-page.jsx` | [shell-auth-admin.md](shell-auth-admin.md) |',
    '| `/convite` (pública) | `src/modules/auth/pages/convite-page.jsx` | [shell-auth-admin.md](shell-auth-admin.md) |',
    '| `/alertas` | `src/modules/alertas/pages/alertas-page.jsx` | [shell-auth-admin.md](shell-auth-admin.md) |',
    '| `/guia` | `src/modules/onboarding/pages/guia-page.jsx` | [shell-auth-admin.md](shell-auth-admin.md) |',
    '| `/roteiro` | `src/modules/onboarding/pages/roteiro-page.jsx` | [shell-auth-admin.md](shell-auth-admin.md) |',
    '| `/acessos-suporte` | `src/modules/suporte/pages/acessos-do-suporte-page.jsx` | [shell-auth-admin.md](shell-auth-admin.md) |',
    '| `/sessao-suporte/:id` (aba de suporte) | `src/modules/suporte/sessao/sessao-de-suporte-provider.jsx` | [shell-auth-admin.md](shell-auth-admin.md) |',
    '| `/status` (pública) | `src/modules/status/pages/status-page.jsx` | [shell-auth-admin.md](shell-auth-admin.md) |',
    '| `/kanban` | `src/modules/kanban/pages/boards-gallery-page.jsx` | [kanban.md](kanban.md) |',
    '| `/kanban?quadro=:id` | `src/modules/kanban/pages/kanban-page.jsx` | [kanban.md](kanban.md) |',
    '| `/kanban/quadros` | `src/modules/kanban/pages/boards-management-page.jsx` | [kanban.md](kanban.md) |',
    '| `/kanban/pipeline/:quadroRef` | `src/modules/crm/pages/quadro-page.jsx` | [crm-core.md](crm-core.md) · [crm-components.md](crm-components.md) |',
    '| `/crm` e `/crm/leads/:leadId` | `src/modules/crm/pages/leads-page.jsx` | [crm-core.md](crm-core.md) · [crm-components.md](crm-components.md) |',
    '| `/crm/forecast` | `src/modules/crm/pages/forecast-page.jsx` | [crm-core.md](crm-core.md) · [crm-components.md](crm-components.md) |',
    '| `/crm/importar` | `src/modules/crm/pages/importar-page.jsx` | [crm-core.md](crm-core.md) · [crm-components.md](crm-components.md) |',
    '| `/exportar` | `src/modules/crm/pages/exportar-page.jsx` | [crm-core.md](crm-core.md) · [crm-components.md](crm-components.md) |',
    '| `/crm/configuracoes/:secao?` | `src/modules/crm/pages/configuracoes-page.jsx` | [crm-config-components.md](crm-config-components.md) |',
    '| `/f/:token` (público) | `src/modules/crm/pages/formulario-publico-page.jsx` | [crm-core.md](crm-core.md) |',
    '| `/lembretes/descadastro?token=` (público) | `src/modules/crm/pages/descadastro-lembretes-page.jsx` | [crm-core.md](crm-core.md) |',
    '| `/atendimento/inbox?conversa=:id` | `src/modules/atendimento/pages/inbox-page.jsx` | [atendimento.md](atendimento.md) |',
    '| `/atendimento/templates` | `src/modules/atendimento/pages/templates-page.jsx` | [atendimento.md](atendimento.md) |',
    '| `/atendimento/canais` | `src/modules/atendimento/pages/canais-page.jsx` | [atendimento.md](atendimento.md) |',
    '| `/atendimento/uso-ia` | `src/modules/atendimento/pages/uso-ia-page.jsx` | [atendimento.md](atendimento.md) |',
    '| `/assinaturas/assinaturas?busca=&situacao=&planoId=&pagina=` | `src/modules/assinaturas/pages/assinaturas-page.jsx` | [assinaturas.md](assinaturas.md) |',
    '| `/assinaturas/assinaturas/nova?clienteId=` | `src/modules/assinaturas/pages/nova-assinatura-page.jsx` | [assinaturas.md](assinaturas.md) |',
    '| `/assinaturas/assinaturas/:assinaturaId` | `src/modules/assinaturas/pages/assinatura-page.jsx` | [assinaturas.md](assinaturas.md) |',
    '| `/assinaturas/regras` | `src/modules/assinaturas/pages/regras-page.jsx` | [assinaturas.md](assinaturas.md) |',
    '| `/assinaturas/clientes?busca=&situacao=&pagina=` | `src/modules/assinaturas/pages/clientes-page.jsx` | [assinaturas.md](assinaturas.md) |',
    '| `/assinaturas/clientes/:clienteId` | `src/modules/assinaturas/pages/cliente-page.jsx` | [assinaturas.md](assinaturas.md) |',
    '| `/assinaturas/planos` | `src/modules/assinaturas/pages/catalogo-page.jsx` | [assinaturas.md](assinaturas.md) |',
    '| `/assinaturas/addons` | `src/modules/assinaturas/pages/catalogo-page.jsx` | [assinaturas.md](assinaturas.md) |',
    '| `/assinaturas/cupons` | `src/modules/assinaturas/pages/cupons-page.jsx` | [assinaturas.md](assinaturas.md) |',
    '| `/financeiro/lancamentos?aba=&lancamento=:id` | `src/modules/financeiro/pages/lancamentos-page.jsx` | [financeiro.md](financeiro.md) |',
    '| `/financeiro/fluxo` | `src/modules/financeiro/pages/fluxo-page.jsx` | [financeiro.md](financeiro.md) |',
    '| `/financeiro/contas` | `src/modules/financeiro/pages/contas-page.jsx` | [financeiro.md](financeiro.md) |',
    '| `/financeiro/conciliacao?conta=&situacao=` | `src/modules/financeiro/pages/conciliacao-page.jsx` | [financeiro.md](financeiro.md) |',
    '| `/financeiro/comissoes?aba=&lancamento=:id` | `src/modules/financeiro/pages/comissoes-page.jsx` | [financeiro.md](financeiro.md) |',
    '| `/financeiro/categorias` | `src/modules/financeiro/pages/categorias-page.jsx` | [financeiro.md](financeiro.md) |',
    '| `/admin/login` | `src/modules/admin/pages/admin-login-page.jsx` | [shell-auth-admin.md](shell-auth-admin.md) |',
    '| `/admin` e `/admin/tenants` | `src/modules/admin/pages/tenants-page.jsx` | [shell-auth-admin.md](shell-auth-admin.md) |',
    '| `/admin/tenants/:tenantId` | `src/modules/admin/pages/tenant-detail-page.jsx` | [shell-auth-admin.md](shell-auth-admin.md) |',
    '| `/admin/trial` | `src/modules/admin/pages/trial-page.jsx` | [shell-auth-admin.md](shell-auth-admin.md) |',
    '| `/admin/armazenamento` | `src/modules/admin/pages/armazenamento-page.jsx` | [shell-auth-admin.md](shell-auth-admin.md) |',
    '| `/admin/uso-ia` | `src/modules/admin/pages/uso-ia-page.jsx` | [shell-auth-admin.md](shell-auth-admin.md) |',
    '| `/admin/assistente` | `src/modules/admin/pages/demandas-assistente-page.jsx` | [shell-auth-admin.md](shell-auth-admin.md) |',
    '| `/admin/documentos-legais` | `src/modules/admin/pages/documentos-legais-page.jsx` | [shell-auth-admin.md](shell-auth-admin.md) |',
    '| `/admin/acessos` | `src/modules/admin/pages/acessos-page.jsx` | [shell-auth-admin.md](shell-auth-admin.md) |',
    '| `/admin/status` | `src/modules/admin/pages/status-admin-page.jsx` | [shell-auth-admin.md](shell-auth-admin.md) |',
    '',
    '## Slices particionados (arquivo → exports · finalidade)',
    '',
    '| Arquivo de índice | Arquivos | O que cobre |',
    '| --- | ---: | --- |',
    ...rows,
    '',
    '## Como manter sincronizado',
    '',
    'Sempre que adicionar, remover ou renomear um arquivo em `src/`, rode `pnpm index:update`',
    '(ou `node tooling/generate-project-index.js`). O teste `tooling/agents-integrity.test.js` falha',
    'automaticamente se o índice ficar desatualizado.',
    '',
    'Voltar ao [Índice Geral](../../INDEX.md).',
    '',
  ].join('\n');
}

function formatGeneratedFiles(rootDir, filePaths) {
  const prettierBin = path.join(rootDir, 'node_modules', '.bin', 'prettier');

  if (!existsSync(prettierBin) || filePaths.length === 0) {
    return;
  }

  spawnSync(prettierBin, ['--write', ...filePaths], {
    cwd: rootDir,
    stdio: 'ignore',
  });
}

export function generateProjectIndex(rootDir = ROOT_DIR) {
  const outDir = path.join(rootDir, '.agents', 'references', 'project-index');
  const allFiles = collectProductionSourceFiles(rootDir);
  const assigned = new Set();
  const sliceStats = [];
  const writtenFiles = [];

  mkdirSync(outDir, { recursive: true });

  for (const slice of SLICES) {
    const matched = allFiles.filter((rel) => slice.match(rel));

    for (const rel of matched) {
      assigned.add(rel);
    }

    const outPath = path.join(outDir, slice.file);

    writeFileSync(outPath, renderSlice(slice, matched, rootDir), 'utf8');
    writtenFiles.push(outPath);
    sliceStats.push({ slice, count: matched.length });
  }

  const unassigned = allFiles.filter((rel) => !assigned.has(rel));

  if (unassigned.length > 0) {
    throw new Error(`Arquivos sem slice no project-index:\n${unassigned.join('\n')}`);
  }

  const indexPath = path.join(outDir, 'INDEX.md');

  writeFileSync(indexPath, renderMasterIndex(sliceStats, allFiles.length), 'utf8');
  writtenFiles.push(indexPath);
  formatGeneratedFiles(rootDir, writtenFiles);

  return { totalFiles: allFiles.length, sliceStats };
}

const isCliEntry =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isCliEntry) {
  const { totalFiles, sliceStats } = generateProjectIndex();
  const summary = sliceStats.map(({ slice, count }) => `${slice.file}: ${count}`).join(', ');

  process.stdout.write(`Índice atualizado (${totalFiles} arquivos) -> ${summary}\n`);
}
