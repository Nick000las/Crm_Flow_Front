/**
 * @file A distribuição: liga/desliga, fallback e as regras na ordem de avaliação. Cada mudança é
 * salva na hora, com a configuração inteira num PUT; recusada, a tela volta ao que está salvo.
 */
import { useRef, useState } from 'react';
import { Pencil, Plus, Shuffle, Trash2, TriangleAlert } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { FieldError } from '@/components/field-error';
import { ListaQueAbre, VazioOuLista } from '@/components/motion/lista-que-abre';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Presenca } from '@/components/motion/presenca';
import { Surge } from '@/components/motion/surge';
import { SelectSimples } from '@/components/select-simples';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { toApiError } from '@/services/api';

import { DISTRIBUICAO, ROTULOS_FALLBACK } from '../../constants';
import { useSalvarDistribuicao } from '../../hooks/use-distribuicao';
import {
  descreverCondicoes,
  distribuicaoParaEnvio,
  errosDoPut,
  nomeDoDestino,
  novaRegra,
  podeAdicionarRegra,
  valoresDaDistribuicao,
} from '../../lib/distribuicao';
import { moverPara } from '../../lib/ordem';
import { BotaoIcone } from '../botao-icone';
import { ListaDeErros } from '../lista-de-erros';
import { BotoesOrdem } from '../ordenavel/botoes-ordem';
import { ItemDaOrdem } from '../ordenavel/itens-da-ordem';
import { ListaOrdenavel } from '../ordenavel/lista-ordenavel';
import { PuxadorOrdem } from '../ordenavel/puxador-ordem';
import { useLinhaOrdenavel } from '../ordenavel/use-linha-ordenavel';
import { RegraDistribuicaoDialog } from './regra-distribuicao-dialog';

const OPCOES_FALLBACK = Object.entries(ROTULOS_FALLBACK).map(([valor, rotulo]) => ({
  valor,
  rotulo,
}));
const SEM_ERROS = Object.freeze({ porRegra: {}, outros: [] });

/** Uma regra da lista: posição, nome, frase, liga/desliga e ações. */
function LinhaRegra({
  regra,
  indice,
  total,
  descricao,
  destino,
  erro,
  podeEditar,
  onMover,
  onAlternar,
  onEditar,
  onRemover,
}) {
  const { linha, puxador } = useLinhaOrdenavel(regra.chaveLocal, !podeEditar);
  const nome = regra.nome || 'Regra sem nome';
  const idAtiva = `distribuicao-${regra.chaveLocal}-ativa`;
  const idErro = `distribuicao-${regra.chaveLocal}-erro`;

  return (
    <ItemDaOrdem
      aria-describedby={erro ? idErro : undefined}
      className="group/item"
      id={regra.chaveLocal}
      linha={linha}
    >
      <div
        className={cn(
          'flex flex-wrap items-center gap-3 border-b border-border px-3 py-2 transition-colors duration-(--motion-duration-fast) group-last/item:border-b-0',
          erro && 'bg-destructive/5',
          linha.className,
        )}
      >
        {podeEditar && <PuxadorOrdem {...puxador} rotulo={nome} />}
        <span className="w-6 text-xs text-muted-foreground tabular-nums">{indice + 1}.</span>

        <div className="grid min-w-0 flex-[1_1_9rem] gap-0.5 sm:flex-[1_1_16rem]">
          <p className="text-sm font-medium">{nome}</p>
          <p className="text-sm text-muted-foreground">
            {descricao} <span aria-hidden="true">→</span>
            <span className="sr-only">, vai para</span>{' '}
            <span className="text-foreground">{destino}</span>
          </p>
          <Surge gap={0} visivel={Boolean(erro)}>
            <FieldError id={idErro} message={erro} />
          </Surge>
        </div>

        <div className="ml-auto flex flex-wrap items-center justify-end gap-3">
          <label className="flex items-center gap-2 text-sm" htmlFor={idAtiva}>
            <Switch
              checked={regra.ativo}
              disabled={!podeEditar}
              id={idAtiva}
              onCheckedChange={onAlternar}
            />
            {regra.ativo ? 'Ligada' : 'Desligada'}
            <span className="sr-only">: {nome}</span>
          </label>

          {podeEditar && (
            <div className="flex whitespace-nowrap">
              <BotoesOrdem indice={indice} onMover={onMover} rotulo={nome} total={total} />
              <BotaoIcone icone={Pencil} onClick={onEditar} rotulo={`Editar ${nome}`} />
              <BotaoIcone icone={Trash2} onClick={onRemover} rotulo={`Remover ${nome}`} />
            </div>
          )}
        </div>
      </div>
    </ItemDaOrdem>
  );
}

