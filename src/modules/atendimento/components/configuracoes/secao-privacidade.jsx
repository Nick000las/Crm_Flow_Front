/**
 * @file Seção Privacidade das Configurações do Atendimento (S3-F03): a limpeza diária das conversas
 * antigas. Desligada por padrão. Ligar ou encurtar pede a simulação dos mesmos prazos e confirmação,
 * porque o conteúdo removido não volta. O MASTER só vê; quem muda é o DONO.
 */
import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { FieldError } from '@/components/field-error';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Presenca } from '@/components/motion/presenca';
import { Recolhivel } from '@/components/motion/recolhivel';
import { StatusToast } from '@/components/status-toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { temFeature } from '@/lib/acesso';
import { CRM_FEATURES } from '@/modules/crm/constants';
import { caminhoDaSecao } from '@/modules/crm/lib/secoes-configuracoes';

import {
  useDefinirExpurgo,
  useExecucoesDoExpurgo,
  useExpurgo,
  useSimularExpurgo,
} from '../../hooks/use-expurgo';
import {
  apagaMais,
  lerPrazos,
  mesmosPrazos,
  nadaALimpar,
  podeMudarExpurgo,
  podeVerExpurgo,
} from '../../lib/expurgo';
import { TEXTOS_EXPURGO as T } from '../../lib/expurgo-textos';

const dia = (iso) => new Date(iso).toLocaleDateString('pt-BR');
const diaEHora = (iso) =>
  new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

function CampoDeMeses({ ajuda, disabled, erro, onChange, rotulo, value }) {
  const id = useId();
  const descricao = [ajuda && `${id}-ajuda`, erro && `${id}-erro`].filter(Boolean).join(' ');

  return (
    <div className="grid content-start gap-1.5 sm:row-span-4 sm:grid-rows-subgrid">
      <Label htmlFor={id}>{rotulo}</Label>
      <Input
        aria-describedby={descricao || undefined}
        aria-invalid={erro ? true : undefined}
        className="w-32"
        disabled={disabled}
        id={id}
        inputMode="numeric"
        onChange={(evento) => onChange(evento.target.value)}
        value={value}
      />
      {ajuda && (
        <p className="text-xs text-muted-foreground" id={`${id}-ajuda`}>
          {ajuda}
        </p>
      )}
      <FieldError id={`${id}-erro`} message={erro} />
    </div>
  );
}

const ROTA_LGPD = caminhoDaSecao('privacidade');

/** @param {{ resultado: import('../../api/expurgo.api').Simulacao }} props */
function ResultadoDaSimulacao({ resultado }) {
  return (
    <div
      className="grid gap-1 rounded-lg border border-border bg-muted/40 p-3 text-sm"
      data-simulacao=""
      role="status"
    >
      {nadaALimpar(resultado) ? (
        <p>{T.simulacaoNada}</p>
      ) : (
        <>
          <p>{T.simulacaoTitulo}</p>
          <p className="font-medium tabular-nums">{T.contagens(resultado)}</p>
          {resultado.maisAntigaEm && (
            <p className="text-muted-foreground">{T.maisAntiga(dia(resultado.maisAntigaEm))}</p>
          )}
        </>
      )}
    </div>
  );
}

