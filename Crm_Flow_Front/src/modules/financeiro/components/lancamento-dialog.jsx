/**
 * @file Novo lançamento (avulso, parcelado ou recorrente) e edição. Na edição de uma série, pergunta
 * "Só esta" ou "Esta e as próximas"; com baixa ativa, valor, vencimento e comissão ficam travados (o
 * back daria 409: estorne as baixas antes). Fechar com algo preenchido pede confirmação.
 */
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { Radio } from '@/components/ui/radio';
import { toApiError } from '@/services/api-error';

import { criarLancamento, editarLancamento } from '../api/financeiro.api';
import { useCategorias, useMutacaoFinanceira } from '../hooks/use-financeiro';
import { valoresDaMarcacao } from '../lib/comissao';
import {
  categoriaExigeDetalhe,
  corpoDaEdicao,
  DETALHE_MAX,
  FREQUENCIAS,
  NATUREZAS,
  PARCELAS_MAX,
  PARCELAS_MIN,
  temBaixaAtiva,
  tipoDaCategoria,
  validarLancamento,
  valoresDoLancamento,
  vencimentoMinimoDaRecorrencia,
} from '../lib/financeiro';
import { erroDoCampo, opcoesDe } from '../lib/formulario';
import {
  CampoDeData,
  CampoDeDinheiro,
  CampoDeSelect,
  CampoDeTexto,
  CampoDeTextoLongo,
} from './campos';
import { ComissaoDaConta } from './comissao/comissao-da-conta';
import { PessoaDoLancamento } from './pessoa-do-lancamento';

const REPETICOES = Object.freeze({
  avulso: { rotulo: 'Avulso', ajuda: 'Um lançamento só.' },
  parcelamento: {
    rotulo: 'Parcelado',
    ajuda: 'O valor é o total; os centavos que sobram vão na 1ª parcela.',
  },
  recorrencia: {
    rotulo: 'Recorrente',
    ajuda: 'O valor é o de cada ocorrência. Criamos as próximas 12, e o resto vem depois.',
  },
});

const ESCOPOS = Object.freeze({
  esta: 'Só esta',
  proximas: 'Esta e as próximas (sem baixa)',
});

const ESTADO_LIVRE = Object.freeze({ mudou: false, salvando: false });

function GrupoDeRadio({ nome, legenda, opcoes, valor, onChange, ajuda }) {
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1 text-sm font-medium">{legenda}</legend>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {Object.entries(opcoes).map(([chave, rotulo]) => (
          <div className="flex items-center gap-2" key={chave}>
            <Radio
              checked={valor === chave}
              id={`${nome}-${chave}`}
              name={nome}
              onChange={() => onChange(chave)}
            />
            <Label className="cursor-pointer font-normal" htmlFor={`${nome}-${chave}`}>
              {rotulo}
            </Label>
          </div>
        ))}
      </div>
      {ajuda && <p className="text-xs text-muted-foreground">{ajuda}</p>}
    </fieldset>
  );
}

function valoresIniciais(natureza, lancamento) {
  if (lancamento) {
    return valoresDoLancamento(lancamento);
  }

  return {
    natureza,
    descricao: '',
    valor: '',
    vencimento: '',
    categoriaId: '',
    categoriaDetalhe: '',
    pessoaId: null,
    pessoaNome: null,
    contraparte: '',
    observacao: '',
    ...valoresDaMarcacao(null),
    repeticao: 'avulso',
    parcelas: '2',
    frequencia: 'mensal',
    termino: '',
  };
}

