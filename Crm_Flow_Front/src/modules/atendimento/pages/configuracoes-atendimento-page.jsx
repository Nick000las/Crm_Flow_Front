/**
 * @file Configurações do Atendimento (`/atendimento/configuracoes/:secao`). Navegação interna por
 * seções, no padrão das Configurações do CRM; cada seção é uma tela própria (`components/configuracoes/`)
 * com os próprios estados de carregamento, erro e acesso por papel.
 */
import { useState } from 'react';
import { Settings2 } from 'lucide-react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ModalPresence } from '@/components/motion/modal-presence';
import { PageHeader } from '@/components/page-header';
import { buttonVariants } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { temFeature } from '@/lib/acesso';
import { cn } from '@/lib/utils';

import { AtendimentoEmBreve } from '../components/atendimento-em-breve';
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
import { SecaoPoliticas } from '../components/configuracoes/secao-politicas';
import { SecaoPontuacao } from '../components/configuracoes/secao-pontuacao';
import { SecaoPrivacidade } from '../components/configuracoes/secao-privacidade';
import { SecaoRotinas } from '../components/configuracoes/secao-rotinas';
import { SecaoSimulador } from '../components/configuracoes/secao-simulador';
import { SecaoTestesDoBot } from '../components/configuracoes/secao-testes-do-bot';
import { SecaoVisaoDoBot } from '../components/configuracoes/secao-visao-do-bot';
import { ATENDIMENTO_FEATURES, ROTAS_ATENDIMENTO } from '../constants';
import { TEXTOS_GUIADA } from '../lib/configuracao-guiada-textos';
import { TEXTOS_HORARIO } from '../lib/horario-textos';
import { TEXTOS_INSTRUCOES as T } from '../lib/instrucoes-textos';
import { TEXTOS_LEMBRETES } from '../lib/lembretes-textos';
import {
  caminhoDaSecaoAtendimento,
  secoesVisiveisDoAtendimento,
} from '../lib/secoes-configuracoes';

/** Uma tela por seção; o aviso "em breve" fica só como reserva para chave sem tela. */
const TELA_DA_SECAO = Object.freeze({
  bot: SecaoBot,
  persona: SecaoPersona,
  instrucoes: SecaoInstrucoes,
  visao: SecaoVisaoDoBot,
  rotinas: SecaoRotinas,
  autonomia: SecaoAutonomia,
  politicas: SecaoPoliticas,
  etapas: SecaoEtapas,
  base: SecaoBase,
  catalogo: SecaoCatalogo,
  arquivos: SecaoArquivos,
  horario: SecaoHorario,
  lembretes: SecaoLembretes,
  campos: SecaoCampos,
  simulador: SecaoSimulador,
  testes: SecaoTestesDoBot,
  pontuacao: SecaoPontuacao,
  pesquisa: SecaoPesquisa,
  assinatura: SecaoAssinatura,
  equipes: SecaoEquipes,
  privacidade: SecaoPrivacidade,
});

/** Texto do aviso de descarte; sem entrada própria vale o genérico ("nesta seção"). */
const DESCARTE_DA_SECAO = Object.freeze({
  horario: TEXTOS_HORARIO.descartarDescricao,
  lembretes: TEXTOS_LEMBRETES.descartarDescricao,
});

export default function ConfiguracoesAtendimentoPage() {
  const { secao } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const secoes = secoesVisiveisDoAtendimento(user);
  const atual = secoes.find((item) => item.key === secao);
  const TelaDaSecao = atual ? TELA_DA_SECAO[atual.key] : null;
  const [sujo, setSujo] = useState(false);
  const [destino, setDestino] = useState(null);

  if (!atual) {
    const destinoPadrao = secoes[0] ? caminhoDaSecaoAtendimento(secoes[0].key) : '/dashboard';

    return <Navigate to={destinoPadrao} replace />;
  }

  /** Trocar de seção com texto não salvo pede confirmação antes. */
  function aoTrocarDeSecao(event, key) {
    if (!sujo || key === atual.key) {
      return;
    }

    event.preventDefault();
    setDestino(key);
  }

  function confirmarTroca() {
    const proxima = destino;

    setSujo(false);
    setDestino(null);
    navigate(caminhoDaSecaoAtendimento(proxima));
  }

  return (
    <>
      <PageHeader
        actions={
          temFeature(user, ATENDIMENTO_FEATURES.IA) && (
            <Link
              className={buttonVariants({ size: 'sm', variant: 'outline' })}
              to={ROTAS_ATENDIMENTO.CONFIGURACAO_GUIADA}
            >
              {TEXTOS_GUIADA.linkConfiguracoes}
            </Link>
          )
        }
        eyebrow="Atendimento"
        title="Configurações do atendimento"
      />

      <div className="grid gap-6 xl:grid-cols-[15rem_minmax(0,1fr)]">
        <nav
          aria-label="Seções de configuração do atendimento"
          className="min-w-0 xl:sticky xl:top-5 xl:max-h-[calc(100dvh-2.5rem)] xl:self-start xl:overflow-y-auto"
          data-tour="atendimento-config-nav"
        >
          <ul className="flex flex-wrap gap-1.5 xl:grid">
            {secoes.map((item) => {
              const ativa = item.key === atual.key;

              return (
                <li key={item.key}>
                  <Link
                    aria-current={ativa ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-2 rounded-lg px-3 py-2 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50',
                      ativa
                        ? 'bg-surface-elevated font-medium text-foreground'
                        : 'text-muted-foreground hover:bg-surface-elevated hover:text-foreground',
                    )}
                    onClick={(event) => aoTrocarDeSecao(event, item.key)}
                    to={caminhoDaSecaoAtendimento(item.key)}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <section
          aria-labelledby="titulo-secao-atendimento"
          className="min-w-0"
          data-tour="atendimento-config-conteudo"
        >
          <h2
            className="mb-4 text-base font-semibold text-foreground"
            id="titulo-secao-atendimento"
          >
            {atual.label}
          </h2>
          {TelaDaSecao ? (
            <TelaDaSecao onSujoChange={setSujo} />
          ) : (
            <AtendimentoEmBreve icon={Settings2} />
          )}
        </section>
      </div>

      <ModalPresence>
        {destino && (
          <ConfirmationDialog
            cancelLabel={T.continuarEditando}
            confirmLabel={T.descartarConfirmar}
            description={DESCARTE_DA_SECAO[atual.key] ?? T.descartarDescricao}
            onClose={() => setDestino(null)}
            onConfirm={confirmarTroca}
            pendingLabel="Descartando…"
            title={T.descartarTitulo}
          />
        )}
      </ModalPresence>
    </>
  );
}