/** @param {{ config: import('../../api/expurgo.api').ConfigDoExpurgo, podeMudar: boolean, onSujoChange?: (sujo: boolean) => void }} props */
function Limpeza({ config, podeMudar, onSujoChange }) {
  const { user } = useAuth();
  const comLgpd = temFeature(user, CRM_FEATURES.LGPD);
  const gravar = useDefinirExpurgo();
  const simular = useSimularExpurgo();
  const [edicao, setEdicao] = useState(null);
  const [simulacao, setSimulacao] = useState(null);
  const [confirmando, setConfirmando] = useState(false);
  const [aviso, setAviso] = useState('');
  const campos = edicao ?? {
    conversa: String(config.mesesConversa),
    midia: String(config.mesesMidia),
  };
  const { prazos, erros } = lerPrazos(campos, config.limites);
  const mudou = !mesmosPrazos(prazos, config);
  const destrutivo = Boolean(prazos) && apagaMais(config, prazos);
  const resultado = mesmosPrazos(simulacao?.prazos, prazos) ? simulacao.resultado : null;
  const faltaSimular = destrutivo && !resultado;
  const sujo = edicao !== null && mudou;

  useEffect(() => {
    onSujoChange?.(sujo);
  }, [sujo, onSujoChange]);

  useEffect(() => () => onSujoChange?.(false), [onSujoChange]);

  function mudar(parte) {
    gravar.reset();
    simular.reset();
    setEdicao({ ...campos, ...parte });
  }

  async function salvar(corpo, mensagem) {
    await gravar.mutateAsync(corpo);
    setEdicao(null);
    setSimulacao(null);
    setAviso(mensagem);
  }

  /** O erro fica no alerta do cartão (`gravar.error`). */
  const salvarSemConfirmar = (corpo, mensagem) => salvar(corpo, mensagem).catch(() => {});

  return (
    <Card className="grid gap-4 p-5" layout="plain">
      <div className="grid gap-1.5">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold">{T.titulo}</h3>
          <Badge data-estado-expurgo="" variant={config.ligado ? 'default' : 'outline'}>
            {config.ligado ? T.estadoLigado : T.estadoDesligado}
          </Badge>
        </div>
        <p className="text-sm">{config.ligado ? T.resumoLigado(config) : T.resumoDesligado}</p>
        <p className="text-sm text-muted-foreground">{T.descricao}</p>
        {comLgpd && (
          <p className="text-sm text-muted-foreground">
            {T.lgpd}{' '}
            <Link className="font-medium underline underline-offset-4" to={ROTA_LGPD}>
              {T.lgpdLink}
            </Link>
          </p>
        )}
      </div>

      <ul className="grid gap-2 text-sm text-muted-foreground">
        <li>{T.oQueSai}</li>
        <li>{T.oQueFica}</li>
        <li className="font-medium text-foreground">{T.irreversivel}</li>
      </ul>

      <div className="grid gap-4 sm:grid-cols-2">
        <CampoDeMeses
          disabled={!podeMudar || gravar.isPending}
          erro={erros.conversa}
          onChange={(conversa) => mudar({ conversa })}
          rotulo={T.conversaRotulo}
          value={campos.conversa}
        />
        <CampoDeMeses
          ajuda={T.midiaAjuda}
          disabled={!podeMudar || gravar.isPending}
          erro={erros.midia}
          onChange={(midia) => mudar({ midia })}
          rotulo={T.midiaRotulo}
          value={campos.midia}
        />
      </div>

      {resultado && <ResultadoDaSimulacao resultado={resultado} />}
      <ApiErrorAlert error={simular.error} title={T.erroSimular} />
      {!confirmando && <ApiErrorAlert error={gravar.error} title={T.erroSalvar} />}

      {podeMudar && (
        <div className="grid gap-2">
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={!prazos || simular.isPending}
              loading={simular.isPending}
              loadingText={T.simulando}
              onClick={() =>
                simular.mutate(prazos, {
                  onSuccess: (dados) => setSimulacao({ prazos, resultado: dados }),
                })
              }
              size="sm"
              type="button"
              variant="outline"
            >
              {T.simular}
            </Button>
            <Button
              disabled={!prazos || faltaSimular || gravar.isPending || (config.ligado && !mudou)}
              loading={gravar.isPending && !confirmando}
              loadingText={T.salvando}
              onClick={() =>
                destrutivo
                  ? setConfirmando(true)
                  : salvarSemConfirmar({ ligado: true, ...prazos }, T.salvo)
              }
              size="sm"
              type="button"
            >
              {config.ligado ? T.salvar : T.ligar}
            </Button>
            <Presenca visivel={config.ligado} deslocar={false}>
              <Button
                disabled={gravar.isPending}
                onClick={() =>
                  salvarSemConfirmar(
                    {
                      ligado: false,
                      mesesConversa: config.mesesConversa,
                      mesesMidia: config.mesesMidia,
                    },
                    T.desligada,
                  )
                }
                size="sm"
                type="button"
                variant="outline"
              >
                {T.desligar}
              </Button>
            </Presenca>
          </div>
          <Recolhivel aberto={faltaSimular}>
            <p className="text-xs text-muted-foreground">{T.simuleAntes}</p>
          </Recolhivel>
        </div>
      )}

      <ModalPresence>
        {confirmando && resultado && (
          <ConfirmationDialog
            confirmLabel={config.ligado ? T.confirmarPrazos : T.confirmar}
            description={T.confirmarDescricao(resultado)}
            onClose={() => setConfirmando(false)}
            onConfirm={() => salvar({ ligado: true, ...prazos }, T.salvo)}
            pendingLabel={T.salvando}
            title={config.ligado ? T.confirmarEncurtar : T.confirmarLigar}
          />
        )}
      </ModalPresence>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </Card>
  );
}

function UltimasLimpezas() {
  const id = useId();
  const { data, error } = useExecucoesDoExpurgo();
  const itens = data?.itens;

  return (
    <section aria-labelledby={id} className="grid gap-3">
      <h3 className="text-sm font-semibold" id={id}>
        {T.historicoTitulo}
      </h3>
      <ApiErrorAlert error={error} title={T.historicoErro} />
      {itens?.length === 0 && <p className="text-sm text-muted-foreground">{T.historicoVazio}</p>}
      {itens?.length > 0 && (
        <Card as="ul" className="divide-y divide-border p-0" layout="plain">
          {itens.map((item) => (
            <li className="grid gap-0.5 px-5 py-3 text-sm" key={item.id}>
              <p className="text-muted-foreground tabular-nums">{diaEHora(item.concluidaEm)}</p>
              <p className="tabular-nums">
                {nadaALimpar(item) ? T.historicoNada : T.contagens(item)}
              </p>
              {item.erroCodigo && <p className="text-destructive">{T.historicoFalha}</p>}
            </li>
          ))}
        </Card>
      )}
    </section>
  );
}

/** @param {{ onSujoChange?: (sujo: boolean) => void }} props */
export function SecaoPrivacidade({ onSujoChange }) {
  const { user } = useAuth();
  const { data, error } = useExpurgo();

  if (!podeVerExpurgo(user)) {
    return (
      <p className="text-sm text-muted-foreground" role="note">
        {T.semAcesso}
      </p>
    );
  }

  if (error) {
    return <ApiErrorAlert error={error} />;
  }

  if (!data) {
    return (
      <div aria-busy="true" role="status">
        <span className="sr-only">{T.carregando}</span>
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="flow-entra grid gap-6">
      <Limpeza config={data} onSujoChange={onSujoChange} podeMudar={podeMudarExpurgo(user)} />
      <UltimasLimpezas />
    </div>
  );
}
