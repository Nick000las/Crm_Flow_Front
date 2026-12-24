/**
 * @file Coluna da conversa aberta: cabeçalho, mensagens agrupadas por dia com rolagem infinita
 * para cima, painel do rascunho do bot e campo de resposta com a janela de 24 h.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRightLeft,
  ClipboardList,
  MoreHorizontal,
  Paperclip,
  UserPlus,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ListaAnimada } from '@/components/motion/lista-animada';
import { Presenca } from '@/components/motion/presenca';
import { StatusToast } from '@/components/status-toast';
import { TextoCortado } from '@/components/texto-cortado';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

import { textoDoAvisoDeLimite } from '../../lib/equipes';
import { PAPEIS_DO_ENVIO, PERTO_DO_FIM_PX } from '../constants';
import { useAoAparecer } from '../hooks/use-ao-aparecer';
import {
  useAtribuirAMim,
  useConversa,
  useHistorico,
  useMarcarComoLida,
  useMensagens,
} from '../hooks/use-inbox';
import { useBloqueioDoContato } from '../hooks/use-moderacao';
import { useNotas } from '../hooks/use-notas';
import { arquivosDaLista, validarAnexo } from '../lib/anexo';
import { motivoParaNaoEnviar } from '../lib/formularios';
import { TEXTOS_FORMULARIOS } from '../lib/formularios-textos';
import {
  agruparPorDia,
  estadoDaJanela,
  linhaDoTempo,
  mensagensEmOrdem,
  nomeDaConversa,
  podeAtribuirAMim,
  podeTransferir,
} from '../lib/inbox';
import { TEXTOS_INBOX as T } from '../lib/inbox-textos';
import { podeModerar } from '../lib/moderacao';
import { telefoneDoPainel } from '../lib/painel-da-conversa';
import { podeVincularPessoa } from '../lib/vinculo';
import { BloqueioDialog, ItemDoBloqueio, SeloDoBloqueio } from './bloqueio-do-contato';
import { BolhaDaMensagem } from './bolha-da-mensagem';
import { BotDaConversa } from './bot-da-conversa';
import { CampoDeResposta } from './campo-de-resposta';
import { EnviarFormularioDialog } from './enviar-formulario-dialog';
import { EspacoDoRascunho } from './espacos-reservados';
import { EtiquetasDaConversa } from './etiquetas-da-conversa';
import { EventoDaConversa } from './evento-da-conversa';
import { FormulariosDaConversa } from './formularios-da-conversa';
import { NotaDaConversa } from './nota-da-conversa';
import { BotaoDoPainel } from './painel-lateral';
import { ResumoDoTransbordo } from './resumo-do-transbordo';
import { SituacaoDaConversa } from './situacao-da-conversa';
import { TransferirDialog } from './transferir-dialog';
import { VincularPessoaDialog } from './vincular-pessoa-dialog';

/**
 * Re-renderiza quando a janela de 24 h fecha, para o campo de resposta travar na hora.
 *
 * @param {string | null | undefined} janelaAbertaAte
 */
function useJanela(janelaAbertaAte) {
  const [, setVersao] = useState(0);
  const janela = estadoDaJanela(janelaAbertaAte);
  const fechaEmMs = janela.fechaEmMs;

  useEffect(() => {
    if (fechaEmMs === null) {
      return undefined;
    }

    const espera = window.setTimeout(() => setVersao((versao) => versao + 1), fechaEmMs + 50);

    return () => window.clearTimeout(espera);
  }, [fechaEmMs]);

  return janela;
}

/**
 * Cabeçalho da conversa: nome, telefone, canal e responsável à esquerda; à direita "Atribuir a
 * mim", "Transferir", a situação ("Aberta ▾"), o painel e o menu "⋯" com as ocasionais. A ficha
 * e a edição das etiquetas ficam só no painel. Na coluna estreita (abaixo de 32rem), "Atribuir
 * a mim" e "Transferir" ficam só com o ícone. O back confere o papel de novo em cada ação.
 *
 * @param {{
 *   conversa: import('../api/inbox.api').Conversa,
 *   voltarPara: string,
 *   onVincular: (() => void) | null,
 *   painel?: { aberto: boolean, alternar: () => void } | null,
 * }} props
 *   `onVincular`: abre o "Vincular pessoa" (S1-E06), ou `null` quando não cabe; `painel`: o
 *   botão do painel lateral da conversa (S2-E03), ou `null` sem ele.
 */
