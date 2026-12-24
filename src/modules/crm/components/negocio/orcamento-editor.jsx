/**
 * @file Editor do orçamento (S2-D02): cria ou edita um rascunho num Dialog com itens do catálogo
 * e avulsos, quantidade, desconto por item e geral, validade e observações. O total da prévia
 * fica sempre visível (só para exibir; o que vale é a resposta do back). Desconto acima do teto:
 * aviso na prévia e, se o back recusar, a mensagem dele, com a exceção explícita só para o DONO.
 */
import { useRef, useState } from 'react';
import { TriangleAlert } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { CampoForm } from '@/components/campo-form';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { FieldError } from '@/components/field-error';
import { ListaQueAbre } from '@/components/motion/lista-que-abre';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Surge } from '@/components/motion/surge';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

import { useCriarOrcamento, useEditarOrcamento } from '../../hooks/use-orcamentos';
import {
  corpoDoOrcamento,
  formatarCentavos,
  formatarPercentual,
  formularioDoOrcamento,
  formularioVazio,
  interpretarErro,
  itensAcimaDoTeto,
  linhaAvulsa,
  linhaDoCatalogo,
  previaDoFormulario,
  textoDoAvisoDeTeto,
  textoSemTeto,
  validarFormulario,
} from '../../lib/orcamento';
import { AdicionarItens, LinhaDoItem } from './orcamento-itens';

/** Resumo do teto vigente, sempre visível no editor. */
function TextoDoTeto({ teto, podeExceder }) {
  if (!teto?.definido) {
    return <p className="text-sm text-muted-foreground">{textoSemTeto(podeExceder)}</p>;
  }

  return (
    <p className="text-sm text-muted-foreground">
      Teto de desconto definido pelo dono:{' '}
      <strong className="font-semibold text-foreground">
        {teto.percentualMaximo === null ? 'por produto' : formatarPercentual(teto.percentualMaximo)}
      </strong>
      {teto.porProduto.length > 0 && teto.percentualMaximo !== null
        ? ' (alguns produtos têm teto próprio)'
        : ''}
      .
    </p>
  );
}

/** Subtotal, descontos e total da prévia, sempre visíveis no rodapé. */
function TotalDaPrevia({ previa }) {
  return (
    <div aria-live="polite" className="grid gap-0.5 text-sm" data-testid="orcamento-total">
      <p className="flex justify-between gap-4 text-muted-foreground">
        <span>Subtotal</span>
        <span className="tabular-nums">{formatarCentavos(previa.subtotalCentavos)}</span>
      </p>
      <Recolhivel aberto={previa.descontoCentavos > 0} className="-mt-0.5">
        <p className="flex justify-between gap-4 pt-0.5 text-muted-foreground">
          <span>Descontos</span>
          <span className="tabular-nums">− {formatarCentavos(previa.descontoCentavos)}</span>
        </p>
      </Recolhivel>
      <p className="flex justify-between gap-4 text-base font-semibold">
        <span>Total (prévia)</span>
        <span className="tabular-nums">{formatarCentavos(previa.totalCentavos)}</span>
      </p>
    </div>
  );
}

/**
 * @param {{
 *   oportunidadeId: string,
 *   dados: import('../../lib/orcamento.js').RespostaOrcamentos,
 *   orcamento: import('../../lib/orcamento.js').Orcamento | null,
 *   comCatalogo: boolean,
 *   onFechar: () => void,
 *   onSalvo: (texto: string) => void,
 *   onConflito: () => void,
 * }} props
 */
