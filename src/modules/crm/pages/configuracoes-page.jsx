/**
 * @file Área Configurações do CRM (`/crm/configuracoes/:secao`). Agrupa as subseções em hubs
 * temáticos com abas internas para aproximar recursos relacionados, mantendo todas as URLs
 * diretas (`/crm/configuracoes/:secao`) e redirecionando `/crm/configuracoes/formularios` para
 * `/crm/formularios`.
 */
import { ImageIcon, KanbanSquare, ShieldCheck, SlidersHorizontal, Zap } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';

import { RealceAtivo } from '@/components/motion/realce-ativo';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { PageHeader } from '@/components/page-header';
import { NativeSelect } from '@/components/ui/native-select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useRecarregarSessaoAoAbrir } from '@/hooks/use-recarregar-sessao';
import { useAuth } from '@/hooks/useAuth';
import { temFeature } from '@/lib/acesso';
import { cn } from '@/lib/utils';
import { caminhoDaSecaoAtendimento } from '@/modules/atendimento/lib/secoes-configuracoes';

import { SecaoAssistente } from '../components/config-assistente/secao-assistente';
import { SecaoCampos } from '../components/config-campos/secao-campos';
import { SecaoCatalogo } from '../components/config-catalogo/secao-catalogo';
import { SecaoCnpj } from '../components/config-cnpj/secao-cnpj';
import { SecaoDistribuicao } from '../components/config-distribuicao/secao-distribuicao';
import { SecaoDuplicidade } from '../components/config-duplicidade/secao-duplicidade';
import { SecaoLayout } from '../components/config-layout/secao-layout';
import { SecaoLgpd } from '../components/config-lgpd/secao-lgpd';
import { SecaoListas } from '../components/config-listas/secao-listas';
import { SecaoMarca } from '../components/config-marca/secao-marca';
import { SecaoPermissoes } from '../components/config-permissoes/secao-permissoes';
import { SecaoPipelines } from '../components/config-pipelines/secao-pipelines';
import { SecaoRegras } from '../components/config-regras/secao-regras';
import { SecaoScore } from '../components/config-score/secao-score';
import { CLASSE_LINK } from '../components/funil-editor/link-de-configuracao';
import { RascunhoConfigProvider } from '../components/rascunho-config-provider';
import { CRM_FEATURES } from '../constants';
import { ABAS_EM_UMA_LINHA, useAbaAVista } from '../hooks/use-aba-a-vista';
import { useRascunhoConfig } from '../hooks/use-rascunho-config';
import { podeAbrirCatalogoDoAtendimento } from '../lib/atalho-do-catalogo';
import { caminhoDaSecao, secoesVisiveis } from '../lib/secoes-configuracoes';
import { ROTAS_CRM } from '../rotas';

/** Tela de cada subseção pronta. Subseção nova = uma entrada aqui + `pronta` no lib. */
const TELA_DA_SECAO = Object.freeze({
  layout: SecaoLayout,
  campos: SecaoCampos,
  listas: SecaoListas,
  pipelines: SecaoPipelines,
  regras: SecaoRegras,
  permissoes: SecaoPermissoes,
  duplicidade: SecaoDuplicidade,
  distribuicao: SecaoDistribuicao,
  pontuacao: SecaoScore,
  enriquecimento: SecaoCnpj,
  privacidade: SecaoLgpd,
  assistente: SecaoAssistente,
  catalogo: SecaoCatalogo,
  marca: SecaoMarca,
});

/**
 * Hubs temáticos de configuração. Itens relacionados (ex.: Campos, Listas, Regras, Permissões e
 * Layout) viram abas internas dentro do mesmo hub, reduzindo a navegação lateral.
 */
const HUBS_CONFIGURACOES = [
  {
    key: 'ficha',
    label: 'Ficha e campos',
    description: 'Campos, listas, regras e layout.',
    icon: SlidersHorizontal,
    keys: ['campos', 'listas', 'regras', 'permissoes', 'layout'],
  },
  {
    key: 'pipelines',
    label: 'Funis',
    description: 'Funis, etapas e pós-venda.',
    icon: KanbanSquare,
    keys: ['pipelines'],
  },
  {
    key: 'automacao',
    label: 'Automação comercial',
    description: 'Distribuição e perfil.',
    icon: Zap,
    keys: ['distribuicao', 'pontuacao'],
  },
  {
    key: 'dados',
    label: 'Dados e privacidade',
    description: 'Duplicidade, CNPJ, LGPD, assistente e catálogo.',
    icon: ShieldCheck,
    keys: ['duplicidade', 'enriquecimento', 'privacidade', 'assistente', 'catalogo'],
  },
  {
    key: 'marca',
    label: 'Marca do orçamento',
    description: 'Logo do PDF enviado ao cliente.',
    icon: ImageIcon,
    keys: ['marca'],
  },
];

