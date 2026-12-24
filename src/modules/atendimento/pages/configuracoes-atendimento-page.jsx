/**
 * @file Configurações do Atendimento (`/atendimento/configuracoes/:secao`). 6 grupos com abas no
 * padrão das Configurações do CRM; no celular, um seletor só. Cada seção é uma tela própria
 * (`components/configuracoes/`, ou uma página embutida) com os próprios estados de carregamento, erro
 * e acesso por papel. A barra de salvar é uma por tela (`TelaComRascunhos`).
 */
import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bot,
  Check,
  FlaskConical,
  MessageCircle,
  Power,
  UsersRound,
} from 'lucide-react';
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ModalPresence } from '@/components/motion/modal-presence';
import { RealceAtivo } from '@/components/motion/realce-ativo';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { PageHeader } from '@/components/page-header';
import { PageHeaderEmbutido } from '@/components/page-header-contexto';
import { NativeSelect } from '@/components/ui/native-select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

import { TelaComRascunhos } from '../components/configuracoes/barra-de-salvar';
import { SecaoArquivos } from '../components/configuracoes/secao-arquivos';
import { SecaoAssinatura } from '../components/configuracoes/secao-assinatura';
import { SecaoAutonomia } from '../components/configuracoes/secao-autonomia';
import { SecaoBase } from '../components/configuracoes/secao-base';
import { SecaoBot } from '../components/configuracoes/secao-bot';
import { SecaoCampos } from '../components/configuracoes/secao-campos';
import { SecaoCatalogo } from '../components/configuracoes/secao-catalogo';
import { SecaoEquipes } from '../components/configuracoes/secao-equipes';
import { SecaoEtapas } from '../components/configuracoes/secao-etapas';
import { SecaoHorario } from '../components/configuracoes/secao-horario';
import { SecaoInstrucoes } from '../components/configuracoes/secao-instrucoes';
import { SecaoLembretes } from '../components/configuracoes/secao-lembretes';
import { SecaoPersona } from '../components/configuracoes/secao-persona';
import { SecaoPesquisa } from '../components/configuracoes/secao-pesquisa';
import { SecaoPontuacao } from '../components/configuracoes/secao-pontuacao';
import { SecaoPrivacidade } from '../components/configuracoes/secao-privacidade';
import { SecaoRotinas } from '../components/configuracoes/secao-rotinas';
import { SecaoSimulador } from '../components/configuracoes/secao-simulador';
import { SecaoTestesDoBot } from '../components/configuracoes/secao-testes-do-bot';
import { ROTAS_ATENDIMENTO } from '../constants';
import { useConfiguracaoGuiada } from '../hooks/use-configuracao-guiada';
import {
  LISTA_DE_PASSOS,
  passoValido,
  SITUACAO_DO_PASSO,
  vizinhos,
} from '../lib/configuracao-guiada';
import { TEXTOS_GUIADA } from '../lib/configuracao-guiada-textos';
import {
  caminhoDaSecaoAtendimento,
  gruposVisiveisDoAtendimento,
  SECOES_ANTIGAS,
} from '../lib/secoes-configuracoes';
import CanaisPage from './canais-page';
import ConfiguracaoGuiadaPage from './configuracao-guiada-page';
import EtiquetasPage from './etiquetas-page';

const T = Object.freeze({
  navegacao: 'Seções de configuração do atendimento',
  seletor: 'Seção',
  abas: (grupo) => `Seções de ${grupo}`,
  descartarTitulo: 'Descartar alterações não salvas?',
  descartarDescricao: 'O que você mudou nesta tela e não salvou será perdido.',
  descartarConfirmar: 'Descartar alterações',
  continuarEditando: 'Continuar editando',
});

/** Uma tela por seção. */
const TELA_DA_SECAO = Object.freeze({
  bot: SecaoBot,
  guiada: ConfiguracaoGuiadaPage,
  instrucoes: SecaoInstrucoes,
  base: SecaoBase,
  catalogo: SecaoCatalogo,
  arquivos: SecaoArquivos,
  autonomia: SecaoAutonomia,
  rotinas: SecaoRotinas,
  persona: SecaoPersona,
  campos: SecaoCampos,
  etapas: SecaoEtapas,
  simulador: SecaoSimulador,
  testes: SecaoTestesDoBot,
  horario: SecaoHorario,
  equipes: SecaoEquipes,
  etiquetas: EtiquetasPage,
  assinatura: SecaoAssinatura,
  pontuacao: SecaoPontuacao,
  canais: CanaisPage,
  lembretes: SecaoLembretes,
  pesquisa: SecaoPesquisa,
  privacidade: SecaoPrivacidade,
});

