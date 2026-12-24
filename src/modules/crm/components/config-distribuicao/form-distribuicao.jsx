/**
 * @file A distribuição: liga/desliga, fallback e as regras na ordem de avaliação. Uma regra se
 * grava no próprio diálogo; o resto espera o "Salvar". Os dois mandam tudo num PUT. Montado com `key` pela configuração
 * salva (sem os grupos — ver `chaveDaConfig`).
 */
import { useRef, useState } from 'react';
import { CircleAlert, Pencil, Plus, Shuffle, Trash2 } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { BarraSalvarConfig } from '@/components/barra-salvar-config';
import { EmptyState } from '@/components/empty-state';
import { FieldError } from '@/components/field-error';
import { VazioOuLista } from '@/components/motion/lista-que-abre';
import { Presenca } from '@/components/motion/presenca';
import { Surge } from '@/components/motion/surge';
import { SelectSimples } from '@/components/select-simples';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Switch } from '@/components/ui/switch';
import { semChave } from '@/lib/objetos';
import { cn } from '@/lib/utils';
import { toApiError } from '@/services/api';

import { DISTRIBUICAO, ROTULOS_FALLBACK } from '../../constants';
import { useSalvarDistribuicao } from '../../hooks/use-distribuicao';
import { useRegistrarRascunhoConfig } from '../../hooks/use-rascunho-config';
import {
  descreverCondicoes,
  distribuicaoMudou,
  distribuicaoParaEnvio,
  errosDoPut,
  nomeDoDestino,
  novaRegra,
  podeAdicionarRegra,
  valoresDaDistribuicao,
} from '../../lib/distribuicao';
import { moverPara } from '../../lib/ordem';
import { BotaoIcone } from '../botao-icone';
import { BotoesOrdem } from '../ordenavel/botoes-ordem';
import { ItemDaOrdem, ItensDaOrdem } from '../ordenavel/itens-da-ordem';
import { ListaOrdenavel } from '../ordenavel/lista-ordenavel';
import { PuxadorOrdem } from '../ordenavel/puxador-ordem';
import { useLinhaOrdenavel } from '../ordenavel/use-linha-ordenavel';
import { RegraDistribuicaoDialog } from './regra-distribuicao-dialog';

const OPCOES_FALLBACK = Object.entries(ROTULOS_FALLBACK).map(([valor, rotulo]) => ({
  valor,
  rotulo,
}));
const SEM_ERROS = Object.freeze({ porRegra: {}, outros: [] });

/** Uma regra do rascunho: posição, nome, frase, liga/desliga e ações. */
function LinhaRegra({
  regra,
  indice,
  total,
  descricao,
  destino,
  erro,
  podeEditar,
  ocupado,
  onMover,
  onAlternar,
  onEditar,
  onRemover,
}) {
  const { linha, puxador } = useLinhaOrdenavel(regra.chaveLocal, !podeEditar || ocupado);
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
              disabled={!podeEditar || ocupado}
              id={idAtiva}
              onCheckedChange={onAlternar}
            />
            {regra.ativo ? 'Ligada' : 'Desligada'}
            <span className="sr-only">: {nome}</span>
          </label>

          {podeEditar && (
            <div className="flex whitespace-nowrap">
              <BotoesOrdem
                desabilitado={ocupado}
                indice={indice}
                onMover={onMover}
                rotulo={nome}
                total={total}
              />
              <BotaoIcone
                disabled={ocupado}
                icone={Pencil}
                onClick={onEditar}
                rotulo={`Editar ${nome}`}
              />
              <BotaoIcone
                disabled={ocupado}
                icone={Trash2}
                onClick={onRemover}
                rotulo={`Remover ${nome}`}
              />
            </div>
          )}
        </div>
      </div>
    </ItemDaOrdem>
  );
}

