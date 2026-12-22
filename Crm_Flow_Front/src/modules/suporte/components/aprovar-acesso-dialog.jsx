/**
 * @file Aprovação de um pedido de acesso do suporte: o DONO confirma o que foi pedido ou reduz o
 * modo (ação → leitura) e a duração. Nunca aumenta; o back recusa com 400.
 */
import { useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import {
  corpoDaAprovacao,
  duracoesPermitidas,
  modosPermitidos,
  MODULOS_SENSIVEIS,
  modulosSensiveisDe,
  rotuloDoModo,
  rotuloDuracao,
} from '@/lib/impersonacao';

const EXPLICACAO_DO_MODO = Object.freeze({
  leitura: 'O suporte só consulta: nada é criado, alterado ou excluído.',
  acao: 'O suporte pode corrigir dados, como "Suporte Matiz". Senha, MFA, usuários, LGPD e exportação continuam bloqueados.',
});

/** Montado só com o diálogo aberto. */
function FormAprovacao({ pedido, onAprovar }) {
  const id = useId();
  const [modo, setModo] = useState(pedido.modoPedido);
  const [duracao, setDuracao] = useState(pedido.duracaoPedidaMinutos);
  const pedidos = modulosSensiveisDe(pedido.modulosSensiveisPedidos);
  // Já vêm ligados: o DONO só desliga.
  const [concedidos, setConcedidos] = useState(pedidos);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(null);

  async function enviar(event) {
    event.preventDefault();

    if (enviando) {
      return;
    }

    setEnviando(true);
    setErro(null);

    try {
      await onAprovar(
        corpoDaAprovacao(pedido, {
          modo,
          duracaoMinutos: duracao,
          modulosSensiveis: concedidos,
        }),
      );
    } catch (error) {
      setErro(error);
      setEnviando(false);
    }
  }

  return (
    <Form className="grid gap-4" noValidate onSubmit={enviar}>
      {erro && <ApiErrorAlert error={erro} title="Não foi possível aprovar" />}

      <div className="grid gap-1.5">
        <Label htmlFor={`${id}-modo`}>Modo</Label>
        <Select onValueChange={(valor) => valor && setModo(valor)} value={modo}>
          <SelectTrigger className="w-full" id={`${id}-modo`}>
            <SelectValue>{(valor) => rotuloDoModo(valor)}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {modosPermitidos(pedido.modoPedido).map((opcao) => (
              <SelectItem key={opcao} value={opcao}>
                {rotuloDoModo(opcao)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">{EXPLICACAO_DO_MODO[modo]}</p>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor={`${id}-duracao`}>Duração</Label>
        <Select
          onValueChange={(valor) => valor && setDuracao(Number(valor))}
          value={String(duracao)}
        >
          <SelectTrigger className="w-full" id={`${id}-duracao`}>
            <SelectValue>{(valor) => rotuloDuracao(Number(valor))}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {duracoesPermitidas(pedido.duracaoPedidaMinutos).map((opcao) => (
              <SelectItem key={opcao} value={String(opcao)}>
                {rotuloDuracao(opcao)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          Conta a partir da aprovação. Você pode revogar a qualquer momento.
        </p>
      </div>

      {pedidos.map((chave) => {
        const nome = MODULOS_SENSIVEIS[chave];

        return (
          <div
            className="flex items-start justify-between gap-3 rounded-lg border border-border p-3"
            key={chave}
          >
            <Label className="grid cursor-pointer gap-0.5 font-normal" htmlFor={`${id}-${chave}`}>
              <span className="font-medium">Permitir acesso ao módulo {nome} (só leitura)</span>
              <span className="text-xs text-muted-foreground">
                O suporte pediu para investigar um erro nele. Desligado, ele não vê nada do módulo,
                nem consulta.
              </span>
            </Label>
            <Switch
              checked={concedidos.includes(chave)}
              id={`${id}-${chave}`}
              onCheckedChange={(ligado) =>
                setConcedidos((atuais) =>
                  ligado ? [...atuais, chave] : atuais.filter((item) => item !== chave),
                )
              }
            />
          </div>
        );
      })}

      <DialogFooter>
        <DialogClose render={<Button disabled={enviando} type="button" variant="outline" />}>
          Cancelar
        </DialogClose>
        <Button disabled={enviando} type="submit">
          {enviando ? 'Aprovando…' : 'Aprovar acesso'}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{ pedido: object | null, onClose: () => void, onAprovar: (corpo: object) => Promise<void> }} props
 */
export function AprovarAcessoDialog({ pedido, onClose, onAprovar }) {
  return (
    <Dialog onOpenChange={(aberto) => !aberto && onClose()} open={Boolean(pedido)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Aprovar o acesso do suporte</DialogTitle>
          <DialogDescription>
            {pedido
              ? `Motivo: ${pedido.motivo}. Você pode manter o que foi pedido ou reduzir.`
              : null}
          </DialogDescription>
        </DialogHeader>
        {pedido && <FormAprovacao onAprovar={onAprovar} pedido={pedido} />}
      </DialogContent>
    </Dialog>
  );
}