function montarHubs(secoes) {
  const porChave = new Map(secoes.map((s) => [s.key, s]));
  const usadas = new Set();
  const hubs = HUBS_CONFIGURACOES.map((hub) => {
    const itens = hub.keys.map((key) => porChave.get(key)).filter(Boolean);

    itens.forEach((item) => usadas.add(item.key));

    // Quem só consulta vê apenas o Catálogo deste grupo: o nome do grupo acompanha.
    if (hub.key === 'dados' && itens.length === 1 && itens[0].key === 'catalogo') {
      return { ...hub, label: itens[0].label, description: 'Produtos e serviços.', itens };
    }

    return { ...hub, itens };
  }).filter((hub) => hub.itens.length > 0);
  const restantes = secoes.filter((s) => !usadas.has(s.key));

  if (restantes.length > 0) {
    hubs.push({
      key: 'outras',
      label: 'Outras',
      icon: SlidersHorizontal,
      itens: restantes,
    });
  }

  return hubs;
}

function NavegacaoHubs({ hubs, hubAtivo, onIrParaSecao }) {
  return (
    <nav
      aria-label="Seções de configuração"
      data-tour="crm-settings-nav"
      className="sticky top-0 z-10 min-w-0 max-w-full bg-background/95 py-1 backdrop-blur xl:top-5 xl:max-h-[calc(100dvh-2.5rem)] xl:w-60 xl:shrink-0 xl:self-start xl:overflow-y-auto xl:bg-transparent xl:py-0 xl:backdrop-blur-none"
    >
      <div className="xl:hidden">
        <NativeSelect
          aria-label="Área de configuração do CRM"
          onChange={(event) => {
            const escolhido = hubs.find((hub) => hub.key === event.target.value);

            if (escolhido?.itens[0]) {
              onIrParaSecao(escolhido.itens[0].key);
            }
          }}
          value={hubAtivo.key}
        >
          {hubs.map((hub) => (
            <option key={hub.key} value={hub.key}>
              {hub.label}
            </option>
          ))}
        </NativeSelect>
      </div>

      <ul className="hidden gap-1.5 xl:grid">
        {hubs.map((hub) => {
          const Icon = hub.icon;
          const atual = hub.key === hubAtivo.key;
          const destino = hub.itens[0].key;

          return (
            <li key={hub.key}>
              <Link
                aria-current={atual ? 'page' : undefined}
                className={cn(
                  'relative flex items-start gap-2.5 rounded-xl border px-3 py-2.5 outline-none transition-colors duration-(--motion-duration-fast)',
                  'focus-visible:ring-2 focus-visible:ring-ring/50',
                  atual
                    ? 'border-transparent text-foreground'
                    : 'border-transparent text-muted-foreground hover:border-border/60 hover:bg-accent/40 hover:text-foreground',
                )}
                onClick={(event) => {
                  if (
                    atual ||
                    event.metaKey ||
                    event.ctrlKey ||
                    event.shiftKey ||
                    event.altKey ||
                    event.button !== 0
                  ) {
                    return;
                  }

                  event.preventDefault();
                  onIrParaSecao(destino);
                }}
                to={caminhoDaSecao(destino)}
              >
                {atual && <RealceAtivo grupo="menu-config-crm" />}
                <Icon
                  aria-hidden="true"
                  className={cn(
                    'relative mt-0.5 size-4 shrink-0',
                    atual ? 'text-primary' : 'text-muted-foreground',
                  )}
                />
                <span className="relative grid min-w-0 gap-0.5">
                  <span className="text-sm font-medium">{hub.label}</span>
                  {hub.description && (
                    <span className="text-xs leading-snug text-muted-foreground">
                      {hub.description}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** O que era uma tela só de atalho vira uma linha no grupo, com o caminho para o lugar certo. */
function NotaDoHub({ hub }) {
  const { user } = useAuth();

  if (hub === 'automacao' && temFeature(user, CRM_FEATURES.INATIVIDADE)) {
    return (
      <p className="text-xs text-muted-foreground">
        Os dias para um lead esfriar ficam em cada etapa, no editor do{' '}
        <Link className={CLASSE_LINK} to={caminhoDaSecao('pipelines')}>
          funil
        </Link>
        .
      </p>
    );
  }

  if (hub === 'dados' && podeAbrirCatalogoDoAtendimento(user)) {
    return (
      <p className="text-xs text-muted-foreground">
        O catálogo de produtos e serviços fica no{' '}
        <Link className={CLASSE_LINK} to={caminhoDaSecaoAtendimento('catalogo')}>
          Atendimento
        </Link>
        .
      </p>
    );
  }

  return null;
}

function ConteudoConfiguracoes({ hubs, hubAtivo, atual }) {
  const navigate = useNavigate();
  const { confirmarDescarte } = useRascunhoConfig();
  const Tela = TELA_DA_SECAO[atual.key];
  const refDasAbas = useAbaAVista(atual.key);

  function irParaSecao(proxima) {
    if (proxima === atual.key) {
      return;
    }

    confirmarDescarte(() => navigate(caminhoDaSecao(proxima)));
  }

  const comAbas = hubAtivo.itens.length > 1;

  return (
    <div className="flex min-w-0 flex-col gap-6 xl:flex-row xl:items-start">
      <NavegacaoHubs hubAtivo={hubAtivo} hubs={hubs} onIrParaSecao={irParaSecao} />
      <section
        aria-labelledby="config-secao-titulo"
        data-tour="crm-settings-content"
        className="min-w-0 flex-1 space-y-5"
      >
        <div className="space-y-3">
          <h2
            className={cn('text-base font-semibold text-foreground', comAbas && 'sr-only')}
            id="config-secao-titulo"
          >
            {comAbas ? hubAtivo.label : atual.label}
          </h2>

          {comAbas && (
            <Tabs onValueChange={irParaSecao} value={atual.key}>
              <TabsList
                aria-label={`Subseções de ${hubAtivo.label}`}
                className={cn('w-full', ABAS_EM_UMA_LINHA)}
                ref={refDasAbas}
                variant="line"
              >
                {hubAtivo.itens.map((item) => (
                  <TabsTrigger key={item.key} value={item.key}>
                    {item.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          )}
        </div>

        <TrocaDeConteudo chave={atual.key}>
          <Tela />
        </TrocaDeConteudo>

        {/* A nota vai abaixo da seção: enquanto ela carrega, apareceria e depois desceria. */}
        <div className="transition-[opacity,visibility] duration-(--motion-duration-fast) empty:hidden [section:has([aria-busy=true])_&]:invisible [section:has([aria-busy=true])_&]:opacity-0">
          <NotaDoHub hub={hubAtivo.key} />
        </div>
      </section>
    </div>
  );
}

/**
 * Área Configurações do CRM (`/crm/configuracoes/:secao`). Papel e flag
 * valem por subseção (`secoesVisiveis`). Sem `:secao`, ou com uma que o
 * usuário não vê, vai para a primeira visível; sem nenhuma, volta para a lista.
 */
export default function ConfiguracoesCrmPage() {
  const { secao } = useParams();
  const { search } = useLocation();
  const { user } = useAuth();

  useRecarregarSessaoAoAbrir(secao);

  // Links antigos de Formulários em Configurações redirecionam para a nova página dedicada.
  if (secao === 'formularios') {
    return <Navigate replace to={{ pathname: ROTAS_CRM.FORMULARIOS, search }} />;
  }

  // Links antigos de telas que só apontavam para outra.
  if (secao === 'inatividade') {
    return <Navigate replace to={{ pathname: caminhoDaSecao('pipelines'), search }} />;
  }

  const comAtalho = podeAbrirCatalogoDoAtendimento(user);

  if (secao === 'catalogo' && comAtalho) {
    return <Navigate replace to={caminhoDaSecaoAtendimento('catalogo')} />;
  }

  const secoes = secoesVisiveis(user).filter((item) => !(comAtalho && item.key === 'catalogo'));
  const hubs = montarHubs(secoes);
  const atual = secoes.find((item) => item.key === secao);

  if (!atual) {
    const primeiraChave = hubs[0]?.itens[0]?.key ?? secoes[0]?.key;
    const destino = primeiraChave ? caminhoDaSecao(primeiraChave) : ROTAS_CRM.LISTA;

    return <Navigate replace to={destino} />;
  }

  const hubAtivo = hubs.find((hub) => hub.itens.some((item) => item.key === atual.key)) ?? hubs[0];

  return (
    <div className="mx-auto w-full min-w-0 max-w-configuracoes">
      <RascunhoConfigProvider>
        <PageHeader eyebrow="CRM" title="Configurações do CRM" />
        <ConteudoConfiguracoes atual={atual} hubAtivo={hubAtivo} hubs={hubs} />
      </RascunhoConfigProvider>
    </div>
  );
}