function FormDoLancamento({ natureza, lancamento, onSalvo, onVerBaixas, onEstadoChange }) {
  const editando = Boolean(lancamento);
  const comBaixa = editando && temBaixaAtiva(lancamento);
  const [iniciais] = useState(() => valoresIniciais(natureza, lancamento));
  const [valores, setValores] = useState(iniciais);
  const [escopo, setEscopo] = useState('esta');
  const [errosLocais, setErrosLocais] = useState({});
  const [semMudanca, setSemMudanca] = useState(false);
  const categoriasQuery = useCategorias();
  const salvar = useMutacaoFinanceira((authApi, corpo) =>
    editando ? editarLancamento(authApi, lancamento.id, corpo) : criarLancamento(authApi, corpo),
  );
  const erroDaApi = salvar.error ? toApiError(salvar.error) : null;
  const erro = erroDoCampo(errosLocais, erroDaApi);
  const prefixo = editando ? 'editar-lancamento' : 'novo-lancamento';
  const tipo = tipoDaCategoria(valores.natureza);
  const exigeDetalhe = categoriaExigeDetalhe(
    categoriasQuery.data,
    valores.categoriaId,
    lancamento?.categoria,
  );
  // Recorrência não começa a mais de 1 mês no passado (o back confere no fuso do tenant).
  const emRecorrencia = editando
    ? lancamento.serie?.tipo === 'recorrencia' && escopo === 'proximas'
    : valores.repeticao === 'recorrencia';
  const vencimentoMinimo = emRecorrencia ? vencimentoMinimoDaRecorrencia() : undefined;
  const opcoesDeCategoria = useMemo(() => {
    const ativas = (categoriasQuery.data ?? [])
      .filter((categoria) => categoria.tipo === tipo)
      .map((categoria) => ({ valor: categoria.id, rotulo: categoria.nome }));
    const atual = lancamento?.categoria;

    // Categoria arquivada que o lançamento já usa continua escolhível na edição.
    return atual && !ativas.some((opcao) => opcao.valor === atual.id)
      ? [...ativas, { valor: atual.id, rotulo: `${atual.nome} (arquivada)` }]
      : ativas;
  }, [categoriasQuery.data, tipo, lancamento]);

  const mudou = JSON.stringify(valores) !== JSON.stringify(iniciais);

  // Layout effect: um Esc logo depois da tecla já encontra o estado certo.
  useLayoutEffect(() => {
    onEstadoChange({ mudou, salvando: salvar.isPending });
  }, [onEstadoChange, mudou, salvar.isPending]);

  const alterar = (parcial) => {
    setValores((atuais) => ({ ...atuais, ...parcial }));
    setSemMudanca(false);
  };

  function enviar(event) {
    event.preventDefault();

    if (editando) {
      const resultado = corpoDaEdicao(lancamento, valores, {
        escopo,
        comBaixa,
        categorias: categoriasQuery.data,
      });

      if (resultado.erros) {
        setErrosLocais(resultado.erros);

        return;
      }

      setErrosLocais({});

      if (!resultado.mudou) {
        setSemMudanca(true);

        return;
      }

      salvar.mutate(resultado.corpo, { onSuccess: onSalvo });

      return;
    }

    const resultado = validarLancamento(valores, categoriasQuery.data);

    if (resultado.erros) {
      setErrosLocais(resultado.erros);

      return;
    }

    setErrosLocais({});
    salvar.mutate(resultado.corpo, { onSuccess: onSalvo });
  }

  const conflitoComBaixa = erroDaApi?.code === 'RESOURCE_CONFLICT';

  return (
    <Form className="grid gap-4" noValidate onSubmit={enviar}>
      <CampoDeTexto
        erro={erro('descricao')}
        id={`${prefixo}-descricao`}
        onChange={(descricao) => alterar({ descricao })}
        rotulo="Descrição"
        value={valores.descricao}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <CampoDeDinheiro
          ajuda={comBaixa ? 'Tem baixa ativa: estorne as baixas para mudar o valor.' : undefined}
          disabled={comBaixa}
          erro={erro('valorCentavos')}
          id={`${prefixo}-valor`}
          onChange={(valor) => alterar({ valor })}
          rotulo={valores.repeticao === 'parcelamento' ? 'Valor total (R$)' : 'Valor (R$)'}
          value={valores.valor}
        />
        <CampoDeData
          disabled={comBaixa}
          erro={erro('vencimento')}
          id={`${prefixo}-vencimento`}
          min={vencimentoMinimo}
          onChange={(vencimento) => alterar({ vencimento })}
          rotulo={valores.repeticao === 'avulso' ? 'Vencimento' : 'Primeiro vencimento'}
          value={valores.vencimento}
        />
      </div>

      {!editando && (
        <>
          <GrupoDeRadio
            ajuda={REPETICOES[valores.repeticao].ajuda}
            legenda="Repetição"
            nome={`${prefixo}-repeticao`}
            onChange={(repeticao) => alterar({ repeticao })}
            opcoes={Object.fromEntries(
              Object.entries(REPETICOES).map(([chave, item]) => [chave, item.rotulo]),
            )}
            valor={valores.repeticao}
          />
          {valores.repeticao !== 'avulso' && (
            <div className="grid gap-4 sm:grid-cols-2">
              {valores.repeticao === 'parcelamento' ? (
                <CampoDeTexto
                  erro={erro('parcelas') ?? erro('repeticao')}
                  id={`${prefixo}-parcelas`}
                  inputMode="numeric"
                  max={PARCELAS_MAX}
                  min={PARCELAS_MIN}
                  onChange={(parcelas) => alterar({ parcelas })}
                  rotulo="Parcelas"
                  type="number"
                  value={valores.parcelas}
                />
              ) : (
                <CampoDeData
                  ajuda="Sem término, a recorrência não acaba."
                  erro={erro('termino')}
                  id={`${prefixo}-termino`}
                  onChange={(termino) => alterar({ termino })}
                  rotulo="Término (opcional)"
                  value={valores.termino}
                />
              )}
              <CampoDeSelect
                id={`${prefixo}-frequencia`}
                onChange={(frequencia) => frequencia && alterar({ frequencia })}
                opcoes={opcoesDe(FREQUENCIAS)}
                rotulo="Frequência"
                value={valores.frequencia}
              />
            </div>
          )}
        </>
      )}

      <CampoDeSelect
        erro={erro('categoriaId')}
        id={`${prefixo}-categoria`}
        onChange={(categoriaId) => alterar({ categoriaId })}
        opcoes={opcoesDeCategoria}
        placeholder="Escolha a categoria"
        rotulo={tipo === 'receita' ? 'Categoria de receita' : 'Categoria de despesa'}
        value={valores.categoriaId}
      />

      {exigeDetalhe && (
        <CampoDeTexto
          erro={erro('categoriaDetalhe')}
          id={`${prefixo}-categoria-detalhe`}
          maxLength={DETALHE_MAX}
          onChange={(categoriaDetalhe) => alterar({ categoriaDetalhe })}
          placeholder="Ex.: doação, venda de equipamento"
          rotulo="Qual é a categoria?"
          value={valores.categoriaDetalhe}
        />
      )}

      <PessoaDoLancamento
        erro={erro('pessoaId')}
        onChange={(pessoa) => alterar({ pessoaId: pessoa?.id ?? null, pessoaNome: pessoa?.nome })}
        pessoa={valores.pessoaId ? { id: valores.pessoaId, nome: valores.pessoaNome } : null}
      />

      <CampoDeTexto
        ajuda="Para quem não é pessoa do CRM."
        erro={erro('contraparte')}
        id={`${prefixo}-contraparte`}
        onChange={(contraparte) => alterar({ contraparte })}
        rotulo={valores.natureza === 'pagar' ? 'Fornecedor (texto livre)' : 'Cliente (texto livre)'}
        value={valores.contraparte}
      />

      {valores.natureza === 'receber' && (
        <ComissaoDaConta
          erro={erro}
          lancamento={lancamento}
          onChange={alterar}
          prefixo={prefixo}
          travada={comBaixa}
          valores={valores}
        />
      )}

      <CampoDeTextoLongo
        erro={erro('observacao')}
        id={`${prefixo}-observacao`}
        onChange={(observacao) => alterar({ observacao })}
        rotulo="Observação"
        value={valores.observacao}
      />

      {editando && lancamento.serie && (
        <GrupoDeRadio
          ajuda="As próximas que já têm baixa ficam como estão. Mudar o vencimento leva as próximas junto, no mesmo ritmo."
          legenda="Aplicar em"
          nome={`${prefixo}-escopo`}
          onChange={setEscopo}
          opcoes={ESCOPOS}
          valor={escopo}
        />
      )}

      {semMudanca && (
        <p className="text-sm text-muted-foreground" role="status">
          Nada mudou.
        </p>
      )}

      {erroDaApi && (
        <div className="grid gap-2">
          <ApiErrorAlert error={erroDaApi} title="Não foi possível salvar o lançamento" />
          {conflitoComBaixa && onVerBaixas && (
            <div>
              <Button onClick={onVerBaixas} size="sm" type="button" variant="outline">
                Ver baixas para estornar
              </Button>
            </div>
          )}
        </div>
      )}

      <DialogFooter>
        <DialogClose
          render={<Button disabled={salvar.isPending} type="button" variant="outline" />}
        >
          Cancelar
        </DialogClose>
        <Button loading={salvar.isPending} loadingText="Salvando…" type="submit">
          {editando ? 'Salvar alterações' : 'Criar lançamento'}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{
 *   open: boolean,
 *   onOpenChange: (aberto: boolean) => void,
 *   natureza: 'receber' | 'pagar',
 *   lancamento?: object | null,
 *   onSalvo?: (resposta: unknown) => void,
 *   onVerBaixas?: () => void,
 * }} props `lancamento` (com `baixas`) = edição
 */
export function LancamentoDialog({
  open,
  onOpenChange,
  natureza,
  lancamento = null,
  onSalvo,
  onVerBaixas,
}) {
  const editando = Boolean(lancamento);
  const rotulo = NATUREZAS[lancamento?.natureza ?? natureza]?.toLowerCase();
  const estadoRef = useRef(ESTADO_LIVRE);
  const [descartando, setDescartando] = useState(false);

  const guardarEstado = useCallback((estado) => {
    estadoRef.current = estado;
  }, []);

  function fechar() {
    estadoRef.current = ESTADO_LIVRE;
    setDescartando(false);
    onOpenChange(false);
  }

  function pedirFechar(motivo) {
    // Com a confirmação aberta, o Esc chega aqui e não nela: volta ao formulário.
    if (descartando) {
      if (motivo === 'escape-key') {
        setDescartando(false);
      }

      return;
    }

    // Durante o envio não fecha: a pessoa ficaria sem saber se o lançamento foi criado.
    if (estadoRef.current.salvando) {
      return;
    }

    if (estadoRef.current.mudou) {
      setDescartando(true);
    } else {
      fechar();
    }
  }

  return (
    <>
      <Dialog onOpenChange={(proximo, { reason }) => !proximo && pedirFechar(reason)} open={open}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editando ? 'Editar lançamento' : `Novo lançamento ${rotulo}`}
            </DialogTitle>
            <DialogDescription>
              {editando
                ? 'Para mudar entre a receber e a pagar, exclua e crie de novo.'
                : 'Valores em reais.'}
            </DialogDescription>
          </DialogHeader>
          {open && (
            <FormDoLancamento
              key={lancamento?.id ?? natureza}
              lancamento={lancamento}
              natureza={natureza}
              onEstadoChange={guardarEstado}
              onSalvo={(resposta) => {
                onSalvo?.(resposta);
                fechar();
              }}
              onVerBaixas={
                onVerBaixas &&
                (() => {
                  fechar();
                  onVerBaixas();
                })
              }
            />
          )}
        </DialogContent>
      </Dialog>

      <ModalPresence>
        {descartando && (
          <ConfirmationDialog
            cancelLabel="Continuar editando"
            confirmLabel="Descartar"
            description="O que você preencheu neste lançamento ainda não foi salvo e será perdido."
            onClose={() => setDescartando(false)}
            onConfirm={fechar}
            pendingLabel="Descartar"
            title={editando ? 'Descartar alterações?' : 'Descartar o lançamento?'}
          />
        )}
      </ModalPresence>
    </>
  );
}
