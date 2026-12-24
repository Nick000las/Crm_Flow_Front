/**
 * @file A pontuação: regras e faixas. Uma regra se grava no próprio diálogo; o resto espera o
 * "Salvar". Os dois mandam tudo num PUT, que só responde depois de recalcular os leads. A mutação vem da seção (ela fica montada
 * enquanto o PUT roda, mesmo que o progresso recarregue a configuração).
 */
import { useRef, useState } from 'react';
import { Pencil, Plus, Sigma, Trash2 } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { BarraSalvarConfig } from '@/components/barra-salvar-config';
import { EmptyState } from '@/components/empty-state';
import { FieldError } from '@/components/field-error';
import { ListaQueAbre, VazioOuLista } from '@/components/motion/lista-que-abre';
import { Presenca } from '@/components/motion/presenca';
import { ItemRecolhivel } from '@/components/motion/recolhivel';
import { Surge } from '@/components/motion/surge';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Switch } from '@/components/ui/switch';
import { semChave } from '@/lib/objetos';
import { toApiError } from '@/services/api';

import { SCORE } from '../../constants';
import { useRegistrarRascunhoConfig } from '../../hooks/use-rascunho-config';
import { descreverCondicoes } from '../../lib/condicoes';
import { errosPorItem } from '../../lib/erros-de-lista';
import {
  comAteCalculado,
  novaFaixa,
  novaRegraScore,
  scoreMudou,
  scoreParaEnvio,
  textoDosPontos,
  valoresDoScore,
} from '../../lib/score';
import { regrasDoModelo } from '../../lib/score-modelos';
import { BotaoIcone } from '../botao-icone';
import { ListaDeErros } from '../lista-de-erros';
import { RegraScoreDialog } from './regra-score-dialog';
import { TabelaFaixas } from './tabela-faixas';

const SEM_ERROS = Object.freeze({ regras: {}, faixas: {}, geral: [] });
// Caminhos de um item (`regras.<n>…`, `faixas.<n>…`); o resto é da lista inteira.
const CAMINHO_DE_ITEM = /^(regras|faixas)\.\d+/;

/** 400 do PUT → erros do rascunho (por `chaveLocal`, na ordem enviada). */
function errosDoServidor(fields, chavesDasRegras, chavesDasFaixas) {
  return {
    regras: errosPorItem(fields, 'regras', chavesDasRegras).porItem,
    faixas: errosPorItem(fields, 'faixas', chavesDasFaixas).porItem,
    geral: Object.entries(fields ?? {})
      .filter(([caminho]) => !CAMINHO_DE_ITEM.test(caminho))
      .map(([, mensagens]) => (Array.isArray(mensagens) ? mensagens[0] : String(mensagens))),
  };
}

/** Uma regra do rascunho: nome, condições, pontos com sinal, liga/desliga e ações. */
function LinhaRegra({
  regra,
  descricao,
  erro,
  podeEditar,
  ocupado,
  onAlternar,
  onEditar,
  onRemover,
}) {
  const nome = regra.nome || 'Regra sem nome';
  const idAtiva = `score-${regra.chaveLocal}-ativa`;
  const idErro = `score-${regra.chaveLocal}-erro`;

  return (
    <ItemRecolhivel
      aria-describedby={erro ? idErro : undefined}
      as="li"
      className="group/item"
      data-item-animado={regra.chaveLocal}
    >
      <div className="flex flex-wrap items-center gap-3 border-b border-border px-3 py-2 group-last/item:border-b-0">
        <span className="w-14 text-right text-sm tabular-nums">{textoDosPontos(regra.pontos)}</span>
        <div className="grid min-w-0 flex-[1_1_9rem] gap-0.5 sm:flex-[1_1_16rem]">
          <p className="text-sm font-medium">{nome}</p>
          <p className="text-sm text-muted-foreground">{descricao}</p>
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
            <div className="flex">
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
    </ItemRecolhivel>
  );
}

/**
 * O rascunho da pontuação: regras e faixas. Nada sai daqui até o "Salvar",
 * que manda tudo num PUT e só responde depois de recalcular os leads.
 * A mutação vem da seção (ela fica montada enquanto o PUT roda, mesmo que o
 * progresso recarregue a configuração).
 *
 * @param {{
 *   config: import('../../api/score.api').ConfigScore,
 *   campos: import('../../types').Campo[],
 *   nomePorId: Map<string, string>,
 *   podeEditar: boolean,
 *   ocupado: boolean,
 *   salvar: ReturnType<typeof import('../../hooks/use-score').useSalvarScore>,
 *   onSalvo: (aviso: string) => void,
 * }} props `ocupado`: salvando ou recalculando
 */
