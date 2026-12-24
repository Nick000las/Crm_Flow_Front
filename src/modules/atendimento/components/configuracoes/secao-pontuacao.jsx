/**
 * @file Aba "Pontuação da conversa" das Configurações do Atendimento (S2-E06): ligar a pontuação, as
 * faixas (nome, a partir de quantos pontos, cor) e, em "Ajuste avançado", o quanto cada sinal pesa e o
 * "Restaurar padrão", com a prévia do efeito antes de salvar. O DONO
 * edita; o OPERADOR só lê. Salvar pede confirmação (as notas são recalculadas); 409 (outra pessoa
 * salvou) pede recarregar; 400 aparece no campo.
 */
import { useId, useMemo, useState } from 'react';
import { RotateCcw, ShieldCheck } from 'lucide-react';
import { flushSync } from 'react-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { FieldError } from '@/components/field-error';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Recolhivel } from '@/components/motion/recolhivel';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useDebouncedCallback } from '@/hooks/use-debounced-callback';
import { useAuth } from '@/hooks/useAuth';
import { isAccessError } from '@/services/api-error';

import {
  usePontuacaoConfig,
  usePreviaDaPontuacao,
  useSalvarPontuacao,
} from '../../hooks/use-pontuacao';
import { useRascunhoDaSecao } from '../../hooks/use-rascunho-da-secao';
import {
  ATRASO_DA_PREVIA_MS,
  corpoDoFormulario,
  ehConflito,
  errosDoServidor,
  formularioDaRegra,
  idDoCampoDePontuacao,
  mesmoFormulario,
  PAPEIS_QUE_EDITAM_PONTUACAO,
  PAPEIS_QUE_LEEM_PONTUACAO,
  validarFormulario,
} from '../../lib/pontuacao';
import { TEXTOS_PONTUACAO_CONFIG as T } from '../../lib/pontuacao-textos';
import { PontuacaoFaixas } from './pontuacao-faixas';
import { PontuacaoPrevia } from './pontuacao-previa';
import { PontuacaoSinais } from './pontuacao-sinais';

function PontuacaoSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-4" role="status">
      <span className="sr-only">{T.carregando}</span>
      <Skeleton className="h-20 w-full rounded-xl" />
      <Skeleton className="h-64 w-full rounded-xl" />
      <Skeleton className="h-40 w-full rounded-xl" />
    </div>
  );
}

/** Leva o foco ao primeiro campo com erro, na ordem da tela. */
function focarPrimeiroErro(erros) {
  const [caminho] = Object.keys(erros);
  const campo = caminho ? document.getElementById(idDoCampoDePontuacao(caminho)) : null;

  campo?.focus();
}

/**
 * @param {{
 *   config: import('../../api/pontuacao.api').ConfiguracaoDaPontuacao,
 *   podeEditar: boolean,
 *   aoRecarregar: () => Promise<unknown>,
 * }} props
 */