const ICONE_DO_GRUPO = Object.freeze({
  ligar: Power,
  saber: BookOpen,
  agir: Bot,
  testar: FlaskConical,
  equipe: UsersRound,
  whatsapp: MessageCircle,
});

/** Clique que abre em outra aba ou janela segue o navegador. */
const cliqueSimples = (event) =>
  !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0);

/** Celular: um seletor com todos os grupos. Tela grande: a lista dos grupos ao lado. */
function NavegacaoDosGrupos({ grupos, grupoAtual, atual, irPara }) {
  return (
    <nav
      aria-label={T.navegacao}
      className="min-w-0 xl:sticky xl:top-5 xl:max-h-[calc(100dvh-2.5rem)] xl:self-start xl:overflow-y-auto"
      data-tour="atendimento-config-nav"
    >
      <div className="xl:hidden">
        <NativeSelect
          aria-label={T.seletor}
          onChange={(event) => irPara(event.target.value)}
          value={atual.key}
        >
          {grupos.map((grupo) => (
            <optgroup key={grupo.key} label={grupo.label}>
              {grupo.secoes.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </optgroup>
          ))}
        </NativeSelect>
      </div>

      <ul className="hidden gap-1.5 xl:grid">
        {grupos.map((grupo) => {
          const Icone = ICONE_DO_GRUPO[grupo.key];
          const ativo = grupo.key === grupoAtual.key;
          const destino = grupo.secoes[0].key;

          return (
            <li key={grupo.key}>
              <Link
                aria-current={ativo ? 'page' : undefined}
                className={cn(
                  'relative flex items-start gap-2.5 rounded-xl border px-3 py-2.5 outline-none transition-colors duration-(--motion-duration-fast) focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset',
                  ativo
                    ? 'border-transparent text-foreground'
                    : 'border-transparent text-muted-foreground hover:border-border/60 hover:bg-accent/40 hover:text-foreground',
                )}
                onClick={(event) => {
                  if (cliqueSimples(event)) {
                    event.preventDefault();

                    if (!ativo) {
                      irPara(destino);
                    }
                  }
                }}
                to={caminhoDaSecaoAtendimento(destino)}
              >
                {ativo && <RealceAtivo grupo="menu-config-atendimento" />}
                <Icone
                  aria-hidden="true"
                  className={cn(
                    'relative mt-0.5 size-4 shrink-0',
                    ativo ? 'text-primary' : 'text-muted-foreground',
                  )}
                />
                <span className="relative grid min-w-0 gap-0.5">
                  <span className="text-sm font-medium">{grupo.label}</span>
                  <span className="text-xs leading-snug text-muted-foreground">
                    {grupo.descricao}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Link da faixa que volta à configuração guiada, num passo. */
function LinkDaGuiada({ passo, irPara, children }) {
  const busca = `?passo=${passo}`;

  return (
    <Link
      className="inline-flex items-center gap-1 font-medium text-primary underline underline-offset-4"
      onClick={(event) => {
        if (cliqueSimples(event)) {
          event.preventDefault();
          irPara('guiada', busca);
        }
      }}
      to={`${ROTAS_ATENDIMENTO.CONFIGURACAO_GUIADA}${busca}`}
    >
      {children}
    </Link>
  );
}

/**
 * Quem veio da configuração guiada (`?guia=<passo>`) vê em que passo está e como voltar. Quando o que
 * foi salvo conclui o passo, a faixa vira "Pronto. Ir para o passo N".
 */
function FaixaDaGuiada({ passo, irPara }) {
  const { passos } = useConfiguracaoGuiada(passo);
  const { indice, situacao } = passos.find((item) => item.chave === passo);
  const { proximo } = vizinhos(passo);
  const pronto = situacao === SITUACAO_DO_PASSO.CONCLUIDO && Boolean(proximo);

  return (
    <TrocaDeConteudo chave={String(pronto)} deslocar={false}>
      <p
        className={cn(
          'mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-3.5 py-2.5 text-sm',
          pronto ? 'border-success/30 bg-success/10' : 'border-primary/30 bg-primary/5',
        )}
        role="status"
      >
        {pronto ? (
          <>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Check aria-hidden="true" className="size-4 text-success" />
              {TEXTOS_GUIADA.pronto}
            </span>
            <LinkDaGuiada irPara={irPara} passo={proximo}>
              {TEXTOS_GUIADA.irParaPasso(indice + 2)}
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </LinkDaGuiada>
          </>
        ) : (
          <>
            <span className="font-medium">
              {TEXTOS_GUIADA.passoDe(indice + 1, LISTA_DE_PASSOS.length)}
            </span>
            <LinkDaGuiada irPara={irPara} passo={passo}>
              <ArrowLeft aria-hidden="true" className="size-3.5" />
              {TEXTOS_GUIADA.voltarParaGuiada}
            </LinkDaGuiada>
          </>
        )}
      </p>
    </TrocaDeConteudo>
  );
}

export default function ConfiguracoesAtendimentoPage() {
  const { secao } = useParams();
  const { search, state } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [params] = useSearchParams();
  const passoDaGuia = passoValido(params.get('guia'));
  const grupos = gruposVisiveisDoAtendimento(user);
  const secoes = grupos.flatMap((grupo) => grupo.secoes);
  const atual = secoes.find((item) => item.key === secao);
  // A barra única cobre os formulários; o assistente de rotina e a limpeza avisam por fora dela.
  const [barraSuja, setBarraSuja] = useState(false);
  const [telaSuja, setTelaSuja] = useState(false);
  const [destino, setDestino] = useState(null);

  if (!atual) {
    const substituta = secoes.find((item) => item.key === SECOES_ANTIGAS[secao]);

    if (substituta) {
      const pathname = caminhoDaSecaoAtendimento(substituta.key);

      return <Navigate replace state={state} to={{ pathname, search }} />;
    }

    const padrao = secoes[0] ? caminhoDaSecaoAtendimento(secoes[0].key) : '/dashboard';

    return <Navigate replace to={padrao} />;
  }

  const grupoAtual = grupos.find((grupo) => grupo.secoes.includes(atual));
  const Tela = TELA_DA_SECAO[atual.key];
  const comAbas = grupoAtual.secoes.length > 1;

  /** Trocar de seção com mudança não salva pede confirmação antes. */
  function irPara(key, busca = '') {
    if (key === atual.key) {
      return;
    }

    const endereco = `${caminhoDaSecaoAtendimento(key)}${busca}`;

    if (barraSuja || telaSuja) {
      setDestino(endereco);
    } else {
      navigate(endereco);
    }
  }

  function confirmarTroca() {
    setBarraSuja(false);
    setTelaSuja(false);
    setDestino(null);
    navigate(destino);
  }

  return (
    <div className="mx-auto w-full max-w-configuracoes">
      <PageHeader eyebrow="Atendimento" title="Configurações do atendimento" />

      <div className="grid gap-6 xl:grid-cols-[13rem_minmax(0,1fr)]">
        <NavegacaoDosGrupos atual={atual} grupoAtual={grupoAtual} grupos={grupos} irPara={irPara} />

        <section
          aria-labelledby="titulo-secao-atendimento"
          className="min-w-0"
          data-tour="atendimento-config-conteudo"
        >
          <h2 className="sr-only" id="titulo-secao-atendimento">
            {atual.label}
          </h2>

          {comAbas && (
            <Tabs
              className="mb-5 hidden xl:flex"
              onValueChange={(key) => irPara(key)}
              value={atual.key}
            >
              <TabsList
                aria-label={T.abas(grupoAtual.label)}
                className="flex w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                variant="line"
              >
                {grupoAtual.secoes.map((item) => (
                  <TabsTrigger key={item.key} value={item.key}>
                    {item.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          )}

          {passoDaGuia && <FaixaDaGuiada irPara={irPara} passo={passoDaGuia} />}

          <PageHeaderEmbutido.Provider value={true}>
            <TelaComRascunhos key={atual.key} onSujoChange={setBarraSuja}>
              <Tela onSujoChange={setTelaSuja} />
            </TelaComRascunhos>
          </PageHeaderEmbutido.Provider>
        </section>
      </div>

      <ModalPresence>
        {destino && (
          <ConfirmationDialog
            cancelLabel={T.continuarEditando}
            confirmLabel={T.descartarConfirmar}
            description={T.descartarDescricao}
            onClose={() => setDestino(null)}
            onConfirm={confirmarTroca}
            pendingLabel="Descartando…"
            title={T.descartarTitulo}
          />
        )}
      </ModalPresence>
    </div>
  );
}
