/**
 * @file Assistente em 4 passos para criar ou editar uma rotina do bot (nome e quando usar, passo a
 * passo com botões ou lista opcionais, ferramentas, revisar com prévia e salvar), com um passo extra
 * de explicação quando a rotina vem de um exemplo pronto. Valida por passo, mostra o erro do back no campo
 * certo, leva o foco ao primeiro campo inválido e avisa de alterações não salvas. Rotina nova é salva já
 * ativa ou desativada. O texto é o caminho padrão; o desenho fica em "Avançado", e salvar o texto por
 * cima de um desenho publicado pede confirmação.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, CircleAlert, Workflow } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Recolhivel } from '@/components/motion/recolhivel';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { semChave } from '@/lib/objetos';
import { cn } from '@/lib/utils';

import { useRascunhoDaRotina } from '../../hooks/use-fluxo-da-rotina';
import {
  useCriarRotina,
  useDefinirRotinaAtiva,
  useEditarRotina,
  usePreviaDaRotina,
} from '../../hooks/use-rotinas';
import { TEXTOS_FLUXO } from '../../lib/fluxo-da-rotina-textos';
import {
  caminhoDoFluxo,
  corpoDaRotina,
  lerErroDaRotina,
  limitesDasRotinas,
  PASSOS_DO_ASSISTENTE,
  primeiroCampoComErro,
  validarPasso,
  validarTudo,
  valoresDaRotina,
} from '../../lib/rotinas';
import { TEXTOS_ROTINAS as T } from '../../lib/rotinas-textos';
import { IntroDoExemplo } from './intro-do-exemplo';
import { PassoFerramentas } from './passo-ferramentas';
import { PassoRevisao } from './passo-revisao';
import { PassoNomeEQuando, PassoPassoAPasso } from './passos-de-texto-da-rotina';

const ULTIMO_PASSO = PASSOS_DO_ASSISTENTE.length - 1;

/** Indicador dos passos: lista numerada, o atual marcado com `aria-current="step"`. */
function IndicadorDePassos({ passo, nomes }) {
  return (
    <nav aria-label={T.passosRotulo}>
      <ol className="flex flex-wrap gap-x-4 gap-y-2">
        {nomes.map((nome, indice) => {
          const atual = indice === passo;

          return (
            <li
              aria-current={atual ? 'step' : undefined}
              className={cn(
                'flex items-center gap-2 text-sm',
                atual ? 'font-medium text-foreground' : 'text-muted-foreground',
              )}
              key={nome}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'grid size-6 place-items-center rounded-full border text-xs tabular-nums',
                  atual ? 'border-primary bg-primary text-primary-foreground' : 'border-border',
                )}
              >
                {indice + 1}
              </span>
              {nome}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/**
 * @param {{
 *   rotina: import('../../api/rotinas.api').Rotina | null,
 *   valoresIniciais?: import('../../lib/rotinas').ValoresDaRotina | null,
 *   modelo?: import('../../api/rotinas.api').ModeloDeRotina | null,
 *   limites?: Record<string, number>,
 *   catalogo: object,
 *   onConcluir: (
 *     rotina: import('../../api/rotinas.api').Rotina,
 *     resultado: { nova: boolean, erroAoAtivar?: string | null },
 *   ) => void,
 *   onSair: () => void,
 *   onSujoChange?: (sujo: boolean) => void,
 * }} props `rotina` edita; sem ela cria (com `valoresIniciais` do exemplo, se houver).
 */
export function AssistenteDeRotina({
  rotina,
  valoresIniciais,
  modelo,
  limites,
  catalogo,
  onConcluir,
  onSair,
  onSujoChange,
}) {
  const prefixo = useId();
  const formRef = useRef(null);
  const [inicial] = useState(() => valoresIniciais ?? valoresDaRotina(rotina));
  const [valores, setValores] = useState(inicial);
  const [passo, setPasso] = useState(0);
  // Exemplo pronto: um passo extra, antes dos outros, explica o que ele faz e o que ajustar.
  const [emIntro, setEmIntro] = useState(() => Boolean(modelo && !rotina));
  const [errosCliente, setErrosCliente] = useState({});
  const [erroApi, setErroApi] = useState(null);
  const focoPendente = useRef(null);
  // Para onde ir depois de descartar: a lista ou o desenho.
  const [descartando, setDescartando] = useState(null);
  const navigate = useNavigate();
  // Prévia ao vivo (S2-A14): aberta a qualquer momento; guarda o texto de quando foi gerada.
  const [previaAberta, setPreviaAberta] = useState(false);
  const [previaDe, setPreviaDe] = useState(null);
  const criar = useCriarRotina();
  const editar = useEditarRotina();
  const definirAtiva = useDefinirRotinaAtiva();
  const [ativando, setAtivando] = useState(false);
  const [confirmandoDesenho, setConfirmandoDesenho] = useState(false);
  const previa = usePreviaDaRotina();
  const salvando = criar.isPending || editar.isPending || definirAtiva.isPending;
  const l = limitesDasRotinas(limites);
  const editando = Boolean(rotina);
  const rascunho = useRascunhoDaRotina(rotina?.id, editando);
  const rascunhoAtual = rascunho.data?.rascunho ?? null;
  const fluxoPublicado = rascunho.data
    ? Boolean(rascunho.data.publicado?.grafo)
    : Boolean(rotina?.temFluxo);
  const comIntro = Boolean(modelo && !editando);
  const nomesDosPassos = comIntro ? [T.introPasso, ...T.nomesDosPassos] : T.nomesDosPassos;
  const posicao = comIntro ? passo + 1 - (emIntro ? 1 : 0) : passo;
  const sujo = JSON.stringify(valores) !== JSON.stringify(inicial);

  const idDe = (campo) => `${prefixo}-${campo}`;
  const erroDe = (campo) => errosCliente[campo] ?? erroApi?.porCampo?.[campo];

  useEffect(() => {
    onSujoChange?.(sujo);
  }, [sujo, onSujoChange]);

  useEffect(() => () => onSujoChange?.(false), [onSujoChange]);

  useEffect(() => {
    if (!sujo) {
      return undefined;
    }

    const aoSair = (evento) => {
      evento.preventDefault();
      evento.returnValue = '';
    };

    window.addEventListener('beforeunload', aoSair);

    return () => window.removeEventListener('beforeunload', aoSair);
  }, [sujo]);

  // Foco no primeiro campo inválido, depois que o passo certo estiver na tela.
  useEffect(() => {
    if (focoPendente.current) {
      document.getElementById(`${prefixo}-${focoPendente.current}`)?.focus();
      focoPendente.current = null;
    }
  });

  function alterar(campo, valor) {
    setValores((atuais) => ({ ...atuais, [campo]: valor }));
    setErrosCliente((atuais) => semChave(atuais, campo));
    setErroApi(null);
  }

  /** Mostra o erro do back no passo e no campo certos. */
  function aplicarErroDaApi(error) {
    const lido = lerErroDaRotina(error, limites);

    setErroApi(lido);

    if (lido.passo !== null) {
      setPasso(lido.passo);
      focoPendente.current = primeiroCampoComErro(lido.porCampo);
    }
  }

  function gerarPrevia() {
    previa.mutate(corpoDaRotina(valores, editando ? { id: rotina.id } : {}), {
      onError: (error) => {
        if (lerErroDaRotina(error, limites).passo !== null) {
          aplicarErroDaApi(error);
        }
      },
    });
  }

  /** Prévia dos passos de texto: não leva o dono a outro passo se faltar algo, só mostra o erro. */
  function gerarPreviaAoVivo() {
    setPreviaDe(JSON.stringify(valores));
    previa.mutate(corpoDaRotina(valores, editando ? { id: rotina.id } : {}));
  }

  function alternarPrevia() {
    if (!previaAberta) {
      gerarPreviaAoVivo();
    }

    setPreviaAberta((aberta) => !aberta);
  }

  function continuar() {
    const erros = validarPasso(passo, valores, limites);

    if (Object.keys(erros).length > 0) {
      setErrosCliente(erros);
      focoPendente.current = primeiroCampoComErro(erros);

      return;
    }

    setErrosCliente({});
    setErroApi(null);

    if (passo + 1 === ULTIMO_PASSO) {
      gerarPrevia();
    }

    focoPendente.current = PASSOS_DO_ASSISTENTE[passo + 1].campos[0] ?? null;
    setPasso(passo + 1);
  }

  function sairDaIntro() {
    focoPendente.current = PASSOS_DO_ASSISTENTE[0].campos[0];
    setEmIntro(false);
  }

  function voltar() {
    setErroApi(null);

    const anterior = Math.max(0, passo - 1);

    focoPendente.current = PASSOS_DO_ASSISTENTE[anterior].campos[0] ?? null;
    setPasso(anterior);
  }

  /** @param {{ ativar?: boolean, confirmado?: boolean }} [opcoes] `ativar`: só na rotina nova */
  async function salvar({ ativar = false, confirmado = false } = {}) {
    if (salvando) {
      return;
    }

    const erros = validarTudo(valores, limites);

    if (Object.keys(erros).length > 0) {
      const campo = primeiroCampoComErro(erros);
      const alvo = PASSOS_DO_ASSISTENTE.find((item) => item.campos.includes(campo));

      setErrosCliente(erros);
      setPasso(alvo.indice);
      focoPendente.current = campo;

      return;
    }

    if (editando && fluxoPublicado && !confirmado) {
      setConfirmandoDesenho(true);

      return;
    }

    setAtivando(ativar);

    let salva;

    try {
      salva = editando
        ? await editar.mutateAsync({
            id: rotina.id,
            corpo: corpoDaRotina(valores, { versao: rotina.versao }),
          })
        : await criar.mutateAsync(corpoDaRotina(valores));
    } catch (error) {
      aplicarErroDaApi(error);

      return;
    }

    let erroAoAtivar = null;

    if (ativar) {
      try {
        await definirAtiva.mutateAsync({ id: salva.id, ativa: true });
        salva = { ...salva, ativa: true };
      } catch (error) {
        // A rotina já foi criada: não oferece salvar de novo, só diz o que faltou.
        erroAoAtivar = lerErroDaRotina(error, limites).geral ?? T.erroEstadoDaRotina;
      }
    }

    onConcluir(salva, { nova: !editando, erroAoAtivar });
  }

  function handleSubmit(evento) {
    evento.preventDefault();

    if (emIntro) {
      sairDaIntro();
    } else if (passo < ULTIMO_PASSO) {
      continuar();
    } else {
      salvar({ ativar: !editando });
    }
  }

  const verDesenho = () => navigate(caminhoDoFluxo(rotina.id));

  /** Sair com texto não salvo pede confirmação antes. */
  function pedirSaida(sair) {
    if (sujo) {
      setDescartando(() => sair);
    } else {
      sair();
    }
  }

  const propsDosCampos = { valores, alterar, erroDe, idDe, limites: l };
  const temErroDeOutroPasso =
    erroApi && Object.keys(erroApi.porCampo).length > 0 && erroApi.passo !== passo;

  return (
    <Card
      as="section"
      aria-label={editando ? T.assistenteTituloEditar : T.assistenteTituloNova}
      className="overflow-hidden p-0"
      layout="plain"
    >
      <div className="grid gap-4 border-b border-border px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-foreground">
            {editando ? T.assistenteTituloEditar : T.assistenteTituloNova}
          </h3>
          <div className="flex flex-wrap items-center gap-1">
            <Button
              disabled={salvando}
              onClick={() => pedirSaida(onSair)}
              size="sm"
              type="button"
              variant="ghost"
            >
              <ArrowLeft aria-hidden="true" data-icon="inline-start" />
              {T.voltarParaLista}
            </Button>
          </div>
        </div>
        <IndicadorDePassos nomes={nomesDosPassos} passo={posicao} />
        <p className="sr-only" role="status">
          {T.passoAtual(posicao + 1, nomesDosPassos.length)}: {nomesDosPassos[posicao]}
        </p>
      </div>

      <Form className="grid" noValidate onSubmit={handleSubmit} ref={formRef}>
        <div className="grid gap-5 p-5">
          {valoresIniciais && !editando && !emIntro && (
            <p className="text-sm text-muted-foreground" role="note">
              {T.exemploAplicado}
            </p>
          )}

          {(rascunhoAtual || fluxoPublicado) && (
            <Alert variant="info">
              <div className="grid gap-2 text-sm">
                {fluxoPublicado && <p>{TEXTOS_FLUXO.haFluxoPublicado}</p>}
                {rascunhoAtual && (
                  <p>
                    {rascunhoAtual.desatualizado
                      ? TEXTOS_FLUXO.haRascunhoVelho
                      : TEXTOS_FLUXO.haRascunho(rascunhoAtual.grafo ? 'fluxo' : 'texto')}
                  </p>
                )}
                {rascunhoAtual && !rascunhoAtual.grafo && (
                  <Button
                    className="w-fit"
                    onClick={() => setValores(valoresDaRotina(rascunhoAtual.conteudo))}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    {TEXTOS_FLUXO.carregarRascunho}
                  </Button>
                )}
              </div>
            </Alert>
          )}

          {erroApi?.geral && (
            <Alert icon={CircleAlert} variant="destructive">
              <div className="grid gap-1 text-sm">
                <p className="font-medium">{T.erroSalvarGeral}</p>
                <p className="opacity-90">{erroApi.geral}</p>
                {erroApi.erro?.requestId && (
                  <p className="font-mono text-xs opacity-75">
                    Referência: {erroApi.erro.requestId}
                  </p>
                )}
                {erroApi.codigo === 'versao_desatualizada' && (
                  <Button
                    className="mt-1 w-fit"
                    onClick={onSair}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    {T.verVersaoAtual}
                  </Button>
                )}
              </div>
            </Alert>
          )}

          {temErroDeOutroPasso && (
            <Alert icon={CircleAlert} variant="destructive">
              <p className="text-sm">{T.erroNoPasso(erroApi.passo + 1)}</p>
            </Alert>
          )}

          <TrocaDeConteudo chave={emIntro ? 'intro' : passo} className="grid min-w-0 gap-4">
            {emIntro && <IntroDoExemplo modelo={modelo} />}
            {!emIntro && passo === 0 && <PassoNomeEQuando {...propsDosCampos} />}
            {!emIntro && passo === 1 && <PassoPassoAPasso {...propsDosCampos} />}
            {!emIntro && passo === 2 && (
              <PassoFerramentas
                catalogo={catalogo}
                erro={erroDe('ferramentas')}
                ferramentas={valores.ferramentas}
                idDe={idDe}
                limite={l.ferramentas}
                onChange={(ferramentas) => alterar('ferramentas', ferramentas)}
              />
            )}
            {!emIntro && passo === 3 && (
              <PassoRevisao
                interativas={valores.interativas}
                nova={!editando}
                onAtualizar={gerarPrevia}
                previa={previa}
                titulos={catalogo.data?.itens}
                valores={valores}
              />
            )}
          </TrocaDeConteudo>

          <Recolhivel aberto={!emIntro && passo < ULTIMO_PASSO}>
            <section aria-label={T.previaAoVivoTitulo} className="border-t border-border pt-4">
              <Button
                aria-expanded={previaAberta}
                className="w-fit"
                onClick={alternarPrevia}
                size="sm"
                type="button"
                variant="outline"
              >
                {previaAberta ? T.previaAoVivoEsconder : T.previaAoVivoBotao}
              </Button>
              <Recolhivel aberto={previaAberta}>
                <div className="pt-3">
                  <PassoRevisao
                    compacta
                    desatualizada={previaDe !== null && previaDe !== JSON.stringify(valores)}
                    interativas={valores.interativas}
                    nova={!editando}
                    onAtualizar={gerarPreviaAoVivo}
                    previa={previa}
                    titulos={catalogo.data?.itens}
                    valores={valores}
                  />
                </div>
              </Recolhivel>
            </section>
          </Recolhivel>

          {editando && (
            <details className="border-t border-border pt-4">
              <summary className="w-fit cursor-pointer text-sm font-medium text-muted-foreground pointer-coarse:min-h-11">
                {T.avancado}
              </summary>
              <div className="grid gap-3 pt-3">
                <p className="text-sm text-muted-foreground">{T.avancadoAjuda}</p>
                <Button
                  className="w-fit"
                  disabled={salvando}
                  onClick={() => pedirSaida(verDesenho)}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  <Workflow aria-hidden="true" data-icon="inline-start" />
                  {T.verComoDesenho}
                </Button>
              </div>
            </details>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface/60 px-5 py-3">
          <p className="text-xs text-muted-foreground tabular-nums">
            {T.passoAtual(posicao + 1, nomesDosPassos.length)}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              disabled={emIntro || (passo === 0 && !comIntro) || salvando}
              onClick={passo === 0 && comIntro ? () => setEmIntro(true) : voltar}
              size="sm"
              type="button"
              variant="outline"
            >
              {T.voltar}
            </Button>
            {emIntro ? (
              <Button key="intro" onClick={sairDaIntro} size="sm" type="button">
                {T.introContinuar}
              </Button>
            ) : passo < ULTIMO_PASSO ? (
              <Button key="continuar" onClick={continuar} size="sm" type="button">
                {T.continuar}
              </Button>
            ) : (
              <>
                {!editando && (
                  <Button
                    disabled={previa.isPending || salvando}
                    key="salvar-desativada"
                    loading={salvando && !ativando}
                    loadingText={T.salvando}
                    onClick={() => void salvar()}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    {T.salvarDesativada}
                  </Button>
                )}
                <Button
                  disabled={previa.isPending || salvando}
                  key="salvar"
                  loading={salvando && (editando || ativando)}
                  loadingText={T.salvando}
                  size="sm"
                  type="submit"
                >
                  {editando ? T.salvar : T.salvarEAtivar}
                </Button>
              </>
            )}
          </div>
        </div>
      </Form>

      <ModalPresence>
        {descartando && (
          <ConfirmationDialog
            cancelLabel="Continuar editando"
            confirmLabel="Descartar alterações"
            description="Você tem alterações que ainda não foram salvas. Se sair agora, elas serão perdidas."
            onClose={() => setDescartando(null)}
            onConfirm={descartando}
            pendingLabel="Descartando…"
            title={T.descartarTitulo}
          />
        )}
      </ModalPresence>
      <ModalPresence>
        {confirmandoDesenho && (
          <ConfirmationDialog
            confirmLabel={T.apagaDesenhoConfirmar}
            description={T.apagaDesenhoDescricao(rotina.titulo)}
            onClose={() => setConfirmandoDesenho(false)}
            onConfirm={() => salvar({ confirmado: true })}
            pendingLabel={T.salvando}
            title={T.apagaDesenhoTitulo}
          />
        )}
      </ModalPresence>
    </Card>
  );
}