function EditorAberto({
  oportunidadeId,
  dados,
  orcamento,
  comCatalogo,
  onFechar,
  onSalvo,
  onConflito,
}) {
  const [aberto, setAberto] = useState(true);
  const [inicial] = useState(() =>
    orcamento ? formularioDoOrcamento(orcamento) : formularioVazio(dados.validadePadrao),
  );
  const [form, setForm] = useState(inicial);
  const [tentou, setTentou] = useState(false);
  const [erroBack, setErroBack] = useState(null);
  const [erroDeRede, setErroDeRede] = useState(null);
  const [confirmandoExcecao, setConfirmandoExcecao] = useState(false);
  const [descartando, setDescartando] = useState(false);
  const formRef = useRef(null);
  const criar = useCriarOrcamento(oportunidadeId);
  const editar = useEditarOrcamento(oportunidadeId);
  const salvando = criar.isPending || editar.isPending;
  const { limites, teto, hoje } = dados;
  const sujo = JSON.stringify(form) !== JSON.stringify(inicial);
  const previa = previaDoFormulario(form, limites);
  const acima = itensAcimaDoTeto(form, teto, limites);
  const aviso = textoDoAvisoDeTeto(
    acima,
    teto,
    form.itens.map((linha) => linha.nome.trim()),
  );
  const validacao = validarFormulario(form, { hoje, limites });
  const errosLocais = tentou ? validacao.erros : { geral: null, itens: {} };
  const errosDoBack = erroBack ?? { campos: {}, itens: {} };
  const erroValidade = errosLocais.validade ?? errosDoBack.campos.validade;
  const erroDescontoGeral = errosLocais.descontoGeral ?? errosDoBack.campos.descontoGeral;
  const erroObservacoes = errosLocais.observacoes ?? errosDoBack.campos.observacoes;
  // Sem teto definido, o back recusa qualquer desconto (o dono ainda pode abrir exceção).
  const semDesconto = !teto?.definido && !dados.podeExcederTeto;
  const limiteDeItens = form.itens.length >= limites.itens;

  function mudar(parcial) {
    setForm((atual) => ({ ...atual, ...parcial }));
    setErroBack(null);
  }

  function mudarLinha(chave, parcial) {
    setForm((atual) => ({
      ...atual,
      itens: atual.itens.map((linha) => (linha.chave === chave ? { ...linha, ...parcial } : linha)),
    }));

    setErroBack(null);
  }

  function adicionar(linha) {
    if (!limiteDeItens) {
      mudar({ itens: [...form.itens, linha] });
    }
  }

  function pedirFechar() {
    if (salvando) {
      return;
    }

    if (sujo) {
      setDescartando(true);
    } else {
      setAberto(false);
    }
  }

  async function salvar(excederTeto = false) {
    setTentou(true);
    setErroDeRede(null);

    if (!validacao.valido) {
      requestAnimationFrame(() => formRef.current?.querySelector('[aria-invalid="true"]')?.focus());

      return false;
    }

    const corpo = corpoDoOrcamento(form, { versao: orcamento?.versao, excederTeto });

    try {
      const salvo = orcamento
        ? await editar.mutateAsync({ orcamentoId: orcamento.id, corpo })
        : await criar.mutateAsync(corpo);

      onSalvo(
        orcamento
          ? `Orçamento ${salvo.numero} atualizado.`
          : `Orçamento ${salvo.numero} criado como rascunho.`,
      );

      setAberto(false);

      return true;
    } catch (error) {
      const info = interpretarErro(error);

      if (info.conflito) {
        onConflito();
        setAberto(false);

        return false;
      }

      if (info.acimaDoTeto || Object.keys(info.itens).length > 0 || info.campos.validade) {
        setErroBack(info);
      } else {
        setErroDeRede(error);
      }

      requestAnimationFrame(() => formRef.current?.querySelector('[aria-invalid="true"]')?.focus());

      return false;
    }
  }

  return (
    <Dialog
      onOpenChange={(proximo) => !proximo && pedirFechar()}
      onOpenChangeComplete={(proximo) => !proximo && onFechar()}
      open={aberto}
    >
      <DialogContent
        rolagemPropria
        className="flex max-h-[calc(100dvh-1rem)] flex-col gap-0 p-0 sm:max-w-2xl"
        data-testid="orcamento-editor"
      >
        <div className="grid gap-1 border-b border-border px-5 py-4 pr-12">
          <DialogTitle>
            {orcamento ? `Editar orçamento ${orcamento.numero}` : 'Novo orçamento'}
          </DialogTitle>
          <DialogDescription>Escolha os itens e a validade.</DialogDescription>
        </div>

        <Form
          className="flex min-h-0 flex-1 flex-col"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            salvar(false);
          }}
          ref={formRef}
        >
          <div className="flex flex-col min-h-0 flex-1 content-start gap-5 overflow-y-auto px-5 py-4">
            <AdicionarItens
              comCatalogo={comCatalogo}
              desabilitado={salvando || limiteDeItens}
              onAvulso={() => adicionar(linhaAvulsa())}
              onCatalogo={(item) => adicionar(linhaDoCatalogo(item))}
            />
            <Surge gap={5} visivel={limiteDeItens}>
              <p className="text-sm text-muted-foreground" role="status">
                Limite de {limites.itens} itens por orçamento atingido.
              </p>
            </Surge>

            {/* A lista fica montada vazia, sem `gap` em volta, para o último item conseguir sair. */}
            <div>
              <Recolhivel aberto={Boolean(errosLocais.geral)}>
                <div className={cn(form.itens.length > 0 && 'pb-5')}>
                  <FieldError className="text-sm" message={errosLocais.geral} />
                </div>
              </Recolhivel>
              <Recolhivel aberto={form.itens.length === 0 && !errosLocais.geral}>
                <p className="rounded-lg border border-dashed border-border-strong/70 px-4 py-6 text-center text-sm text-muted-foreground">
                  Nenhum item ainda. Busque no catálogo ou adicione um item avulso.
                </p>
              </Recolhivel>
              <ListaQueAbre
                aria-label={form.itens.length > 0 ? 'Itens do orçamento' : undefined}
                className="-mb-3"
                ordem={form.itens.map((linha) => linha.chave)}
              >
                {form.itens.map((linha, indice) => (
                  <LinhaDoItem
                    acimaDoTeto={acima.find((item) => item.indice === indice) ?? null}
                    desabilitado={salvando}
                    erros={{ ...errosDoBack.itens[indice], ...errosLocais.itens[indice] }}
                    indice={indice}
                    key={linha.chave}
                    linha={linha}
                    semDesconto={semDesconto}
                    onMudar={(parcial) => mudarLinha(linha.chave, parcial)}
                    onRemover={() => mudar({ itens: form.itens.filter((x) => x !== linha) })}
                    totalCentavos={previa.itens[indice]?.totalCentavos ?? 0}
                  />
                ))}
              </ListaQueAbre>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <CampoForm
                erro={erroDescontoGeral}
                id="orcamento-desconto-geral"
                label="Desconto geral (%)"
              >
                {(controle) => (
                  <Input
                    {...controle}
                    className="tabular-nums"
                    disabled={salvando || (semDesconto && !form.descontoGeral)}
                    inputMode="decimal"
                    onChange={(event) => mudar({ descontoGeral: event.target.value })}
                    placeholder="0"
                    value={form.descontoGeral}
                  />
                )}
              </CampoForm>
              <CampoForm erro={erroValidade} id="orcamento-validade" label="Válido até" obrigatorio>
                {(controle) => (
                  <Input
                    {...controle}
                    className="tabular-nums"
                    disabled={salvando}
                    min={hoje}
                    onChange={(event) => mudar({ validade: event.target.value })}
                    type="date"
                    value={form.validade}
                  />
                )}
              </CampoForm>
            </div>
            <CampoForm
              ajuda={`${form.observacoes.length}/${limites.observacoes} caracteres`}
              erro={erroObservacoes}
              id="orcamento-observacoes"
              label="Observações"
            >
              {(controle) => (
                <Textarea
                  {...controle}
                  className="h-20"
                  disabled={salvando}
                  onChange={(event) => mudar({ observacoes: event.target.value })}
                  value={form.observacoes}
                />
              )}
            </CampoForm>

            <TextoDoTeto podeExceder={dados.podeExcederTeto} teto={teto} />
            <Surge gap={5} visivel={Boolean(aviso) && !erroBack?.acimaDoTeto}>
              <Alert aria-live="polite" icon={TriangleAlert} role="status" variant="warning">
                <p className="font-medium">Desconto acima do teto</p>
                <p>{aviso}</p>
                {dados.podeExcederTeto ? (
                  <p className="mt-1 text-xs">Como dono, você poderá salvar com exceção.</p>
                ) : (
                  <p className="mt-1 text-xs">Reduza o desconto para poder salvar.</p>
                )}
              </Alert>
            </Surge>
            <Surge gap={5} visivel={Boolean(erroBack?.acimaDoTeto)}>
              <Alert icon={TriangleAlert} role="alert" variant="destructive">
                <p className="font-medium">{erroBack?.mensagem}</p>
                {erroBack?.podeExceder && dados.podeExcederTeto ? (
                  <Button
                    className="mt-2"
                    disabled={salvando}
                    onClick={() => setConfirmandoExcecao(true)}
                    type="button"
                    variant="outline"
                  >
                    Salvar mesmo assim (exceção do dono)
                  </Button>
                ) : (
                  <p className="mt-1 text-xs">
                    Reduza o desconto ou peça ao dono para liberar a exceção.
                  </p>
                )}
              </Alert>
            </Surge>
            <Surge gap={5} visivel={Boolean(erroDeRede)}>
              <ApiErrorAlert error={erroDeRede} title="Não foi possível salvar" />
            </Surge>
          </div>

          <div className="grid gap-3 border-t border-border bg-surface px-5 py-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <TotalDaPrevia previa={previa} />
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button disabled={salvando} onClick={pedirFechar} type="button" variant="outline">
                Cancelar
              </Button>
              <Button loading={salvando} loadingText="Salvando…" type="submit">
                {orcamento ? 'Salvar alterações' : 'Criar orçamento'}
              </Button>
            </div>
          </div>
        </Form>
      </DialogContent>

      <ModalPresence>
        {confirmandoExcecao && (
          <ConfirmationDialog
            cancelLabel="Voltar e reduzir o desconto"
            confirmLabel="Salvar mesmo assim (exceção do dono)"
            description="O desconto passa do teto que você definiu. A exceção fica registrada no histórico do orçamento, com o seu nome."
            onClose={() => setConfirmandoExcecao(false)}
            onConfirm={async () => {
              await salvar(true);

              return true;
            }}
            pendingLabel="Salvando…"
            title="Salvar com exceção do teto?"
          />
        )}
      </ModalPresence>
      <ModalPresence>
        {descartando && (
          <ConfirmationDialog
            cancelLabel="Continuar editando"
            confirmLabel="Descartar alterações"
            pendingLabel="Descartando…"
            description="Os itens e valores digitados neste orçamento serão perdidos."
            onClose={() => setDescartando(false)}
            onConfirm={() => {
              setDescartando(false);
              setAberto(false);
            }}
            title="Descartar alterações?"
          />
        )}
      </ModalPresence>
    </Dialog>
  );
}

/**
 * Editor do orçamento. Monta com o formulário zerado a cada abertura (`aberto` + `chave`).
 *
 * @param {{
 *   aberto: boolean,
 *   chave: string,
 *   oportunidadeId: string,
 *   dados: import('../../lib/orcamento.js').RespostaOrcamentos,
 *   orcamento: import('../../lib/orcamento.js').Orcamento | null,
 *   comCatalogo: boolean,
 *   onFechar: () => void,
 *   onSalvo: (texto: string) => void,
 *   onConflito: () => void,
 * }} props
 */
export function OrcamentoEditor({ aberto, chave, ...resto }) {
  return aberto ? <EditorAberto key={chave} {...resto} /> : null;
}
