/**
 * @file Pedido de acesso do suporte a uma conta (`POST /admin/tenants/:id/impersonacoes`): motivo,
 * modo e duração. O DONO é avisado no sino e pode reduzir o que foi pedido.
 */
import { useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  CODIGOS_IMPERSONACAO,
  DURACOES,
  MODOS,
  MODULOS_SENSIVEIS,
  MOTIVO_MAX,
  rotuloDuracao,
  validarPedido,
} from '@/lib/impersonacao';
import { getFieldError, toApiError } from '@/services/api-error';

const CAMPOS = ['motivo', 'modo', 'duracaoMinutos', 'modulosSensiveis'];
const DESCRICAO_DO_MODO = Object.freeze({
  leitura: 'Só consulta. Qualquer alteração é recusada.',
  acao: 'Pode corrigir dados como "Suporte Matiz". Senha, MFA, usuários, LGPD e exportação seguem bloqueados.',
});

function FormPedido({ adminApi, tenantId, modulosPediveis, onPedido, onEmAndamento }) {
  const prefixo = useId();
  const [valores, setValores] = useState({
    motivo: '',
    modo: 'leitura',
    duracaoMinutos: 60,
    modulosSensiveis: [],
  });
  const [erros, setErros] = useState({});
  const [erroApi, setErroApi] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const id = (campo) => `${prefixo}-${campo}`;
  const erroDo = (campo) => erros[campo] ?? (erroApi ? getFieldError(erroApi, campo) : null);
  const erroGeral =
    erroApi && !CAMPOS.some((campo) => getFieldError(erroApi, campo)) ? erroApi : null;

  function alterar(parcial) {
    setValores((atuais) => ({ ...atuais, ...parcial }));
    setErros({});
    setErroApi(null);
  }

  async function enviar(event) {
    event.preventDefault();

    if (enviando) {
      return;
    }

    const resultado = validarPedido(valores);

    if ('erros' in resultado) {
      setErros(resultado.erros);
      document.getElementById(id(CAMPOS.find((campo) => resultado.erros[campo])))?.focus();

      return;
    }

    setEnviando(true);

    try {
      await adminApi.post(
        `/admin/tenants/${encodeURIComponent(tenantId)}/impersonacoes`,
        resultado.corpo,
      );

      onPedido();
    } catch (error) {
      const apiError = toApiError(error);

      setEnviando(false);

      if (apiError.code === CODIGOS_IMPERSONACAO.EM_ANDAMENTO) {
        onEmAndamento();

        return;
      }

      setErroApi(apiError);
    }
  }

  return (
    <Form className="grid gap-4" noValidate onSubmit={enviar}>
      {erroGeral && <ApiErrorAlert error={erroGeral} />}

      <div className="grid gap-1.5">
        <Label htmlFor={id('motivo')}>Motivo</Label>
        <Textarea
          aria-describedby={`${id('motivo')}-ajuda`}
          aria-invalid={erroDo('motivo') ? true : undefined}
          className="min-h-24"
          id={id('motivo')}
          maxLength={MOTIVO_MAX}
          onChange={(event) => alterar({ motivo: event.target.value })}
          placeholder="Ex.: o cliente relatou erro ao importar a planilha de leads"
          value={valores.motivo}
        />
        <div
          className="flex justify-between gap-3 text-xs text-muted-foreground"
          id={`${id('motivo')}-ajuda`}
        >
          <span>O responsável pela conta vê este texto ao aprovar.</span>
          <span className="tabular-nums">
            {valores.motivo.trim().length}/{MOTIVO_MAX}
          </span>
        </div>
        <FieldError id={`${id('motivo')}-erro`} message={erroDo('motivo')} />
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">Modo</legend>
        {Object.entries(MODOS).map(([modo, rotulo]) => (
          <div className="flex items-start gap-2" key={modo}>
            <Radio
              checked={valores.modo === modo}
              className="mt-0.5"
              id={`${prefixo}-modo-${modo}`}
              name={`${prefixo}-modo`}
              onChange={() => alterar({ modo })}
            />
            <Label
              className="grid cursor-pointer gap-0.5 font-normal"
              htmlFor={`${prefixo}-modo-${modo}`}
            >
              <span className="font-medium">{rotulo}</span>
              <span className="text-xs text-muted-foreground">{DESCRICAO_DO_MODO[modo]}</span>
            </Label>
          </div>
        ))}
        <FieldError id={`${id('modo')}-erro`} message={erroDo('modo')} />
      </fieldset>

      <div className="grid gap-1.5">
        <Label htmlFor={id('duracaoMinutos')}>Duração</Label>
        <Select
          onValueChange={(valor) => valor && alterar({ duracaoMinutos: Number(valor) })}
          value={String(valores.duracaoMinutos)}
        >
          <SelectTrigger className="w-48" id={id('duracaoMinutos')}>
            <SelectValue>{(valor) => rotuloDuracao(Number(valor))}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {DURACOES.map((duracao) => (
              <SelectItem key={duracao} value={String(duracao)}>
                {rotuloDuracao(duracao)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          Conta a partir da aprovação. Sem resposta, o pedido expira em 24 h.
        </p>
        <FieldError id={`${id('duracaoMinutos')}-erro`} message={erroDo('duracaoMinutos')} />
      </div>

      {modulosPediveis.map((chave) => (
        <div className="flex items-start gap-2" key={chave}>
          <Checkbox
            checked={valores.modulosSensiveis.includes(chave)}
            className="mt-0.5"
            id={id(chave)}
            onCheckedChange={(marcado) =>
              alterar({
                modulosSensiveis: marcado
                  ? [...valores.modulosSensiveis, chave]
                  : valores.modulosSensiveis.filter((item) => item !== chave),
              })
            }
          />
          <Label className="grid cursor-pointer gap-0.5 font-normal" htmlFor={id(chave)}>
            <span className="font-medium">
              Acesso ao módulo {MODULOS_SENSIVEIS[chave]} (para investigar um erro nele)
            </span>
            <span className="text-xs text-muted-foreground">
              O responsável concede à parte, e o suporte só consulta, mesmo no modo ação.
            </span>
          </Label>
        </div>
      ))}
      <FieldError id={`${id('modulosSensiveis')}-erro`} message={erroDo('modulosSensiveis')} />

      <DialogFooter>
        <DialogClose render={<Button disabled={enviando} type="button" variant="outline" />}>
          Cancelar
        </DialogClose>
        <Button disabled={enviando} type="submit">
          {enviando ? 'Pedindo…' : 'Pedir acesso'}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{ open: boolean, onOpenChange: (open: boolean) => void, adminApi: object,
 *   tenantId: string, modulosPediveis: string[], onPedido: () => void, onEmAndamento: () => void }} props
 */
export function PedirAcessoDialog({
  open,
  onOpenChange,
  adminApi,
  tenantId,
  modulosPediveis,
  onPedido,
  onEmAndamento,
}) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Pedir acesso à conta</DialogTitle>
          <DialogDescription>
            O responsável pela conta recebe o pedido no sino e decide se aprova, podendo reduzir o
            modo e a duração.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <FormPedido
            adminApi={adminApi}
            onEmAndamento={() => {
              onOpenChange(false);
              onEmAndamento();
            }}
            onPedido={() => {
              onOpenChange(false);
              onPedido();
            }}
            modulosPediveis={modulosPediveis}
            tenantId={tenantId}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
