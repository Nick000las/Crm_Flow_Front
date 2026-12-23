/**
 * @file Lançamento de pagamento manual (`POST /admin/tenants/:id/pagamentos`): valor em reais
 * convertido para centavos, `pagoEm` sem dias futuros (hoje em São Paulo), vencimento, forma e
 * observação interna. Trata o 409 `DUPLICATE_WARNING` com confirmação e reenvio, e o
 * `RESOURCE_CONFLICT` de empresa com assinatura (M9.4) com a escolha de uma cobrança em aberto.
 */
import { useId, useRef, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { reaisDeCentavos } from '@/lib/dinheiro';
import { getFieldError, toApiError } from '@/services/api-error';

import {
  cobrancasDoErro,
  ehAvisoDeDuplicidade,
  FORMAS_PAGAMENTO,
  getFormaLabel,
  hojeEmSaoPaulo,
  OBSERVACAO_MAX,
  pagamentoParaEnvio,
  valoresIniciaisDoPagamento,
} from '../lib/pagamentos';
import { CobrancasEmAberto } from './cobrancas-em-aberto';
import { PagamentoDuplicadoDialog } from './pagamento-duplicado-dialog';

const CAMPOS = ['valorCentavos', 'pagoEm', 'vencimento', 'forma', 'observacao'];

/** Montado só com o diálogo aberto: sempre reabre limpo, com a data de hoje. */
function FormPagamento({ adminApi, tenantId, onLancado, onSalvandoChange }) {
  const prefixo = useId();
  const [hoje] = useState(() => hojeEmSaoPaulo());
  const [valores, setValores] = useState(() => valoresIniciaisDoPagamento(hoje));
  const [errosCliente, setErrosCliente] = useState({});
  const [erroApi, setErroApi] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [salvando, setSalvando] = useState(false);
  // O estado só desabilita o botão no próximo render; a ref barra o clique duplo.
  const enviando = useRef(false);
  const lancar = useRef(null);

  const id = (campo) => `${prefixo}-${campo}`;
  const erroDo = (campo) => errosCliente[campo] ?? (erroApi ? getFieldError(erroApi, campo) : null);
  const temErroDeCampo = erroApi && CAMPOS.some((campo) => getFieldError(erroApi, campo));
  const erroGeral = erroApi && !temErroDeCampo && !ehAvisoDeDuplicidade(erroApi) ? erroApi : null;

  const cobrancas = cobrancasDoErro(erroApi);

  function alterar(parcial) {
    setValores((atuais) => ({ ...atuais, ...parcial }));
    setErrosCliente({});
    setErroApi(null);
  }

  /** Só preenche: o MASTER confere e lança. A lista some, e o foco vai para o botão. */
  function usarCobranca({ valorCentavos, vencimento }) {
    alterar({ reais: reaisDeCentavos(valorCentavos), vencimento });
    lancar.current?.focus();
  }

  async function enviar(corpo) {
    if (enviando.current) {
      return;
    }

    enviando.current = true;
    setSalvando(true);
    onSalvandoChange(true);
    setErroApi(null);

    try {
      await adminApi.post(`/admin/tenants/${encodeURIComponent(tenantId)}/pagamentos`, corpo);
      setAviso(null);
      onLancado();
    } catch (error) {
      const erro = toApiError(error);

      if (ehAvisoDeDuplicidade(erro) && !corpo.ignorarDuplicados) {
        setAviso({ corpo, erro });
      } else {
        setAviso(null);
        setErroApi(erro);
      }
    } finally {
      enviando.current = false;
      setSalvando(false);
      onSalvandoChange(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    const resultado = pagamentoParaEnvio(valores, hoje);

    if ('erros' in resultado) {
      setErrosCliente(resultado.erros);

      const primeiro = CAMPOS.find((campo) => resultado.erros[campo]);

      document.getElementById(id(primeiro))?.focus();

      return;
    }

    enviar(resultado.corpo);
  }

  /** Props de acessibilidade do controle de `campo`, com ajuda opcional. */
  function controle(campo, ajuda = false) {
    const erro = erroDo(campo);
    const descritores = [ajuda && `${id(campo)}-ajuda`, erro && `${id(campo)}-erro`]
      .filter(Boolean)
      .join(' ');

    return {
      id: id(campo),
      'aria-invalid': erro ? true : undefined,
      'aria-describedby': descritores || undefined,
      disabled: salvando,
    };
  }

  const tamanhoObservacao = valores.observacao.trim().length;

  return (
    <>
      <Form className="grid gap-4" noValidate onSubmit={handleSubmit}>
        {erroGeral && <ApiErrorAlert error={erroGeral} />}

        <div className="grid gap-1.5">
          <Label htmlFor={id('valorCentavos')}>Valor</Label>
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="text-sm font-medium text-muted-foreground">
              R$
            </span>
            <Input
              {...controle('valorCentavos')}
              autoComplete="off"
              autoFocus
              className="w-40 tabular-nums"
              inputMode="decimal"
              onChange={(event) => alterar({ reais: event.target.value })}
              placeholder="199,00"
              value={valores.reais}
            />
          </div>
          <FieldError id={`${id('valorCentavos')}-erro`} message={erroDo('valorCentavos')} />
        </div>
        {cobrancas && <CobrancasEmAberto cobrancas={cobrancas} onEscolher={usarCobranca} />}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor={id('pagoEm')}>Pago em</Label>
            <Input
              {...controle('pagoEm')}
              className="tabular-nums"
              max={hoje}
              onChange={(event) => alterar({ pagoEm: event.target.value })}
              type="date"
              value={valores.pagoEm}
            />
            <FieldError id={`${id('pagoEm')}-erro`} message={erroDo('pagoEm')} />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor={id('vencimento')}>Vencimento</Label>
            <Input
              {...controle('vencimento')}
              className="tabular-nums"
              onChange={(event) => alterar({ vencimento: event.target.value })}
              type="date"
              value={valores.vencimento}
            />
            <FieldError id={`${id('vencimento')}-erro`} message={erroDo('vencimento')} />
          </div>
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor={id('forma')}>Forma</Label>
          <Select
            disabled={salvando}
            onValueChange={(forma) => alterar({ forma: forma ?? '' })}
            value={valores.forma || null}
          >
            <SelectTrigger {...controle('forma')} className="w-full sm:w-56" size="lg">
              <SelectValue placeholder="Escolha a forma">
                {(forma) => (forma ? getFormaLabel(forma) : 'Escolha a forma')}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {FORMAS_PAGAMENTO.map((forma) => (
                <SelectItem key={forma} value={forma}>
                  {getFormaLabel(forma)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError id={`${id('forma')}-erro`} message={erroDo('forma')} />
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor={id('observacao')}>Observação (opcional)</Label>
          <Textarea
            {...controle('observacao', true)}
            onChange={(event) => alterar({ observacao: event.target.value })}
            value={valores.observacao}
          />
          <div
            className="flex justify-between gap-3 text-xs text-muted-foreground"
            id={`${id('observacao')}-ajuda`}
          >
            <span>Interna: o tenant não vê.</span>
            <span
              className={
                tamanhoObservacao > OBSERVACAO_MAX
                  ? 'text-destructive tabular-nums'
                  : 'tabular-nums'
              }
            >
              {tamanhoObservacao}/{OBSERVACAO_MAX}
            </span>
          </div>
          <FieldError id={`${id('observacao')}-erro`} message={erroDo('observacao')} />
        </div>

        <DialogFooter>
          <DialogClose render={<Button disabled={salvando} type="button" variant="outline" />}>
            Cancelar
          </DialogClose>
          <Button
            aria-busy={salvando}
            disabled={salvando}
            loading={salvando && !aviso}
            loadingText="Lançando…"
            ref={lancar}
            type="submit"
          >
            Lançar pagamento
          </Button>
        </DialogFooter>
      </Form>

      <PagamentoDuplicadoDialog
        erro={aviso?.erro ?? null}
        onFechar={() => setAviso(null)}
        onLancarMesmoAssim={() => aviso && enviar({ ...aviso.corpo, ignorarDuplicados: true })}
        salvando={salvando}
      />
    </>
  );
}

/**
 * @param {{
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   adminApi: { post(path: string, body?: unknown): Promise<unknown> },
 *   tenant: { id: string, nome: string },
 *   onLancado: () => void,
 * }} props
 */
export function LancarPagamentoDialog({ open, onOpenChange, adminApi, tenant, onLancado }) {
  const [salvando, setSalvando] = useState(false);

  return (
    <Dialog
      onOpenChange={(proximo) => {
        if (!salvando) {
          onOpenChange(proximo);
        }
      }}
      open={open}
    >
      <DialogContent className="sm:max-w-lg" showCloseButton={!salvando}>
        <DialogHeader>
          <DialogTitle>Lançar pagamento</DialogTitle>
          <DialogDescription>{tenant.nome}</DialogDescription>
        </DialogHeader>
        {open && (
          <FormPagamento
            adminApi={adminApi}
            onLancado={() => {
              onOpenChange(false);
              onLancado();
            }}
            onSalvandoChange={setSalvando}
            tenantId={tenant.id}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
