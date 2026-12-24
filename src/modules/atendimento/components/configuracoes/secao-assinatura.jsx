/**
 * @file Seção "Assinatura" das Configurações do Atendimento (S2-G08, INB-08): o DONO liga ou
 * desliga o padrão da empresa; cada atendente (DONO e OPERADOR) escolhe a própria preferência
 * (assinar, não assinar ou seguir o padrão), com a prévia "*Nome:* texto". O MASTER só lê.
 */
import { useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Recolhivel } from '@/components/motion/recolhivel';
import { StatusToast } from '@/components/status-toast';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/hooks/useAuth';

import {
  useAssinatura,
  useDefinirMinhaAssinatura,
  useDefinirPadraoDaAssinatura,
} from '../../hooks/use-assinatura';
import {
  opcaoDaPreferencia,
  OPCOES_DA_ASSINATURA,
  podeDefinirPadrao,
  podeTerPreferencia,
  preferenciaDaOpcao,
  previaDaAssinatura,
  valeComAOpcao,
} from '../../lib/assinatura';
import { TEXTOS_ASSINATURA as T } from '../../lib/assinatura-textos';
import { AssinaturaEsqueleto } from './esqueletos-das-secoes';

/** A mensagem de exemplo como o cliente a leria. */
function Previa({ ativa, nome }) {
  const previa = previaDaAssinatura({ ativa, nome, texto: T.previaTexto });

  return (
    <div className="surface-subtle grid gap-1.5 p-3" data-previa-assinatura="">
      <p className="meta-label text-muted-foreground">{T.previaTitulo}</p>
      <p className="text-sm whitespace-pre-wrap">
        {/* Os asteriscos são o negrito do WhatsApp: o cliente não os vê. */}
        {previa.assinada && (
          <strong className="font-semibold">{previa.assinatura.replaceAll('*', '')} </strong>
        )}
        {previa.texto}
      </p>
      <Recolhivel aberto={!previa.assinada}>
        <p className="text-xs text-muted-foreground">
          {ativa ? T.previaSemNome : T.previaDesligada}
        </p>
      </Recolhivel>
    </div>
  );
}

function PadraoDaEmpresa({ dados, podeMudar, onAviso }) {
  const id = useId();
  const gravar = useDefinirPadraoDaAssinatura();
  const ligado = dados.padraoDoTenant === true;

  return (
    <Card className="grid gap-3 p-5" layout="plain">
      <div className="flex items-start justify-between gap-4">
        <div className="grid min-w-0 gap-1">
          <Label htmlFor={`${id}-padrao`}>{T.padraoChave}</Label>
          <p className="text-sm text-muted-foreground" id={`${id}-estado`}>
            {ligado ? T.padraoLigado : T.padraoDesligado}
          </p>
        </div>
        <Switch
          aria-describedby={`${id}-estado`}
          checked={ligado}
          disabled={!podeMudar || gravar.isPending}
          id={`${id}-padrao`}
          onCheckedChange={(ativa) =>
            gravar.mutate(ativa, { onSuccess: () => onAviso(T.padraoSalvo) })
          }
        />
      </div>
      {!podeMudar && <p className="text-xs text-muted-foreground">{T.padraoSoDono}</p>}
      {gravar.error && <ApiErrorAlert error={gravar.error} title={T.erroSalvar} />}
    </Card>
  );
}

function MinhaPreferencia({ dados, nome, onAviso }) {
  const id = useId();
  const gravar = useDefinirMinhaAssinatura();
  const [escolha, setEscolha] = useState(null);
  const opcao = escolha ?? opcaoDaPreferencia(dados.preferenciaDoUsuario);
  const ativa = valeComAOpcao(opcao, dados.padraoDoTenant);

  function mudar(nova) {
    setEscolha(nova);

    gravar.mutate(preferenciaDaOpcao(nova), {
      onSuccess: () => {
        setEscolha(null);
        onAviso(T.salvo);
      },
      onError: () => setEscolha(null),
    });
  }

  return (
    <Card className="grid gap-4 p-5" layout="plain">
      <div className="grid gap-1.5">
        <Label htmlFor={`${id}-opcao`}>{T.minhaRotulo}</Label>
        <NativeSelect
          disabled={gravar.isPending}
          id={`${id}-opcao`}
          onChange={(evento) => mudar(evento.target.value)}
          value={opcao}
        >
          <option value={OPCOES_DA_ASSINATURA.SEGUIR}>{T.opcoes.seguir}</option>
          <option value={OPCOES_DA_ASSINATURA.ATIVA}>{T.opcoes.ativa}</option>
          <option value={OPCOES_DA_ASSINATURA.DESATIVADA}>{T.opcoes.desativada}</option>
        </NativeSelect>
        <p className="text-xs text-muted-foreground">
          {ativa ? T.efeito.ativa : T.efeito.desativada}
        </p>
      </div>
      <Previa ativa={ativa} nome={dados.nomeNaAssinatura ?? nome} />
      {gravar.error && <ApiErrorAlert error={gravar.error} title={T.erroSalvar} />}
    </Card>
  );
}

export function SecaoAssinatura() {
  const { user } = useAuth();
  const { data, isPending, error } = useAssinatura();
  const [aviso, setAviso] = useState('');

  if (error) {
    return <ApiErrorAlert error={error} title={T.erroCarregarTitulo} />;
  }

  if (isPending || typeof data?.ativaParaVoce !== 'boolean') {
    return <AssinaturaEsqueleto label={T.carregando} />;
  }

  return (
    <div className="flow-entra grid gap-6" data-secao-assinatura="">
      <p className="text-sm text-muted-foreground">{T.descricao}</p>

      <section aria-labelledby="assinatura-padrao" className="grid gap-3">
        <h3 className="text-sm font-semibold" id="assinatura-padrao">
          {T.padraoTitulo}
        </h3>
        <PadraoDaEmpresa
          dados={data}
          onAviso={setAviso}
          podeMudar={podeDefinirPadrao(user?.role)}
        />
      </section>

      <section aria-labelledby="assinatura-minha" className="grid gap-3">
        <h3 className="text-sm font-semibold" id="assinatura-minha">
          {T.minhaTitulo}
        </h3>
        {podeTerPreferencia(user?.role) ? (
          <MinhaPreferencia dados={data} nome={user?.nome} onAviso={setAviso} />
        ) : (
          <p className="text-sm text-muted-foreground" role="note">
            {T.minhaSoLeitura}
          </p>
        )}
      </section>

      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </div>
  );
}
