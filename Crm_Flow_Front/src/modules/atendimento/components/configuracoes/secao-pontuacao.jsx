/**
 * @file Seção "O que mais conta" das Configurações do Atendimento (S2-E06): o quanto cada sinal da
 * conversa pesa na pontuação de 0 a 100, as faixas (nome, a partir de quantos pontos, cor), o
 * interruptor "Ligar pontuação", "Restaurar padrão" e a prévia do efeito antes de salvar. O DONO
 * edita; o OPERADOR só lê. Salvar pede confirmação (as notas são recalculadas); 409 (outra pessoa
 * salvou) pede recarregar; 400 aparece no campo.
 */
import { useEffect, useId, useMemo, useState } from 'react';
import { RotateCcw, ShieldCheck } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ModalPresence } from '@/components/motion/modal-presence';
import { StatusToast } from '@/components/status-toast';
import { Badge } from '@/components/ui/badge';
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
 *   onSujoChange?: (sujo: boolean) => void,
 *   aoRecarregar: () => Promise<unknown>,
 * }} props
 */
function EditorDaPontuacao({ config, podeEditar, onSujoChange, aoRecarregar }) {
  const idLigar = useId();
  const base = useMemo(() => formularioDaRegra(config), [config]);
  const [rascunho, setRascunho] = useState(null);
  const [aviso, setAviso] = useState('');
  const [confirmando, setConfirmando] = useState(false);
  const [recarregando, setRecarregando] = useState(false);
  const [tentou, setTentou] = useState(false);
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

  useEffect(() => {
    onSujoChange?.(sujo);
  }, [sujo, onSujoChange]);

  useEffect(() => () => onSujoChange?.(false), [onSujoChange]);

  useEffect(() => {
    if (!sujo) {
      return undefined;
    }

    function aoSairDaPagina(event) {
      event.preventDefault();
      event.returnValue = '';
    }

    window.addEventListener('beforeunload', aoSairDaPagina);

    return () => window.removeEventListener('beforeunload', aoSairDaPagina);
  }, [sujo]);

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
      focarPrimeiroErro(errosDaTela);

      return;
    }

    if (sujo) {
      setConfirmando(true);
    }
  }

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
      <div className="grid gap-4" data-pontuacao-editor="">
        <p className="text-sm text-muted-foreground">{T.intro}</p>

        {!podeEditar && (
          <p className="text-sm text-muted-foreground" role="note">
            {T.somenteLeitura}
          </p>
        )}

        {podeEditar && config.fonte === 'padrao' && !sujo && (
          <p className="text-sm text-muted-foreground" role="note">
            {T.padraoDoSegmento}
          </p>
        )}

        {conflito && (
          <div
            className="grid gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm"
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
        {doServidor.geral === T.erroRevise && (
          <p className="text-sm text-destructive" role="alert">
            {T.erroRevise}
          </p>
        )}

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

        <PontuacaoSinais
          desabilitado={desabilitado}
          erros={errosVisiveis}
          onChange={(pesos) => alterar({ ...form, pesos })}
          pesos={form.pesos}
          sinais={config.sinais ?? []}
        />

        <PontuacaoFaixas
          desabilitado={desabilitado}
          erros={errosVisiveis}
          faixas={form.faixas}
          onChange={(faixas) => alterar({ ...form, faixas })}
        />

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
            <h3 className="text-sm font-semibold tracking-tight">{T.lgpd.titulo}</h3>
            <p className="text-xs text-muted-foreground">{T.lgpd.texto}</p>
          </div>
        </Card>

        {podeEditar && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button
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
              {sujo && (
                <Badge className="w-fit" variant="outline">
                  {T.naoSalvas}
                </Badge>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button
                disabled={!sujo || gravar.isPending}
                onClick={descartar}
                size="sm"
                type="button"
                variant="outline"
              >
                {T.descartar}
              </Button>
              <Button
                disabled={!sujo}
                loading={gravar.isPending}
                loadingText={T.salvando}
                onClick={pedirConfirmacao}
                size="sm"
                type="button"
              >
                {T.salvar}
              </Button>
            </div>
          </div>
        )}
      </div>

      <ModalPresence>
        {confirmando && (
          <ConfirmationDialog
            cancelLabel={T.continuarEditando}
            confirmLabel={T.confirmarSalvar}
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

/**
 * @param {{ onSujoChange?: (sujo: boolean) => void }} props  avisa a página quando há alteração não salva.
 */
export function SecaoPontuacao({ onSujoChange }) {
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

  return (
    <EditorDaPontuacao
      aoRecarregar={() => refetch()}
      config={data}
      onSujoChange={onSujoChange}
      podeEditar={podeEditar}
    />
  );
}