/**
 * Liga/desliga, fallback e as regras na ordem de avaliação. Cada mudança é salva na hora: a tela
 * mostra o que foi pedido enquanto o PUT anda e, na recusa, volta ao que está salvo.
 *
 * @param {{
 *   config: import('../../api/distribuicao.api').ConfigDistribuicao,
 *   campos: import('../../types').Campo[],
 *   nomePorId: Map<string, string>,
 *   opcoesDestino: { valor: string, rotulo: string }[],
 *   podeEditar: boolean,
 *   onSalvo: (aviso: string) => void,
 * }} props
 */
export function FormDistribuicao({
  config,
  campos,
  nomePorId,
  opcoesDestino,
  podeEditar,
  onSalvo,
}) {
  // O que foi pedido e ainda não voltou do servidor; sem pedido no ar, vale o que está salvo.
  const [pendente, setPendente] = useState(null);
  const [erros, setErros] = useState(SEM_ERROS);
  // `undefined` = fechado; `{ regra, nova }` = editando no dialog.
  const [emEdicao, setEmEdicao] = useState(undefined);
  const [aRemover, setARemover] = useState(null);
  const novas = useRef(0);
  const pedidos = useRef(0);
  const salvar = useSalvarDistribuicao();
  const valores = pendente ?? valoresDaDistribuicao(config, campos);
  const ids = valores.regras.map((regra) => regra.chaveLocal);
  const comErroDeRegra = Object.keys(erros.porRegra).length > 0;

  /** Um PUT com a configuração inteira. Só o último pedido devolve a tela ao que está salvo. */
  async function enviar(corpo, proximos) {
    const pedido = ++pedidos.current;

    setPendente(proximos);

    try {
      await salvar.mutateAsync(corpo);
    } finally {
      if (pedido === pedidos.current) {
        setPendente(null);
      }
    }
  }

  /** Grava a mudança e avisa. Devolve se salvou; na recusa, o motivo aparece na tela. */
  async function gravar(parcial, aviso) {
    const proximos = { ...valores, ...parcial };
    const resultado = distribuicaoParaEnvio(proximos, campos);

    if ('erros' in resultado) {
      setErros({ porRegra: resultado.erros, outros: resultado.geral ? [resultado.geral] : [] });

      return false;
    }

    setErros(SEM_ERROS);

    try {
      await enviar(resultado.corpo, proximos);
    } catch (erro) {
      setErros(
        errosDoPut(
          toApiError(erro).fields,
          proximos.regras.map(({ chaveLocal }) => chaveLocal),
        ),
      );

      return false;
    }

    onSalvo(aviso);

    return true;
  }

  function ligar(ativo) {
    return gravar(
      { ativo },
      ativo
        ? 'Distribuição ligada: os leads novos já seguem as regras.'
        : 'Distribuição desligada: os leads novos não seguem mais as regras.',
    );
  }

  function mover(de, para) {
    const regras = moverPara(valores.regras, de, para);

    if (regras !== valores.regras) {
      gravar({ regras }, 'Ordem das regras salva.');
    }
  }

  function alternar(regra, ativo) {
    gravar(
      { regras: valores.regras.map((atual) => (atual === regra ? { ...atual, ativo } : atual)) },
      `Regra "${regra.nome}" ${ativo ? 'ligada' : 'desligada'}.`,
    );
  }

  /** "Salvar regra", no diálogo. Devolve os erros da regra, ou `null` se salvou. */
  async function salvarRegra(regra) {
    const existe = valores.regras.some(({ chaveLocal }) => chaveLocal === regra.chaveLocal);
    const regras = existe
      ? valores.regras.map((atual) => (atual.chaveLocal === regra.chaveLocal ? regra : atual))
      : [...valores.regras, regra];
    const proximos = { ...valores, regras };
    const resultado = distribuicaoParaEnvio(proximos, campos);

    if ('erros' in resultado) {
      return (
        resultado.erros[regra.chaveLocal] ?? {
          regra: resultado.geral ?? 'Há outra regra para revisar na lista. Corrija-a antes.',
        }
      );
    }

    try {
      await enviar(resultado.corpo, valores);
    } catch (erro) {
      const apiError = toApiError(erro);
      const { porRegra } = errosDoPut(
        apiError.fields,
        regras.map(({ chaveLocal }) => chaveLocal),
      );

      salvar.reset();

      return porRegra[regra.chaveLocal] ?? { regra: apiError.message };
    }

    setErros(SEM_ERROS);
    setEmEdicao(undefined);

    onSalvo(
      valores.ativo
        ? `Regra "${regra.nome}" salva.`
        : `Regra "${regra.nome}" salva. Ela só vale quando a distribuição for ligada.`,
    );

    return null;
  }

  const botaoNovaRegra = podeEditar && (
    <Button
      disabled={!podeAdicionarRegra(valores)}
      onClick={() => setEmEdicao({ regra: novaRegra(`nova-${++novas.current}`), nova: true })}
      size="sm"
      type="button"
      variant="outline"
    >
      <Plus aria-hidden="true" />
      Nova regra
    </Button>
  );

  return (
    <>
      <div aria-busy={salvar.isPending} className="flex flex-col gap-5">
        <div className="grid max-w-2xl gap-4">
          <label className="flex items-center gap-2 text-sm" htmlFor="distribuicao-ativo">
            <Switch
              checked={valores.ativo}
              disabled={!podeEditar}
              id="distribuicao-ativo"
              onCheckedChange={ligar}
            />
            Distribuir leads novos automaticamente
          </label>

          <div className="grid gap-1.5">
            <label className="text-sm font-medium" htmlFor="distribuicao-fallback">
              Se nenhuma regra se aplicar
            </label>
            <SelectSimples
              className="max-w-xs"
              disabled={!podeEditar}
              id="distribuicao-fallback"
              onChange={(fallback) =>
                fallback && fallback !== valores.fallback && gravar({ fallback }, 'Escolha salva.')
              }
              opcoes={OPCOES_FALLBACK}
              value={valores.fallback}
            />
          </div>
        </div>

        <Surge gap={5} visivel={!valores.ativo && valores.regras.length > 0}>
          <Alert icon={TriangleAlert} variant="warning">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="grid min-w-0 flex-[1_1_14rem] gap-0.5">
                <p className="font-medium">A distribuição está desligada</p>
                <p>As regras abaixo estão salvas, mas nenhum lead é distribuído até você ligar.</p>
              </div>
              {podeEditar && (
                <Button onClick={() => ligar(true)} size="sm" type="button" variant="outline">
                  Ligar agora
                </Button>
              )}
            </div>
          </Alert>
        </Surge>

        <section aria-labelledby="distribuicao-regras-titulo" className="grid gap-2">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="grid gap-0.5">
              <h3 className="text-sm font-semibold" id="distribuicao-regras-titulo">
                Regras
              </h3>
              <p className="text-xs text-muted-foreground">
                Avaliadas de cima para baixo: a primeira que se aplicar define o responsável.
                {valores.regras.length > 0 && (
                  <span>
                    {' '}
                    {valores.regras.length}/{DISTRIBUICAO.MAX_REGRAS}
                  </span>
                )}
              </p>
            </div>
            <Presenca deslocar={false} visivel={valores.regras.length > 0}>
              {botaoNovaRegra}
            </Presenca>
          </div>

          <VazioOuLista
            vazio={valores.regras.length === 0}
            aviso={
              <EmptyState
                description="Sem regras, todo lead novo segue o que está escolhido em “Se nenhuma regra se aplicar”."
                icon={Shuffle}
                title="Nenhuma regra ainda"
              >
                {botaoNovaRegra}
              </EmptyState>
            }
          >
            <ListaOrdenavel
              ids={ids}
              onMover={mover}
              rotuloDe={(id) =>
                valores.regras.find((regra) => regra.chaveLocal === id)?.nome || 'Regra sem nome'
              }
            >
              <ListaQueAbre className="rounded-lg border border-border" ordem={ids}>
                {valores.regras.map((regra, indice) => {
                  const doServidor = erros.porRegra[regra.chaveLocal];

                  return (
                    <LinhaRegra
                      descricao={descreverCondicoes(regra, campos, nomePorId)}
                      destino={nomeDoDestino(regra.destino, nomePorId, config.grupos)}
                      erro={
                        doServidor ? `Revise esta regra: ${Object.values(doServidor)[0]}` : null
                      }
                      indice={indice}
                      key={regra.chaveLocal}
                      onAlternar={(ativo) => alternar(regra, ativo)}
                      onEditar={() => setEmEdicao({ regra, nova: false })}
                      onMover={mover}
                      onRemover={() => setARemover(regra)}
                      podeEditar={podeEditar}
                      regra={regra}
                      total={valores.regras.length}
                    />
                  );
                })}
              </ListaQueAbre>
            </ListaOrdenavel>
          </VazioOuLista>
        </section>

        <Surge gap={5} visivel={erros.outros.length > 0}>
          <ListaDeErros mensagens={erros.outros} />
        </Surge>
        <Surge gap={5} visivel={comErroDeRegra}>
          <FieldError className="text-sm" message="Há regras para revisar (marcadas acima)." />
        </Surge>
        <Surge
          gap={5}
          visivel={Boolean(salvar.error) && !comErroDeRegra && erros.outros.length === 0}
        >
          <ApiErrorAlert
            error={salvar.error}
            id="distribuicao-erro"
            title="Não foi possível salvar"
          />
        </Surge>
      </div>

      <RegraDistribuicaoDialog
        campos={campos}
        errosDoServidor={emEdicao ? erros.porRegra[emEdicao.regra.chaveLocal] : undefined}
        nova={Boolean(emEdicao?.nova)}
        onSalvar={salvarRegra}
        salvando={salvar.isPending}
        onOpenChange={(aberto) => !aberto && !salvar.isPending && setEmEdicao(undefined)}
        opcoesDestino={opcoesDestino}
        regra={emEdicao?.regra ?? null}
      />

      <ModalPresence>
        {aRemover && (
          <ConfirmationDialog
            confirmLabel="Remover"
            description={`"${aRemover.nome || 'Regra sem nome'}" sai da lista. Os leads já atribuídos continuam com quem estão.`}
            onClose={() => setARemover(null)}
            onConfirm={async () => {
              await gravar(
                {
                  regras: valores.regras.filter(
                    ({ chaveLocal }) => chaveLocal !== aRemover.chaveLocal,
                  ),
                },
                `Regra "${aRemover.nome}" removida.`,
              );
            }}
            pendingLabel="Removendo…"
            title="Remover a regra?"
          />
        )}
      </ModalPresence>
    </>
  );
}