/**
 * O rascunho da distribuição: liga/desliga, fallback e as regras na ordem de
 * avaliação. Nada sai daqui até o "Salvar", que manda tudo num PUT. Montado
 * com `key` pela configuração salva (sem os grupos — ver `chaveDaConfig`).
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
  const [valores, setValores] = useState(() => valoresDaDistribuicao(config, campos));
  const [erros, setErros] = useState(SEM_ERROS);
  // `undefined` = fechado; `{ regra, nova }` = editando no dialog.
  const [emEdicao, setEmEdicao] = useState(undefined);
  const novas = useRef(0);
  const salvar = useSalvarDistribuicao();
  const mudou = distribuicaoMudou(valores, config, campos);

  useRegistrarRascunhoConfig(mudou);

  const ocupado = salvar.isPending || !podeEditar;
  const ids = valores.regras.map((regra) => regra.chaveLocal);
  const comErroDeRegra = Object.keys(erros.porRegra).length > 0;

  function alterar(parcial) {
    setValores((atuais) => ({ ...atuais, ...parcial }));

    if (salvar.error) {
      salvar.reset();
    }
  }

  function alterarRegras(regras) {
    alterar({ regras });
  }

  function mover(de, para) {
    const proximos = moverPara(valores.regras, de, para);

    if (proximos !== valores.regras) {
      alterarRegras(proximos);
    }
  }

  /**
   * "Salvar regra": grava a configuração com ela (e com o que mais estiver pendente na tela).
   * Devolve os erros da regra, ou `null` se salvou.
   */
  async function salvarRegra(regra) {
    const existe = valores.regras.some(({ chaveLocal }) => chaveLocal === regra.chaveLocal);
    const regras = existe
      ? valores.regras.map((atual) => (atual.chaveLocal === regra.chaveLocal ? regra : atual))
      : [...valores.regras, regra];
    const resultado = distribuicaoParaEnvio({ ...valores, regras }, campos);

    if ('erros' in resultado) {
      return (
        resultado.erros[regra.chaveLocal] ?? {
          regra: resultado.geral ?? 'Há outra regra para revisar na lista. Corrija-a antes.',
        }
      );
    }

    try {
      await salvar.mutateAsync(resultado.corpo);
    } catch (erro) {
      const apiError = toApiError(erro);
      const { porRegra } = errosDoPut(
        apiError.fields,
        regras.map(({ chaveLocal }) => chaveLocal),
      );

      salvar.reset();

      return porRegra[regra.chaveLocal] ?? { regra: apiError.message };
    }

    setEmEdicao(undefined);
    onSalvo(`Regra "${regra.nome}" salva.`);

    return null;
  }

  function remover(chaveLocal) {
    alterarRegras(valores.regras.filter((regra) => regra.chaveLocal !== chaveLocal));
    setErros(({ porRegra, outros }) => ({ porRegra: semChave(porRegra, chaveLocal), outros }));
  }

  function handleSubmit(event) {
    event.preventDefault();

    const resultado = distribuicaoParaEnvio(valores, campos);

    if ('erros' in resultado) {
      setErros({ porRegra: resultado.erros, outros: resultado.geral ? [resultado.geral] : [] });

      return;
    }

    setErros(SEM_ERROS);

    const enviadas = valores.regras.map((regra) => regra.chaveLocal);

    salvar.mutate(resultado.corpo, {
      onSuccess: () => onSalvo('Distribuição salva.'),
      onError: (erro) => setErros(errosDoPut(toApiError(erro).fields, enviadas)),
    });
  }

  function descartar() {
    setValores(valoresDaDistribuicao(config, campos));
    setErros(SEM_ERROS);
    salvar.reset();
  }

  const botaoNovaRegra = podeEditar && (
    <Button
      disabled={ocupado || !podeAdicionarRegra(valores)}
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
      <Form className="flex flex-col gap-5" noValidate onSubmit={handleSubmit}>
        <div className="grid max-w-2xl gap-4">
          <label className="flex items-center gap-2 text-sm" htmlFor="distribuicao-ativo">
            <Switch
              checked={valores.ativo}
              disabled={ocupado}
              id="distribuicao-ativo"
              onCheckedChange={(ativo) => alterar({ ativo })}
            />
            Distribuir leads novos automaticamente
          </label>

          <div className="grid gap-1.5">
            <label className="text-sm font-medium" htmlFor="distribuicao-fallback">
              Se nenhuma regra se aplicar
            </label>
            <SelectSimples
              className="max-w-xs"
              disabled={ocupado}
              id="distribuicao-fallback"
              onChange={(fallback) => fallback && alterar({ fallback })}
              opcoes={OPCOES_FALLBACK}
              value={valores.fallback}
            />
          </div>
        </div>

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
              <ItensDaOrdem
                aria-busy={salvar.isPending}
                className="rounded-lg border border-border"
                ordem={ids}
              >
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
                      ocupado={ocupado}
                      onAlternar={(ativo) =>
                        alterarRegras(
                          valores.regras.map((atual) =>
                            atual === regra ? { ...atual, ativo } : atual,
                          ),
                        )
                      }
                      onEditar={() => setEmEdicao({ regra, nova: false })}
                      onMover={mover}
                      onRemover={() => remover(regra.chaveLocal)}
                      podeEditar={podeEditar}
                      regra={regra}
                      total={valores.regras.length}
                    />
                  );
                })}
              </ItensDaOrdem>
            </ListaOrdenavel>
          </VazioOuLista>
        </section>

        <Surge gap={5} visivel={erros.outros.length > 0}>
          <Alert icon={CircleAlert} variant="destructive">
            <ul className="grid gap-1">
              {erros.outros.map((mensagem) => (
                <li key={mensagem}>{mensagem}</li>
              ))}
            </ul>
          </Alert>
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

        {podeEditar && (
          <BarraSalvarConfig
            desabilitado={ocupado}
            mudou={mudou}
            onDescartar={descartar}
            salvando={salvar.isPending}
          />
        )}
      </Form>

      {/* Fora do <Form>: o submit do dialog sobe pela árvore do React (portal) e salvaria a seção. */}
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
    </>
  );
}
