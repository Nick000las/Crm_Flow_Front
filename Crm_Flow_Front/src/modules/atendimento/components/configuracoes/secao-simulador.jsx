/**
 * @file Seção "Simulador" das Configurações do Atendimento (S1-G06, TST-01): conversa de teste com
 * o bot, sem envio ao WhatsApp nem gravação no CRM. DONO e MASTER com a flag `atendimento.ia`.
 */
import { useId, useState } from 'react';
import { FlaskConical, TimerReset } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { SectionIntro } from '@/components/section-intro';
import { Alert } from '@/components/ui/alert';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { useAuth } from '@/hooks/useAuth';
import { temFeature } from '@/lib/acesso';
import { ACCESS_ERROR_CODES, isAccessError } from '@/services/api-error';

import { ATENDIMENTO_FEATURES, PAPEIS_PERSONA } from '../../constants';
import { useCatalogoDoSimulador, useEsperaDoSimulador } from '../../hooks/use-simulador';
import { usePodeUsarOsTestes } from '../../hooks/use-testes-do-bot';
import { caminhoDaSecaoAtendimento } from '../../lib/secoes-configuracoes';
import { MODOS_DO_SIMULADOR, textoDaEspera } from '../../lib/simulador';
import { TEXTOS_SIMULADOR as T } from '../../lib/simulador-textos';
import { SimuladorContexto } from './simulador-contexto';
import { SimuladorConversa } from './simulador-conversa';

function Simulador() {
  const id = useId();
  const [modoIa, setModoIa] = useState(MODOS_DO_SIMULADOR.AUTOPILOT);
  const [sessao, setSessao] = useState(0);
  const [erroDeAcesso, setErroDeAcesso] = useState(null);
  const { restantes, esperar } = useEsperaDoSimulador();
  const catalogo = useCatalogoDoSimulador();
  const podeAvaliar = usePodeUsarOsTestes();
  const navigate = useNavigate();

  /** O rascunho vai à seção de testes, que abre o formulário preenchido (sem salvar). */
  function criarCasoDaResposta(rascunho) {
    navigate(caminhoDaSecaoAtendimento('testes'), { state: { rascunhoDoCaso: rascunho } });
  }

  if (erroDeAcesso) {
    return <AcessoIndisponivel error={erroDeAcesso} />;
  }

  function aoErroDeAcesso(erro) {
    if (!isAccessError(erro)) {
      return false;
    }

    setErroDeAcesso(erro);

    return true;
  }

  return (
    <div className="grid gap-4">
      <SectionIntro description={T.descricao} heading="h3" icon={FlaskConical} title={T.titulo} />

      <Alert variant="info">
        <div className="grid gap-1 text-foreground">
          <p className="font-medium">{T.semEfeito}</p>
          <p className="text-xs text-muted-foreground">{T.semEfeitoDetalhe}</p>
        </div>
      </Alert>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="grid min-w-0 content-start gap-4">
          {restantes > 0 && (
            <Alert icon={TimerReset} variant="warning">
              <p className="text-foreground">{T.espera(textoDaEspera(restantes))}</p>
            </Alert>
          )}

          <SimuladorConversa
            esperando={restantes > 0}
            headerExtra={
              <div className="flex flex-wrap items-center gap-2">
                <Label className="text-xs text-muted-foreground" htmlFor={`${id}-modo`}>
                  {T.modo}
                </Label>
                <NativeSelect
                  aria-describedby={
                    modoIa === MODOS_DO_SIMULADOR.SHADOW ? `${id}-modo-ajuda` : undefined
                  }
                  id={`${id}-modo`}
                  onChange={(event) => setModoIa(event.target.value)}
                  size="sm"
                  value={modoIa}
                  wrapperClassName="w-48"
                >
                  <option value={MODOS_DO_SIMULADOR.AUTOPILOT}>{T.modoAutopilot}</option>
                  <option value={MODOS_DO_SIMULADOR.SHADOW}>{T.modoSombra}</option>
                </NativeSelect>
                {modoIa === MODOS_DO_SIMULADOR.SHADOW && (
                  <p className="w-full text-xs text-muted-foreground" id={`${id}-modo-ajuda`}>
                    {T.modoSombraAjuda}
                  </p>
                )}
              </div>
            }
            aoCriarCaso={criarCasoDaResposta}
            itens={catalogo.itens}
            key={sessao}
            modoIa={modoIa}
            onErroDeAcesso={aoErroDeAcesso}
            onLimite={esperar}
            onRecomecar={() => setSessao((atual) => atual + 1)}
            podeAvaliar={podeAvaliar}
            preparando={catalogo.carregando}
          />
        </div>

        <SimuladorContexto catalogo={catalogo} />
      </div>
    </div>
  );
}

export function SecaoSimulador() {
  const { user } = useAuth();

  if (!PAPEIS_PERSONA.includes(user?.role)) {
    return (
      <p className="text-sm text-muted-foreground" role="note">
        {T.soGestao}
      </p>
    );
  }

  if (!temFeature(user, ATENDIMENTO_FEATURES.IA)) {
    return <AcessoIndisponivel error={{ code: ACCESS_ERROR_CODES.FEATURE_NOT_ENABLED }} />;
  }

  return <Simulador />;
}