export function FormScore({ config, campos, nomePorId, podeEditar, ocupado, salvar, onSalvo }) {
  const [valores, setValores] = useState(() => valoresDoScore(config, campos));
  const [erros, setErros] = useState(SEM_ERROS);
  // `undefined` = fechado; `{ regra, nova }` = editando no dialog.
  const [emEdicao, setEmEdicao] = useState(undefined);
  const novos = useRef(0);
  const mudou = scoreMudou(valores, config, campos);

  useRegistrarRascunhoConfig(mudou);

  const modelo = regrasDoModelo(campos);
  const travado = ocupado || !podeEditar;
  const comErro =
    erros.geral.length > 0 ||
    Object.keys(erros.regras).length > 0 ||
    Object.keys(erros.faixas).length > 0;

  function alterar(parcial) {
    setValores((atuais) => ({ ...atuais, ...parcial }));

    if (salvar.error) {
      salvar.reset();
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
    const resultado = scoreParaEnvio({ ...valores, regras }, campos);

    if ('erros' in resultado) {
      return (
        resultado.erros.regras[regra.chaveLocal] ?? {
          regra: resultado.erros.geral[0] ?? 'Há outra regra ou faixa para revisar. Corrija antes.',
        }
      );
    }

    try {
      await salvar.mutateAsync(resultado.corpo);
    } catch (erro) {
      const apiError = toApiError(erro);
      const doServidor = errosDoServidor(
        apiError.fields,
        regras.map(({ chaveLocal }) => chaveLocal),
        valores.faixas.map(({ chaveLocal }) => chaveLocal),
      );

      salvar.reset();

      return doServidor.regras[regra.chaveLocal] ?? { regra: apiError.message };
    }

    setEmEdicao(undefined);
    onSalvo(`Regra "${regra.nome}" salva e leads recalculados.`);

    return null;
  }

  function removerRegra(chaveLocal) {
    alterar({ regras: valores.regras.filter((regra) => regra.chaveLocal !== chaveLocal) });
    setErros((atuais) => ({ ...atuais, regras: semChave(atuais.regras, chaveLocal) }));
  }

  function alterarFaixa(chaveLocal, parcial) {
    const faixas = valores.faixas.map((faixa) =>
      faixa.chaveLocal === chaveLocal ? { ...faixa, ...parcial } : faixa,
    );

    alterar({ faixas: 'minimo' in parcial ? comAteCalculado(faixas) : faixas });

    setErros((atuais) => ({ ...atuais, faixas: semChave(atuais.faixas, chaveLocal), geral: [] }));
  }

  function removerFaixa(chaveLocal) {
    alterar({
      faixas: comAteCalculado(valores.faixas.filter((faixa) => faixa.chaveLocal !== chaveLocal)),
    });

    setErros((atuais) => ({ ...atuais, faixas: semChave(atuais.faixas, chaveLocal), geral: [] }));
  }

  function handleSubmit(event) {
    event.preventDefault();

    const resultado = scoreParaEnvio(valores, campos);

    if ('erros' in resultado) {
      setErros(resultado.erros);

      return;
    }

    setErros(SEM_ERROS);

    const chavesDasRegras = valores.regras.map((regra) => regra.chaveLocal);
    const chavesDasFaixas = valores.faixas.map((faixa) => faixa.chaveLocal);

    salvar.mutate(resultado.corpo, {
      onSuccess: () => onSalvo('Perfil salvo e leads recalculados.'),
      onError: (erro) =>
        setErros(errosDoServidor(toApiError(erro).fields, chavesDasRegras, chavesDasFaixas)),
    });
  }

  function descartar() {
    setValores(valoresDoScore(config, campos));
    setErros(SEM_ERROS);
    salvar.reset();
  }

  const botaoNovaRegra = podeEditar && (
    <Button
      disabled={travado || valores.regras.length >= SCORE.MAX_REGRAS}
      onClick={() =>
        setEmEdicao({ regra: novaRegraScore(`nova-regra-${++novos.current}`), nova: true })
      }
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
      <Form className="flex flex-col gap-6" noValidate onSubmit={handleSubmit}>
        <section aria-labelledby="score-regras-titulo" className="grid gap-2">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h3 className="text-sm font-semibold" id="score-regras-titulo">
              Regras
            </h3>
            <Presenca deslocar={false} visivel={valores.regras.length > 0}>
              {botaoNovaRegra}
            </Presenca>
          </div>

          <VazioOuLista
            aviso={
              <EmptyState
                description={
                  podeEditar && modelo.length > 0
                    ? 'Sem regras, todo lead fica com 0 pontos. O modelo dá pontos a quem deixou telefone, e-mail, empresa e origem; confira e salve.'
                    : 'Sem regras, todo lead fica com 0 pontos.'
                }
                icon={Sigma}
                title="Nenhuma regra ainda"
              >
                {podeEditar && modelo.length > 0 && (
                  <Button
                    disabled={travado}
                    onClick={() => alterar({ regras: modelo })}
                    size="sm"
                    type="button"
                  >
                    Usar um modelo
                  </Button>
                )}
                {botaoNovaRegra}
              </EmptyState>
            }
            vazio={valores.regras.length === 0}
          >
            <ListaQueAbre
              aria-busy={ocupado}
              className="rounded-xl border border-border bg-card"
              ordem={valores.regras.map((regra) => regra.chaveLocal)}
            >
              {valores.regras.map((regra) => {
                const daRegra = erros.regras[regra.chaveLocal];

                return (
                  <LinhaRegra
                    descricao={descreverCondicoes(regra, campos, nomePorId)}
                    erro={daRegra ? `Revise esta regra: ${Object.values(daRegra)[0]}` : null}
                    key={regra.chaveLocal}
                    ocupado={travado}
                    onAlternar={(ativo) =>
                      alterar({
                        regras: valores.regras.map((atual) =>
                          atual === regra ? { ...atual, ativo } : atual,
                        ),
                      })
                    }
                    onEditar={() => setEmEdicao({ regra, nova: false })}
                    onRemover={() => removerRegra(regra.chaveLocal)}
                    podeEditar={podeEditar}
                    regra={regra}
                  />
                );
              })}
            </ListaQueAbre>
          </VazioOuLista>
        </section>

        <section aria-labelledby="score-faixas-titulo" className="grid gap-2">
          <div className="grid gap-0.5">
            <h3 className="text-sm font-semibold" id="score-faixas-titulo">
              Faixas
            </h3>
            <p className="text-xs text-muted-foreground">
              Dão nome e cor ao perfil na tabela e no lead. Cada faixa vai até a próxima começar.
              {!config.faixasConfiguradas && ' A empresa ainda usa as faixas padrão.'}
            </p>
          </div>
          <TabelaFaixas
            erros={erros.faixas}
            faixas={valores.faixas}
            ocupado={ocupado}
            onAdicionar={() =>
              alterar({
                faixas: comAteCalculado([
                  ...valores.faixas,
                  novaFaixa(`nova-faixa-${++novos.current}`, valores.faixas),
                ]),
              })
            }
            onAlterar={alterarFaixa}
            onRemover={removerFaixa}
            podeEditar={podeEditar}
          />
        </section>

        <Surge gap={6} visivel={erros.geral.length > 0}>
          <ListaDeErros mensagens={erros.geral} />
        </Surge>
        <Surge gap={6} visivel={Boolean(salvar.error) && !comErro}>
          <ApiErrorAlert error={salvar.error} id="score-erro" title="Não foi possível salvar" />
        </Surge>

        {podeEditar && (
          <BarraSalvarConfig
            ajuda="Salvar recalcula o perfil de todos os leads."
            desabilitado={travado}
            mudou={mudou}
            onDescartar={descartar}
            rotuloSalvando="Salvando e recalculando…"
            salvando={salvar.isPending}
          />
        )}
      </Form>

      {/* Fora do <Form>: o submit do dialog sobe pela árvore do React (portal) e salvaria a seção. */}
      <RegraScoreDialog
        campos={campos}
        errosDoServidor={emEdicao ? erros.regras[emEdicao.regra.chaveLocal] : undefined}
        nova={Boolean(emEdicao?.nova)}
        onSalvar={salvarRegra}
        salvando={salvar.isPending}
        onOpenChange={(aberto) => !aberto && !salvar.isPending && setEmEdicao(undefined)}
        regra={emEdicao?.regra ?? null}
      />
    </>
  );
}
