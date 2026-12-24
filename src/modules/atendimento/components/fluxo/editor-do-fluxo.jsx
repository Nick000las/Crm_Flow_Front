/**
 * @file Editor do fluxo de uma rotina: desenho, painel, lista, conversão, rascunho e publicação.
 */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { CircleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Presenca } from '@/components/motion/presenca';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Alert } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useDebouncedCallback } from '@/hooks/use-debounced-callback';

import {
  useConverterRotina,
  useDescartarRascunho,
  usePreviaDoFluxo,
  usePublicarRotina,
  useSalvarRascunho,
} from '../../hooks/use-fluxo-da-rotina';
import {
  adicionarNo,
  atualizarDados,
  conectar,
  grafoSalvo,
  itensPorNo,
  lerErroDoFluxo,
  moverNo,
  removerNo,
} from '../../lib/fluxo-da-rotina';
import { TEXTOS_FLUXO as T } from '../../lib/fluxo-da-rotina-textos';
import { caminhoDaSecaoAtendimento } from '../../lib/secoes-configuracoes';
import { CanvasDoFluxo } from './canvas-do-fluxo';
import { ListaDePassos } from './lista-de-passos';
import { PainelDoPasso } from './painel-do-passo';

const CELULAR = '(max-width: 767px)';

const assinarCelular = (aoMudar) => {
  const consulta = window.matchMedia(CELULAR);

  consulta.addEventListener('change', aoMudar);

  return () => consulta.removeEventListener('change', aoMudar);
};

const ehCelular = () => window.matchMedia(CELULAR).matches;

const quando = (iso) => (iso ? ` em ${new Date(iso).toLocaleString('pt-BR')}` : '');