function EditorDaPontuacao({ config, podeEditar, aoRecarregar }) {
  const idLigar = useId();
  const base = useMemo(() => formularioDaRegra(config), [config]);
  const [rascunho, setRascunho] = useState(null);
  const [aviso, setAviso] = useState('');
  const [confirmando, setConfirmando] = useState(false);
  const [recarregando, setRecarregando] = useState(false);
  const [tentou, setTentou] = useState(false);
  const [avancado, setAvancado] = useState(false);
  const gravar = useSalvarPontuacao();
  const previa = usePreviaDaPontuacao();
  const form = rascunho ?? base;
  const sujo = rascunho !== null && !mesmoFormulario(rascunho, base);
  const { valido, erros: errosDaTela } = validarFormulario(form);
  const doServidor = errosDoServidor(gravar.error);
  const erros = { ...doServidor.porCampo, ...errosDaTela };
  const conflito = ehConflito(gravar.error);
  const desabilitado = !podeEditar || gravar.isPending;
  const pedirPrevia = useDebouncedCallback((proximo) => {
    previa.mutate(corpoDoFormulario(proximo));
  }, ATRASO_DA_PREVIA_MS);

  /** Toda mudança passa por aqui: guarda o rascunho e agenda a prévia (sem pedir se inválido). */
  function alterar(proximo) {
    setAviso('');

    if (gravar.error) {
      gravar.reset();
    }

    setRascunho(proximo);

    if (!mesmoFormulario(proximo, base) && validarFormulario(proximo).valido) {
      pedirPrevia(proximo);
    } else {
      previa.reset();
    }
  }

  function descartar() {
    setAviso('');
    setTentou(false);
    gravar.reset();
    previa.reset();
    setRascunho(null);
  }

  function restaurar() {
    // Pesos e faixas voltam ao padrão do segmento; ligar ou desligar continua como está.
    alterar({ ...formularioDaRegra({ ...config.padrao, ativo: form.ativo }) });
    setAviso(T.restauradoAviso);
  }

  function pedirConfirmacao() {
    setTentou(true);

    if (!valido) {
      // Peso com erro fica no ajuste avançado: abre antes de focar.
      flushSync(() => setAvancado(true));
      focarPrimeiroErro(errosDaTela);

      return;
    }

    if (sujo) {
      setConfirmando(true);
    }
  }

  useRascunhoDaSecao({ sujo, salvando: gravar.isPending, salvar: pedirConfirmacao, descartar });

  async function salvar() {
    try {
      await gravar.mutateAsync({ ...corpoDoFormulario(form), versaoAtual: config.versao });
      setRascunho(null);
      setTentou(false);
      previa.reset();
      setAviso(T.salvo);
    } catch {
      // O erro fica no `gravar` e aparece na tela (409 ou campo); a confirmação fecha.
    }

    return true;
  }

  async function recarregar() {
    setRecarregando(true);

    try {
      await aoRecarregar();
      gravar.reset();
      previa.reset();
      setRascunho(null);
    } finally {
      setRecarregando(false);
    }
  }

  const mostrarErro = tentou || Object.keys(doServidor.porCampo).length > 0;
  const errosVisiveis = mostrarErro ? erros : doServidor.porCampo;

  return (
    <>
      <div className="flow-entra grid gap-4" data-pontuacao-editor="">
        <div>
          <p className="text-sm text-muted-foreground">{T.intro}</p>

          {!podeEditar && (
            <p className="pt-4 text-sm text-muted-foreground" role="note">
              {T.somenteLeitura}
            </p>
          )}

          <Recolhivel aberto={podeEditar && config.fonte === 'padrao' && !sujo}>
            <div className="pt-4">
              <p className="text-sm text-muted-foreground" role="note">
                {T.padraoDoSegmento}
              </p>
            </div>
          </Recolhivel>
        </div>

        {conflito && (
          <div
            className="flow-aparece grid gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm"
            role="alert"
          >
            <p className="font-medium">{T.conflitoTitulo}</p>
            <p className="text-muted-foreground">{T.conflito}</p>
            <Button
              className="w-fit"
              loading={recarregando}
              loadingText={T.conflitoCarregando}
              onClick={() => void recarregar()}
              size="sm"
              type="button"
              variant="outline"
            >
              {T.conflitoAcao}
            </Button>
          </div>
        )}

        {gravar.error && !conflito && !(doServidor.geral && doServidor.geral === T.erroRevise) && (
          <ApiErrorAlert error={gravar.error} title={T.erroSalvar} />
        )}
        <FieldError message={doServidor.geral === T.erroRevise ? T.erroRevise : null} />

        <Card className="p-5" layout="plain">
          <div className="flex items-start justify-between gap-4">
            <div className="grid min-w-0 gap-1">
              <Label htmlFor={idLigar}>{T.ligar}</Label>
              <p className="text-sm text-muted-foreground" id={`${idLigar}-ajuda`}>
                {T.ligarAjuda}
              </p>
            </div>
            <Switch
              aria-describedby={`${idLigar}-ajuda`}
              checked={form.ativo}
              disabled={desabilitado}
              id={idLigar}
              onCheckedChange={(ativo) => alterar({ ...form, ativo })}
            />
          </div>
        </Card>

        <PontuacaoFaixas
          desabilitado={desabilitado}
          erros={errosVisiveis}
          faixas={form.faixas}
          onChange={(faixas) => alterar({ ...form, faixas })}
        />

        <details
          className="rounded-xl border border-border px-5 py-4"
          onToggle={(event) => setAvancado(event.currentTarget.open)}
          open={avancado}
        >
          <summary className="w-fit cursor-pointer text-sm font-semibold">{T.avancado}</summary>
          <div className="mt-3 grid gap-4">
            <p className="text-sm text-muted-foreground">{T.avancadoAjuda}</p>
            <PontuacaoSinais
              desabilitado={desabilitado}
              erros={errosVisiveis}
              onChange={(pesos) => alterar({ ...form, pesos })}
              pesos={form.pesos}
              sinais={config.sinais ?? []}
            />
            {podeEditar && (
              <Button
                className="w-fit"
                disabled={gravar.isPending}
                onClick={restaurar}
                size="sm"
                title={T.restaurarAjuda}
                type="button"
                variant="outline"
              >
                <RotateCcw aria-hidden="true" />
                {T.restaurar}
              </Button>
            )}
          </div>
        </details>

        {podeEditar && (
          <PontuacaoPrevia
            onTentarDeNovo={() => previa.mutate(corpoDoFormulario(form))}
            previa={previa}
            temMudanca={sujo}
            valido={valido}
          />
        )}

        <Card className="flex items-start gap-3 p-4" layout="plain">
          <ShieldCheck
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          />
          <div className="grid gap-1">
            <h3 className="text-sm font-semibold">{T.lgpd.titulo}</h3>
            <p className="text-xs text-muted-foreground">{T.lgpd.texto}</p>
          </div>
        </Card>
      </div>

      <ModalPresence>
        {confirmando && (
          <ConfirmationDialog
            cancelLabel={T.continuarEditando}
            confirmLabel={T.confirmarSalvar}
            confirmVariant="default"
            description={T.confirmarDescricao}
            onClose={() => setConfirmando(false)}
            onConfirm={salvar}
            pendingLabel={T.confirmarSalvando}
            title={T.confirmarTitulo}
          />
        )}
      </ModalPresence>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </>
  );
}

export function SecaoPontuacao() {
  const { user } = useAuth();
  const podeLer = PAPEIS_QUE_LEEM_PONTUACAO.includes(user?.role);
  const podeEditar = PAPEIS_QUE_EDITAM_PONTUACAO.includes(user?.role);
  const { data, isPending, error, refetch } = usePontuacaoConfig();

  if (!podeLer) {
    return (
      <p className="text-sm text-muted-foreground" role="note">
        {T.semAcesso}
      </p>
    );
  }

  if (isAccessError(error) || error?.status === 403) {
    return (
      <div className="grid gap-1 text-sm" role="note">
        <p className="font-medium">{T.indisponivelTitulo}</p>
        <p className="text-muted-foreground">{T.indisponivel}</p>
      </div>
    );
  }

  if (error) {
    return <ApiErrorAlert error={error} title={T.erroCarregar} />;
  }

  if (isPending || !data) {
    return <PontuacaoSkeleton />;
  }

  return <EditorDaPontuacao aoRecarregar={() => refetch()} config={data} podeEditar={podeEditar} />;
}