function Cabecalho({ conversa, voltarPara, onVincular, painel = null }) {
  const { user } = useAuth();
  const [transferindo, setTransferindo] = useState(false);
  const atribuir = useAtribuirAMim(conversa.id);
  const mostrarAtribuir = podeAtribuirAMim(conversa, user?.role);
  const mostrarTransferir = podeTransferir(conversa, user);
  const nome = nomeDaConversa(conversa);
  const detalhes = [telefoneDoPainel(conversa.contato?.telefone), conversa.canal?.nome]
    .filter(Boolean)
    .join(' · ');
  // S2-E02: a anamnese sai pelo menu (o painel lateral da conversa ainda não existe).
  const [enviandoFormulario, setEnviandoFormulario] = useState(false);
  const idMotivoFormulario = useId();
  const podeEnviarFormulario = PAPEIS_DO_ENVIO.includes(user?.role);
  const motivoFormulario = motivoParaNaoEnviar({
    papel: user?.role,
    papeisQuePodem: PAPEIS_DO_ENVIO,
    janelaAberta: estadoDaJanela(conversa.janelaAbertaAte).aberta,
    temPessoa: Boolean(conversa.pessoa),
    temFormularios: true,
  });
  // S2-G08: bloquear o contato (o MASTER só vê o selo).
  const moderador = podeModerar(user?.role);
  const bloqueio = useBloqueioDoContato(conversa.id).data;
  const [bloqueando, setBloqueando] = useState(false);
  const temAcaoOcasional = Boolean(onVincular) || podeEnviarFormulario || moderador;

  return (
    <header className="@container flex min-w-0 shrink-0 flex-wrap items-center gap-x-2 gap-y-1.5 border-b border-border px-3 py-2.5 [@media(max-height:600px)]:py-1">
      <Link
        aria-label={T.voltar}
        className={cn(
          buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
          'pointer-coarse:size-11 md:hidden',
        )}
        to={voltarPara}
      >
        <ArrowLeft aria-hidden="true" />
      </Link>
      <div className="grid min-w-40 flex-1 gap-0.5">
        <TextoCortado as="h2" className="truncate text-sm font-semibold">
          {nome}
        </TextoCortado>
        <TextoCortado as="p" className="truncate text-xs text-muted-foreground">
          {detalhes && `${detalhes} · `}
          <span data-responsavel="">
            {conversa.responsavel
              ? `${T.responsavel}: ${conversa.responsavel.nome ?? ''}`
              : T.semResponsavel}
          </span>
        </TextoCortado>
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-1.5 @max-lg:w-full @max-lg:justify-end @max-lg:gap-1 @lg:ml-auto @lg:justify-end">
        <StatusToast
          message={textoDoAvisoDeLimite(atribuir.data?.aviso)}
          onDismiss={atribuir.reset}
        />
        <Presenca visivel={mostrarAtribuir} deslocar={false}>
          <Button
            className="@max-lg:w-8 @max-lg:px-0 pointer-coarse:@max-lg:w-11"
            loading={atribuir.isPending}
            loadingText={T.atribuindo}
            onClick={() => atribuir.mutate()}
            size="sm"
            type="button"
            variant="outline"
          >
            <UserPlus aria-hidden="true" className="@max-lg:m-0" data-icon="inline-start" />
            <span className="@max-lg:sr-only">{T.atribuirAMim}</span>
          </Button>
        </Presenca>
        <Presenca visivel={mostrarTransferir} deslocar={false}>
          <Button
            className="@max-lg:w-8 @max-lg:px-0 pointer-coarse:@max-lg:w-11"
            onClick={() => setTransferindo(true)}
            size="sm"
            type="button"
            variant="outline"
          >
            <ArrowRightLeft aria-hidden="true" className="@max-lg:m-0" data-icon="inline-start" />
            <span className="@max-lg:sr-only">{T.transferir}</span>
          </Button>
        </Presenca>
        <SeloDoBloqueio bloqueio={bloqueio} />
        <SituacaoDaConversa conversa={conversa} />
        {painel && <BotaoDoPainel aberto={painel.aberto} onAlternar={painel.alternar} />}
        {temAcaoOcasional && (
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={T.maisAcoes}
              className={cn(
                buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
                'pointer-coarse:size-11',
              )}
            >
              <MoreHorizontal aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44 ring-border">
              {onVincular && (
                <DropdownMenuItem onClick={onVincular}>
                  <UserPlus aria-hidden="true" />
                  {T.vincularPessoa}
                </DropdownMenuItem>
              )}
              {moderador && (
                <ItemDoBloqueio bloqueio={bloqueio} onEscolher={() => setBloqueando(true)} />
              )}
              {podeEnviarFormulario && (
                <>
                  <DropdownMenuItem
                    aria-describedby={motivoFormulario ? idMotivoFormulario : undefined}
                    disabled={Boolean(motivoFormulario)}
                    onClick={() => setEnviandoFormulario(true)}
                  >
                    <ClipboardList aria-hidden="true" />
                    {TEXTOS_FORMULARIOS.acao}
                  </DropdownMenuItem>
                  {motivoFormulario && (
                    <p
                      className="px-2 pb-1.5 text-xs text-muted-foreground"
                      id={idMotivoFormulario}
                    >
                      {motivoFormulario}
                    </p>
                  )}
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      {mostrarTransferir && (
        <TransferirDialog
          conversaId={conversa.id}
          onOpenChange={setTransferindo}
          open={transferindo}
          responsavelId={conversa.responsavel?.id ?? null}
        />
      )}
      {moderador && (
        <BloqueioDialog
          bloqueio={bloqueio}
          conversaId={conversa.id}
          onOpenChange={setBloqueando}
          open={bloqueando}
        />
      )}
      {podeEnviarFormulario && (
        <EnviarFormularioDialog
          conversaId={conversa.id}
          onOpenChange={setEnviandoFormulario}
          open={enviandoFormulario}
        />
      )}
    </header>
  );
}

function EsqueletoDasMensagens() {
  return (
    <div aria-busy="true" className="grid gap-3 p-4" role="status">
      <span className="sr-only">{T.carregandoMensagens}</span>
      <Skeleton className="h-12 w-2/3 rounded-xl" />
      <Skeleton className="ml-auto h-10 w-1/2 rounded-xl" />
      <Skeleton className="h-16 w-3/5 rounded-xl" />
    </div>
  );
}

/** Mensagem, evento e nota podem ter o mesmo id. @param {{ tipoDoItem: string, id: string }} item */
const chaveDoItem = (item) => `${item.tipoDoItem}-${item.id}`;

/**
 * Mensagens da conversa. Mantém a posição ao carregar as antigas (no topo) e desce sozinha
 * quando chega mensagem nova com o usuário perto do fim.
 *
 * @param {{ conversaId: string, usuarioLogadoId?: string }} props
 */
function Mensagens({ conversaId, usuarioLogadoId }) {
  const consulta = useMensagens(conversaId);
  const rolagemRef = useRef(null);
  const antigasRef = useRef(null);
  const pertoDoFim = useRef(true);
  const anterior = useRef({ primeiraId: null, ultimaId: null, altura: 0 });
  const {
    data,
    error,
    isPending,
    isFetching,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    refetch,
  } = consulta;
  // Com as mensagens já em cache, abrir a conversa não anima.
  const [veioDoEsqueleto] = useState(isPending);
  const historico = useHistorico(conversaId);
  const notas = useNotas(conversaId);
  const mensagens = mensagensEmOrdem(data?.pages);
  const grupos = agruparPorDia(linhaDoTempo(mensagens, historico.data?.itens, notas.data));
  // Vazia até tudo carregar: evento e nota que chegam depois das mensagens não são novidade.
  const ordem =
    isPending || historico.isPending || notas.isPending
      ? []
      : grupos.flatMap((grupo) => grupo.mensagens.map(chaveDoItem));
  const primeiraId = mensagens[0]?.id ?? null;
  const ultimaId = mensagens[mensagens.length - 1]?.id ?? null;

  // Sem cancelar a releitura em curso: ela traz a mensagem recém-enviada.
  const carregarAntigas = () => void fetchNextPage({ cancelRefetch: false });

  useAoAparecer(antigasRef, carregarAntigas, {
    ativo: Boolean(hasNextPage) && !isFetching,
    raizRef: rolagemRef,
  });

  useLayoutEffect(() => {
    const caixa = rolagemRef.current;

    if (!caixa) {
      return;
    }

    const antes = anterior.current;

    if (!antes.ultimaId) {
      caixa.scrollTop = caixa.scrollHeight;
    } else if (primeiraId !== antes.primeiraId && ultimaId === antes.ultimaId) {
      // Chegaram as antigas no topo: o que estava na tela fica no lugar. Alguns navegadores já
      // compensam sozinhos: sem desligar isso neste quadro, a conversa pularia para o fim.
      caixa.style.overflowAnchor = 'none';
      caixa.scrollTop += caixa.scrollHeight - antes.altura;
      window.requestAnimationFrame(() => caixa.style.removeProperty('overflow-anchor'));
    } else if (ultimaId !== antes.ultimaId && pertoDoFim.current) {
      caixa.scrollTop = caixa.scrollHeight;
    }

    anterior.current = { primeiraId, ultimaId, altura: caixa.scrollHeight };
  }, [primeiraId, ultimaId, mensagens.length]);

  // A caixa encolhe quando o campo de resposta ou um aviso aparece embaixo: quem estava no fim
  // continua vendo a última mensagem.
  useEffect(() => {
    const caixa = rolagemRef.current;

    if (!caixa || typeof ResizeObserver === 'undefined') {
      return undefined;
    }

    const observador = new ResizeObserver(() => {
      if (pertoDoFim.current) {
        caixa.scrollTop = caixa.scrollHeight;
      }

      anterior.current = { ...anterior.current, altura: caixa.scrollHeight };
    });

    observador.observe(caixa);

    return () => observador.disconnect();
  }, []);

  function aoRolar(evento) {
    const caixa = evento.currentTarget;

    pertoDoFim.current =
      caixa.scrollHeight - caixa.scrollTop - caixa.clientHeight < PERTO_DO_FIM_PX;
  }

  let conteudo;

  if (isPending) {
    conteudo = <EsqueletoDasMensagens />;
  } else if (error && mensagens.length === 0) {
    conteudo = (
      <div className="grid gap-3 p-4">
        <ApiErrorAlert error={error} title={T.erroConversa} />
        <Button onClick={() => void refetch()} size="sm" type="button" variant="outline">
          {T.tentarDeNovo}
        </Button>
      </div>
    );
  } else if (mensagens.length === 0) {
    conteudo = (
      <p className="flow-aparece p-6 text-center text-sm text-muted-foreground">{T.semMensagens}</p>
    );
  } else {
    conteudo = (
      <div className={cn(veioDoEsqueleto && 'flow-aparece')}>
        <div className="flex justify-center py-2">
          {hasNextPage ? (
            <Button
              ref={antigasRef}
              loading={isFetchingNextPage}
              loadingText={T.carregandoMais}
              onClick={carregarAntigas}
              size="xs"
              type="button"
              variant="ghost"
            >
              {T.carregarMaisMensagens}
            </Button>
          ) : (
            <p className="text-2xs text-muted-foreground">{T.inicioDaConversa}</p>
          )}
        </div>
        <div aria-label={T.mensagens} role="log">
          <ListaAnimada
            as="ol"
            className="mx-auto grid w-full max-w-formulario gap-4 px-3 pb-4 sm:px-4"
            deslizar={false}
            entrar="fim"
            ordem={ordem}
          >
            {grupos.map((grupo) => (
              <li key={grupo.chave} className="grid gap-2">
                <p className="sticky top-0 z-10 flex justify-center py-1">
                  <span className="meta-label rounded-full border border-border bg-background px-2.5 py-0.5 text-muted-foreground">
                    {grupo.rotulo}
                  </span>
                </p>
                <ol className="grid gap-2">
                  {grupo.mensagens.map((item) => {
                    const chave = chaveDoItem(item);

                    return item.tipoDoItem === 'evento' ? (
                      <EventoDaConversa key={chave} evento={item} itemAnimado={chave} />
                    ) : item.tipoDoItem === 'nota' ? (
                      <NotaDaConversa
                        key={chave}
                        itemAnimado={chave}
                        nota={item}
                        usuarioLogadoId={usuarioLogadoId}
                      />
                    ) : (
                      <BolhaDaMensagem
                        key={chave}
                        itemAnimado={chave}
                        conversaId={conversaId}
                        mensagem={item}
                        usuarioLogadoId={usuarioLogadoId}
                      />
                    );
                  })}
                </ol>
              </li>
            ))}
          </ListaAnimada>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={rolagemRef}
      className="relative min-h-16 flex-1 overflow-y-auto overscroll-contain bg-background/60"
      onScroll={aoRolar}
    >
      {conteudo}
    </div>
  );
}

/**
 * @param {{
 *   conversaId: string,
 *   voltarPara: string,
 *   className?: string,
 *   painel?: { aberto: boolean, alternar: () => void } | null,
 * }} props
 *   Monte com `key={conversaId}`: trocar de conversa zera rolagem e campo de resposta. `painel`:
 *   o estado do painel lateral (S2-E03); sem ele, o cabeçalho não tem o botão.
 */
export function ConversaAberta({ conversaId, voltarPara, className, painel = null }) {
  const { user } = useAuth();
  const consulta = useConversa(conversaId);
  const marcarComoLida = useMarcarComoLida();
  const podeEnviar = PAPEIS_DO_ENVIO.includes(user?.role);
  const janela = useJanela(consulta.data?.janelaAbertaAte);
  const marcar = marcarComoLida.mutate;
  const aceitaAnexo = podeEnviar && janela.aberta;
  const [anexo, setAnexo] = useState(null);
  const [avisoDoAnexo, setAvisoDoAnexo] = useState(null);
  const [arrastando, setArrastando] = useState(false);
  const profundidade = useRef(0);

  /** Escolher, arrastar e colar caem aqui: valida e abre a prévia (um arquivo por vez). */
  function receberArquivos(arquivos) {
    const [primeiro] = arquivos;

    if (!primeiro || !aceitaAnexo) {
      return;
    }

    const validacao = validarAnexo(primeiro);

    if (!validacao.ok) {
      setAvisoDoAnexo(validacao.motivo);

      return;
    }

    setAvisoDoAnexo(arquivos.length > 1 ? T.anexo.soUm : null);
    setAnexo(primeiro);
  }

  const temArquivo = (evento) => Array.from(evento.dataTransfer?.types ?? []).includes('Files');

  function aoColar(evento) {
    const { files, types } = evento.clipboardData ?? {};
    const tipos = Array.from(types ?? []);
    // Copiar de planilha ou editor traz texto e HTML mais uma imagem: aí o texto é que vale.
    const textoRico = tipos.includes('text/plain') && tipos.includes('text/html');

    if (!aceitaAnexo || !files?.length || textoRico) {
      return;
    }

    evento.preventDefault();
    receberArquivos(arquivosDaLista(files));
  }

  function aoArrastar(evento) {
    if (!aceitaAnexo || !temArquivo(evento)) {
      return;
    }

    evento.preventDefault();

    if (evento.type === 'dragenter') {
      profundidade.current += 1;
      setArrastando(true);
    } else if (evento.type === 'dragleave') {
      profundidade.current = Math.max(0, profundidade.current - 1);
      setArrastando(profundidade.current > 0);
    }
  }

  function aoSoltar(evento) {
    if (!aceitaAnexo || !temArquivo(evento)) {
      return;
    }

    evento.preventDefault();
    profundidade.current = 0;
    setArrastando(false);
    receberArquivos(arquivosDaLista(evento.dataTransfer.files));
  }

  const [vinculando, setVinculando] = useState(false);
  const podeVincular = podeVincularPessoa(consulta.data, user?.role);

  useEffect(() => {
    if (podeEnviar) {
      marcar(conversaId);
    }
  }, [conversaId, podeEnviar, marcar]);

  if (consulta.error && !consulta.data) {
    const naoEncontrada = consulta.error?.status === 404;

    return (
      <section aria-label={T.erroConversa} className={cn('flex min-h-0 flex-col p-4', className)}>
        <Link
          className={cn(
            buttonVariants({ variant: 'ghost', size: 'sm' }),
            'mb-3 w-fit pointer-coarse:min-h-11 md:hidden',
          )}
          to={voltarPara}
        >
          <ArrowLeft aria-hidden="true" data-icon="inline-start" />
          {T.voltar}
        </Link>
        {naoEncontrada ? (
          <p className="flow-aparece text-sm text-muted-foreground" role="status">
            {T.conversaNaoEncontrada}
          </p>
        ) : (
          <ApiErrorAlert error={consulta.error} title={T.erroConversa} />
        )}
      </section>
    );
  }

  const conversa = consulta.data;

  return (
    <section
      aria-label={conversa ? nomeDaConversa(conversa) : T.carregandoMensagens}
      // Só as mensagens (e os blocos que abrem ao tocar) rolam. A coluna rola quando nem o mínimo
      // de cada parte cabe: tela baixa, teclado aberto.
      className={cn(
        // Só opacidade: a troca de conversa não pode mover o que está sendo clicado.
        'flow-aparece relative flex min-h-0 flex-col overflow-y-auto bg-card wrap-anywhere',
        className,
      )}
      data-conversa-aberta={conversaId}
      data-tour="atendimento-inbox-conversa"
      onDragEnter={aoArrastar}
      onDragLeave={aoArrastar}
      onDragOver={aoArrastar}
      onDrop={aoSoltar}
      onPaste={aoColar}
    >
      <Presenca
        className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-primary bg-background/80 text-sm font-medium text-primary"
        data-soltar-arquivo=""
        deslocar={false}
        visivel={arrastando}
      >
        <Paperclip aria-hidden="true" className="size-4" />
        {T.anexo.soltar}
      </Presenca>
      {conversa ? (
        <Cabecalho
          conversa={conversa}
          onVincular={podeVincular ? () => setVinculando(true) : null}
          painel={painel}
          voltarPara={voltarPara}
        />
      ) : (
        <div className="flex h-14 shrink-0 items-center border-b border-border px-3">
          <Skeleton className="h-4 w-40" />
        </div>
      )}
      {conversa && <EtiquetasDaConversa conversa={conversa} />}
      {conversa && <FormulariosDaConversa conversaId={conversaId} />}
      <BotDaConversa conversaId={conversaId} />
      {conversa && <ResumoDoTransbordo conversa={conversa} />}
      <Mensagens conversaId={conversaId} usuarioLogadoId={user?.id} />
      <EspacoDoRascunho
        conversaId={conversaId}
        janelaFechada={Boolean(conversa) && !janela.aberta}
      />
      {conversa && (
        <CampoDeResposta
          anexo={anexo}
          aviso={avisoDoAnexo}
          conversaId={conversaId}
          janela={janela}
          onAnexo={setAnexo}
          onArquivos={receberArquivos}
          onAviso={setAvisoDoAnexo}
          podeEnviar={podeEnviar}
        />
      )}
      {podeVincular && (
        <VincularPessoaDialog
          aberto={vinculando}
          conversaId={conversaId}
          onAbertoChange={setVinculando}
        />
      )}
    </section>
  );
}
