/**
 * @file Painel do rascunho do bot (S1-D01-front, SOM-01/02), acima do campo de resposta: o texto
 * que o bot redigiu com Aprovar, Editar e Assumir. O MASTER só lê. Conflitos (409) viram aviso e
 * a tela relê; o texto em edição não se perde se o rascunho mudar por baixo.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { Bot, Check, Hand, Pencil, SendHorizontal } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Presenca } from '@/components/motion/presenca';
import { Recolhivel } from '@/components/motion/recolhivel';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';
import { isMacPlatform } from '@/lib/keyboard-shortcuts';

import { usePrazoDeAprovacao } from '../../hooks/use-prazo';
import { useAtalhosDoRascunho } from '../hooks/use-atalhos-do-rascunho';
import { useDecidirRascunho, useRascunho } from '../hooks/use-rascunho';
import { janelaDoErro } from '../lib/inbox';
import {
  acoesDoRascunho,
  avisoDaDecisao,
  conflitoDoRascunho,
  explicacaoDoRascunho,
  tituloDoErroDaAcao,
} from '../lib/rascunho';
import { TEXTOS_RASCUNHO as T } from '../lib/rascunho-textos';
import {
  ACOES_DO_RASCUNHO,
  CONFLITOS_DO_RASCUNHO,
  TECLAS_DO_RASCUNHO,
  TEXTO_DO_RASCUNHO_MAXIMO,
} from '../rascunho-constants';
import { TeclaDoAtalho } from './atalhos-do-inbox-dialog';

const { APROVAR, EDITAR, ASSUMIR } = ACOES_DO_RASCUNHO;

/**
 * Botão de ação com a tecla à vista (só do tablet para cima; no toque não há teclado).
 *
 * @param {{ acao: string, icone: import('react').ElementType, children: string } &
 *   import('react').ComponentProps<typeof Button>} props
 */
function BotaoDaAcao({ acao, icone: Icone, children, ...props }) {
  return (
    <Button aria-keyshortcuts={TECLAS_DO_RASCUNHO[acao]} size="sm" type="button" {...props}>
      <Icone aria-hidden="true" data-icon="inline-start" />
      {children}
      <span aria-hidden="true" className="hidden md:inline-flex">
        <TeclaDoAtalho>{TECLAS_DO_RASCUNHO[acao]}</TeclaDoAtalho>
      </span>
    </Button>
  );
}

/**
 * @param {{
 *   texto: string,
 *   mudou: boolean,
 *   bloqueado: boolean,
 *   enviando: boolean,
 *   onTexto: (texto: string) => void,
 *   onEnviar: () => void,
 *   onCancelar: () => void,
 * }} props  `mudou`: o rascunho editado deixou de ser o pendente; só dá para copiar ou descartar.
 */
function Editor({ texto, mudou, bloqueado, enviando, onTexto, onEnviar, onCancelar }) {
  const id = useId();
  const campoRef = useRef(null);
  const mac = isMacPlatform();

  useEffect(() => {
    const campo = campoRef.current;

    campo?.focus();
    campo?.setSelectionRange(campo.value.length, campo.value.length);
  }, []);

  function enviar(evento) {
    evento.preventDefault();

    if (!mudou && !bloqueado && !enviando && texto.trim()) {
      onEnviar();
    }
  }

  return (
    <Form
      className="grid gap-2"
      onKeyDown={(evento) => {
        if (evento.key === 'Escape' && !enviando) {
          evento.preventDefault();
          onCancelar();
        }
      }}
      onSubmit={enviar}
    >
      {mudou && (
        <Alert variant="warning">
          <p className="text-foreground">{T.mudouNaEdicao}</p>
        </Alert>
      )}
      <Label className="sr-only" htmlFor={id}>
        {T.campoDeEdicao}
      </Label>
      <Textarea
        aria-describedby={`${id}-contador`}
        aria-keyshortcuts={mac ? 'Meta+Enter' : 'Control+Enter'}
        className="max-h-40 min-h-16 resize-none"
        id={id}
        maxLength={TEXTO_DO_RASCUNHO_MAXIMO}
        onChange={(evento) => onTexto(evento.target.value)}
        readOnly={mudou || enviando}
        ref={campoRef}
        rows={3}
        value={texto}
      />
      <div className="flex flex-wrap items-center justify-end gap-2">
        <p className="mr-auto text-2xs text-muted-foreground tabular-nums" id={`${id}-contador`}>
          {T.contador(texto.length, TEXTO_DO_RASCUNHO_MAXIMO)}
        </p>
        <Button disabled={enviando} onClick={onCancelar} size="sm" type="button" variant="outline">
          {mudou ? T.descartar : T.cancelar}
        </Button>
        <Presenca visivel={!mudou} deslocar={false}>
          <Button
            disabled={bloqueado || !texto.trim()}
            loading={enviando}
            loadingText={T.enviandoEdicao}
            size="sm"
            type="submit"
          >
            <SendHorizontal aria-hidden="true" data-icon="inline-start" />
            {T.enviarEdicao}
          </Button>
        </Presenca>
      </div>
    </Form>
  );
}