function Itens({ titulo, itens, classe }) {
  if (itens.length === 0) {
    return null;
  }

  return (
    <div className={classe}>
      <p className="font-medium">{titulo}</p>
      <ul className="list-disc pl-4">
        {itens.map((item) => (
          <li key={`${item.codigo}-${item.noId}-${item.campo}-${item.mensagem}`}>
            {item.mensagem}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** O rascunho salvo só em texto, para o dono ler antes de publicar. */
function TextoDoRascunho({ conteudo }) {
  const campos = [
    [T.textoTitulo, conteudo.titulo],
    [T.quandoUsar, conteudo.quandoUsar],
    [T.textoPassos, conteudo.passos],
    [T.textoTermina, conteudo.quandoTermina],
  ];

  return (
    <Card aria-label={T.textoDoRascunho} as="section" className="grid gap-3 p-4" layout="plain">
      <h2 className="text-sm font-semibold">{T.textoDoRascunho}</h2>
      <dl className="grid gap-3 text-sm">
        {campos
          .filter(([, valor]) => valor)
          .map(([rotulo, valor]) => (
            <div key={rotulo}>
              <dt className="text-xs text-muted-foreground">{rotulo}</dt>
              <dd className="break-words whitespace-pre-wrap">{valor}</dd>
            </div>
          ))}
      </dl>
    </Card>
  );
}

/**
 * @param {{ id: string, dados: object, catalogo: object, onRecarregar: () => void }} props
 */
export function EditorDoFluxo({ id, dados, catalogo, onRecarregar }) {
  const [rascunho, setRascunho] = useState(dados.rascunho);
  const [versao, setVersao] = useState(dados.rotina.versao);
  const [grafo, setGrafo] = useState(() => grafoSalvo(dados));
  const [salvoJson, setSalvoJson] = useState(() => JSON.stringify(grafoSalvo(dados)));
  const [selecionado, setSelecionado] = useState(null);
  const [erro, setErro] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [confirmacao, setConfirmacao] = useState(null);
  const [previaJson, setPreviaJson] = useState(() =>
    grafoSalvo(dados) ? JSON.stringify(grafoSalvo(dados)) : '',
  );
  const somenteLeitura = useSyncExternalStore(assinarCelular, ehCelular);
  const converter = useConverterRotina(id);
  const salvar = useSalvarRascunho(id);
  const descartar = useDescartarRascunho(id);
  const publicar = usePublicarRotina(id);
  const previa = usePreviaDoFluxo(previaJson);
  const conferirDepois = useDebouncedCallback(setPreviaJson, 500);
  const { rotina } = dados;
  const semRascunho = grafo ? T.semAlteracoes : T.semRascunho;
  const sujo = Boolean(grafo) && JSON.stringify(grafo) !== salvoJson;
  const ferramentas = catalogo.ferramentas ?? [];
  const problemas = [...(previa.data?.erros ?? []), ...(erro?.itens ?? [])];
  const pendencias = previa.data?.pendencias ?? rascunho?.pendencias ?? [];
  const avisos = previa.data?.avisos ?? rascunho?.avisos ?? [];
  const { porNo, gerais } = itensPorNo(grafo, [...problemas, ...pendencias]);
  const ocupado =
    converter.isPending || salvar.isPending || publicar.isPending || descartar.isPending;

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

  function trocarGrafo(proximo) {
    setGrafo(proximo);
    setErro(null);
    setAviso(null);
    conferirDepois(JSON.stringify(proximo));
  }

  const aoConectar = (de, saida, para) => trocarGrafo(conectar(grafo, de, saida, para));

  function aoAdicionar(tipo) {
    const novo = adicionarNo(grafo, tipo, ferramentas);

    if (novo.id) {
      trocarGrafo(novo.grafo);
      setSelecionado(novo.id);
    }
  }

  /** Com IA quando houver; o back cai no modo simples sozinho. */
  async function executarConversao() {
    setErro(null);
    setAviso(null);

    try {
      const resposta = await converter.mutateAsync('ia');
      const texto = [
        T.convertido(resposta.origem),
        T.motivos[resposta.motivo],
        resposta.custoCentavos === null ? null : T.custo(resposta.custoCentavos),
        ...(resposta.avisos ?? []).map((item) => item.mensagem ?? item),
      ];

      setGrafo(resposta.grafo);
      setSelecionado(null);
      setPreviaJson(JSON.stringify(resposta.grafo));
      setAviso({ texto: texto.filter(Boolean).join(' ') });
    } catch (error) {
      setErro(lerErroDoFluxo(error));
    }
  }

  function pedirConversao() {
    if (grafo) {
      setConfirmacao({ tipo: 'converter' });
    } else {
      executarConversao();
    }
  }

  /** Grava o desenho atual; devolve o rascunho salvo ou `null` se deu erro. */
  async function gravar() {
    setErro(null);
    setAviso(null);

    try {
      const salvo = await salvar.mutateAsync({
        grafo,
        revisao: rascunho?.revisao ?? 0,
        versaoLida: versao,
      });

      setRascunho(salvo);
      setSalvoJson(JSON.stringify(grafo));

      return salvo;
    } catch (error) {
      setErro(lerErroDoFluxo(error));

      return null;
    }
  }

  async function aoSalvar() {
    if (await gravar()) {
      setAviso({ texto: T.salvo });
    }
  }

  async function pedirPublicacao() {
    const salvo = sujo ? await gravar() : rascunho;

    if (salvo) {
      setConfirmacao({ tipo: 'publicar', salvo, avisos: salvo.avisos ?? [], conferido: false });
    }
  }

  async function confirmarPublicacao() {
    const { salvo, conferido } = confirmacao;
    let resposta;

    try {
      // Só confirma os avisos da conferência depois de mostrá-los (o 409 abaixo).
      resposta = await publicar.mutateAsync({
        revisao: salvo.revisao,
        confirmarAvisos: conferido,
      });
    } catch (error) {
      const lido = lerErroDoFluxo(error);

      if (lido.codigo === 'AVISOS_NAO_CONFIRMADOS') {
        const novos = lido.avisos.length ? lido.avisos : [{ mensagem: lido.mensagem }];

        setConfirmacao({
          tipo: 'publicar',
          salvo,
          avisos: [...(salvo.avisos ?? []), ...novos],
          conferido: true,
        });

        return false;
      }

      setErro(lido);

      return true;
    }

    setVersao(resposta.rotina.versao);
    setRascunho(null);
    setSalvoJson(JSON.stringify(grafo));
    setAviso({ texto: T.publicado, testes: true });

    return true;
  }

  async function confirmarDescarte() {
    await descartar.mutateAsync();
    onRecarregar();
  }

  const dialogos = {
    converter: {
      title: T.converterTitulo,
      description: T.converterDescricao,
      confirmLabel: T.converterConfirmar,
      pendingLabel: T.convertendo,
      onConfirm: executarConversao,
    },
    descartar: {
      title: T.descartarTitulo,
      description: T.descartarDescricao,
      confirmLabel: T.descartar,
      pendingLabel: T.descartando,
      onConfirm: confirmarDescarte,
    },
    publicar: confirmacao?.tipo === 'publicar' && {
      title: T.publicarTitulo,
      description: [
        rotina.ativa ? T.publicarAtiva : T.publicarDesativada,
        confirmacao.avisos.length
          ? T.publicarAvisos(confirmacao.avisos.map((item) => item.mensagem))
          : '',
      ]
        .join(' ')
        .trim(),
      confirmLabel: confirmacao.avisos.length ? T.publicarMesmoAssim : T.publicarConfirmar,
      confirmVariant: 'default',
      pendingLabel: T.publicando,
      onConfirm: confirmarPublicacao,
    },
  };

  return (
    <div className="grid min-w-0 gap-4">
      {rotina.ativa && (
        <Alert variant="warning">
          <p>{T.avisoAtiva}</p>
        </Alert>
      )}
      {rascunho?.desatualizado && (
        <Alert variant="warning">
          <p>{T.desatualizado}</p>
        </Alert>
      )}
      {rascunho && !rascunho.grafo && (
        <Alert variant="info">
          <p>{T.rascunhoDeTexto}</p>
        </Alert>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button
          disabled={ocupado}
          loading={converter.isPending}
          loadingText={T.convertendo}
          onClick={pedirConversao}
          size="sm"
          type="button"
          variant={grafo ? 'outline' : 'default'}
        >
          {grafo ? T.converterDeNovo : T.converter}
        </Button>
        <div className="ml-auto flex flex-wrap justify-end gap-2">
          <Presenca visivel={Boolean(rascunho)} deslocar={false}>
            <Button
              disabled={ocupado}
              onClick={() => setConfirmacao({ tipo: 'descartar' })}
              size="sm"
              type="button"
              variant="destructive"
            >
              {T.descartar}
            </Button>
          </Presenca>
          <Button
            disabled={!sujo || ocupado}
            loading={salvar.isPending}
            loadingText={T.salvando}
            onClick={aoSalvar}
            size="sm"
            type="button"
            variant="outline"
          >
            {T.salvar}
          </Button>
          <Button
            disabled={(!sujo && !rascunho) || rascunho?.desatualizado || ocupado}
            onClick={pedirPublicacao}
            size="sm"
            type="button"
          >
            {T.publicar}
          </Button>
        </div>
      </div>

      <p className="text-xs text-muted-foreground" role="status">
        {converter.isPending && T.convertendo}
        {!converter.isPending && sujo && T.naoSalvo}
        {!converter.isPending &&
          !sujo &&
          (rascunho
            ? T.rascunhoDe(rascunho.atualizadoPor?.nome, quando(rascunho.atualizadoEm))
            : semRascunho)}
      </p>

      {aviso && (
        <Alert variant="success">
          <div className="flex flex-wrap items-center gap-3">
            <p>{aviso.texto}</p>
            {aviso.testes && (
              <Link
                className={buttonVariants({ size: 'sm', variant: 'outline' })}
                to={caminhoDaSecaoAtendimento('testes')}
              >
                {T.irParaTestes}
              </Link>
            )}
          </div>
        </Alert>
      )}
      {erro && (
        <Alert icon={CircleAlert} variant="destructive">
          <div className="grid gap-2">
            <p>{erro.mensagem}</p>
            <Itens itens={erro.bloqueios} titulo={T.problemas} />
            {erro.campos.map((mensagem) => (
              <p key={mensagem}>{mensagem}</p>
            ))}
            {erro.recarregar && (
              <Button
                className="w-fit"
                onClick={onRecarregar}
                size="sm"
                type="button"
                variant="outline"
              >
                {T.recarregar}
              </Button>
            )}
          </div>
        </Alert>
      )}

      <TrocaDeConteudo
        chave={grafo ? 'grafo' : rascunho ? 'texto' : 'vazio'}
        className="grid min-w-0 gap-4"
      >
        {!grafo && rascunho && <TextoDoRascunho conteudo={rascunho.conteudo} />}
        {!grafo && !rascunho && (
          <Card as="section" className="grid gap-1 p-6 text-center" layout="plain">
            <h2 className="text-sm font-semibold">{T.semFluxoTitulo}</h2>
            <p className="text-sm text-muted-foreground">{T.semFluxoDescricao}</p>
          </Card>
        )}
        {grafo && (
          <>
            {(gerais.length > 0 || avisos.length > 0) && (
              <Alert variant="warning">
                <div className="grid gap-2">
                  <Itens itens={gerais} titulo={T.problemas} />
                  <Itens itens={avisos} titulo={T.avisos} />
                </div>
              </Alert>
            )}
            {somenteLeitura && (
              <p className="text-sm text-muted-foreground" role="note">
                {T.canvasSoLeitura}
              </p>
            )}
            <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
              <CanvasDoFluxo
                erros={porNo}
                ferramentas={ferramentas}
                grafo={grafo}
                onConectar={aoConectar}
                onMover={(noId, posicao) => trocarGrafo(moverNo(grafo, noId, posicao))}
                onSelecionar={setSelecionado}
                selecionado={selecionado}
                somenteLeitura={somenteLeitura}
              />
              <TrocaDeConteudo chave={selecionado ?? ''} className="min-w-0">
                <PainelDoPasso
                  catalogo={catalogo}
                  grafo={grafo}
                  id={selecionado}
                  itens={porNo[selecionado] ?? []}
                  onAlterar={(novos) => trocarGrafo(atualizarDados(grafo, selecionado, novos))}
                  onRemover={() => {
                    trocarGrafo(removerNo(grafo, selecionado));
                    setSelecionado(null);
                  }}
                />
              </TrocaDeConteudo>
            </div>
            <ListaDePassos
              erros={porNo}
              ferramentas={ferramentas}
              grafo={grafo}
              onAdicionar={aoAdicionar}
              onConectar={aoConectar}
              onSelecionar={setSelecionado}
              selecionado={selecionado}
            />
          </>
        )}
      </TrocaDeConteudo>

      <ModalPresence>
        {confirmacao && (
          <ConfirmationDialog
            key={`${confirmacao.tipo}-${confirmacao.conferido ?? false}`}
            {...dialogos[confirmacao.tipo]}
            onClose={() => setConfirmacao(null)}
          />
        )}
      </ModalPresence>
    </div>
  );
}