/**
 * @param {{ conversaId: string, janelaFechada: boolean, onAviso: (aviso: string) => void }} props
 *   Monte dentro da conversa aberta (`[data-conversa-aberta]`), remontando a cada conversa.
 */
export function PainelDoRascunho({ conversaId, janelaFechada, onAviso }) {
  const { user } = useAuth();
  const consulta = useRascunho(conversaId);
  const decisao = useDecidirRascunho(conversaId);
  const { data: prazo } = usePrazoDeAprovacao();
  const raizRef = useRef(null);
  // Trava síncrona: duas teclas seguidas, antes de o botão desligar, mandam um pedido só.
  const ocupado = useRef(false);
  const [edicao, setEdicao] = useState(null);
  const rascunho = consulta.data ?? null;
  const pendente = decisao.isPending;
  const acaoPendente = pendente ? decisao.variables?.acao : null;
  const acoes = acoesDoRascunho({
    papel: user?.role,
    texto: rascunho?.texto ?? null,
    janelaFechada,
  });
  // Durante o próprio envio o aviso do socket pode tirar o rascunho antes da resposta.
  const mudouNaEdicao = Boolean(edicao) && !pendente && rascunho?.id !== edicao.rascunhoId;
  const erro =
    decisao.error && !conflitoDoRascunho(decisao.error) && janelaDoErro(decisao.error) === undefined
      ? decisao.error
      : null;

  function focarResposta() {
    // Depois do render que tira o painel.
    window.requestAnimationFrame(() => {
      raizRef.current
        ?.closest('[data-conversa-aberta]')
        ?.querySelector('textarea[data-campo-de-resposta]')
        ?.focus();
    });
  }

  function decidir(acao, rascunhoId, texto) {
    if (ocupado.current) {
      return;
    }

    ocupado.current = true;
    onAviso('');

    decisao.mutate(
      { acao, rascunhoId, texto },
      {
        onSuccess: (resposta) => {
          setEdicao(null);
          onAviso(avisoDaDecisao(acao, resposta?.envio, resposta?.aviso));

          if (acao === ASSUMIR) {
            focarResposta();
          }
        },
        onError: (falha) => {
          const conflito = conflitoDoRascunho(falha);

          if (conflito) {
            onAviso(T.conflitos[conflito]);
          }

          if (conflito === CONFLITOS_DO_RASCUNHO.SEM_TEXTO) {
            setEdicao({ rascunhoId, texto: '' });
          }
        },
        onSettled: () => {
          ocupado.current = false;
        },
      },
    );
  }

  /** Botão e atalho passam por aqui. @returns {boolean} se a ação foi aceita */
  function executar(acao) {
    if (!rascunho || edicao || ocupado.current || !acoes[acao]) {
      return false;
    }

    if (acao === EDITAR) {
      decisao.reset();
      setEdicao({ rascunhoId: rascunho.id, texto: rascunho.texto ?? '' });
    } else {
      decidir(acao, rascunho.id);
    }

    return true;
  }

  useAtalhosDoRascunho(executar);

  function conteudo() {
    if (edicao) {
      return (
        <Editor
          bloqueado={janelaFechada}
          enviando={acaoPendente === EDITAR}
          mudou={mudouNaEdicao}
          onCancelar={() => setEdicao(null)}
          onEnviar={() => decidir(EDITAR, edicao.rascunhoId, edicao.texto.trim())}
          onTexto={(texto) => setEdicao((atual) => ({ ...atual, texto }))}
          texto={edicao.texto}
        />
      );
    }

    return (
      <>
        {rascunho.texto ? (
          <p
            className="relative max-h-24 overflow-y-auto rounded-lg text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
            data-texto-do-rascunho=""
            tabIndex={0}
          >
            {rascunho.texto}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">{T.semTexto}</p>
        )}
        {acoes.decide ? (
          <div className="flex flex-wrap items-center gap-2">
            <BotaoDaAcao
              acao={APROVAR}
              disabled={!acoes[APROVAR] || pendente}
              icone={Check}
              loading={acaoPendente === APROVAR}
              loadingText={T.aprovando}
              onClick={() => executar(APROVAR)}
            >
              {T.aprovar}
            </BotaoDaAcao>
            <BotaoDaAcao
              acao={EDITAR}
              disabled={!acoes[EDITAR] || pendente}
              icone={Pencil}
              onClick={() => executar(EDITAR)}
              variant="outline"
            >
              {T.editar}
            </BotaoDaAcao>
            <BotaoDaAcao
              acao={ASSUMIR}
              disabled={!acoes[ASSUMIR] || pendente}
              icone={Hand}
              loading={acaoPendente === ASSUMIR}
              loadingText={T.assumindo}
              onClick={() => executar(ASSUMIR)}
              variant="ghost"
            >
              {T.assumir}
            </BotaoDaAcao>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">{T.somenteLeitura}</p>
        )}
      </>
    );
  }

  const temPainel = Boolean(rascunho || edicao);
  const erroDeLeitura = consulta.error && consulta.data === undefined;

  return (
    <div className="empty:hidden" ref={raizRef}>
      <Recolhivel aberto={Boolean(temPainel || erro || erroDeLeitura)}>
        <section
          aria-label={T.titulo}
          className="grid gap-2 border-t border-border px-[max(0.75rem,calc(50%-28rem))] py-3"
          data-rascunho-id={rascunho?.id}
        >
          {erroDeLeitura && (
            <>
              <ApiErrorAlert error={consulta.error} title={T.erroCarregar} />
              <Button
                className="w-fit"
                onClick={() => void consulta.refetch()}
                size="sm"
                type="button"
                variant="outline"
              >
                {T.tentarDeNovo}
              </Button>
            </>
          )}
          {erro && (
            <>
              <ApiErrorAlert error={erro} title={tituloDoErroDaAcao(erro)} />
              {!temPainel && (
                <Button
                  className="w-fit"
                  onClick={() => decisao.reset()}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  {T.fechar}
                </Button>
              )}
            </>
          )}
          {temPainel && (
            <div className="surface-subtle flex flex-col gap-2 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                  <Bot aria-hidden="true" className="size-4 text-primary" />
                  {T.titulo}
                </h3>
                <Badge variant="outline">{T.pendente}</Badge>
              </div>
              <Recolhivel aberto={janelaFechada} className="-mt-2">
                <div className="pt-2">
                  <p className="text-xs text-foreground">{T.janelaFechada}</p>
                </div>
              </Recolhivel>
              <TrocaDeConteudo chave={edicao ? 'edicao' : 'leitura'} className="grid gap-2">
                {conteudo()}
              </TrocaDeConteudo>
              <p className="text-2xs text-muted-foreground">
                {explicacaoDoRascunho(rascunho, prazo)}
              </p>
            </div>
          )}
        </section>
      </Recolhivel>
    </div>
  );
}
