/**
 * @file Nova atualização de um incidente ou manutenção (`POST .../incidentes/:id/atualizacoes`):
 * estado válido para o tipo, mensagem e, só no incidente, o impacto.
 */
import { useId, useState } from 'react';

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
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  estadosValidosDoTipo,
  IMPACTOS,
  impactosDoTipo,
  rotuloDoEstadoDoIncidente,
} from '@/lib/status-plataforma';
import { getFieldError, toApiError } from '@/services/api-error';

function FormAtualizacao({ adminApi, incidente, onAtualizado }) {
  const prefixo = useId();
  const manutencao = incidente.tipo === 'manutencao';
  const [estado, setEstado] = useState(incidente.estado);
  const [impacto, setImpacto] = useState(incidente.impacto);
  const [mensagem, setMensagem] = useState('');
  const [erroMensagem, setErroMensagem] = useState(null);
  const [erroApi, setErroApi] = useState(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(event) {
    event.preventDefault();

    if (enviando) {
      return;
    }

    if (!mensagem.trim()) {
      setErroMensagem('Escreva a atualização.');
      document.getElementById(`${prefixo}-mensagem`)?.focus();

      return;
    }

    const corpo = { estado, mensagem: mensagem.trim() };

    if (!manutencao && impacto !== incidente.impacto) {
      corpo.impacto = impacto;
    }

    setEnviando(true);

    try {
      await adminApi.post(
        `/admin/status/incidentes/${encodeURIComponent(incidente.id)}/atualizacoes`,
        corpo,
      );

      onAtualizado();
    } catch (error) {
      setErroApi(toApiError(error));
      setEnviando(false);
    }
  }

  const erroDaMensagem = erroMensagem ?? (erroApi ? getFieldError(erroApi, 'mensagem') : null);

  return (
    <Form className="grid gap-4" noValidate onSubmit={enviar}>
      {erroApi && !getFieldError(erroApi, 'mensagem') && <ApiErrorAlert error={erroApi} />}

      <div className="flex flex-wrap gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor={`${prefixo}-estado`}>Estado</Label>
          <Select onValueChange={(valor) => valor && setEstado(valor)} value={estado}>
            <SelectTrigger className="w-48" id={`${prefixo}-estado`}>
              <SelectValue>{(valor) => rotuloDoEstadoDoIncidente(valor)}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {estadosValidosDoTipo(incidente.tipo).map((opcao) => (
                <SelectItem key={opcao} value={opcao}>
                  {rotuloDoEstadoDoIncidente(opcao)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {!manutencao && (
          <div className="grid gap-1.5">
            <Label htmlFor={`${prefixo}-impacto`}>Impacto</Label>
            <Select onValueChange={(valor) => valor && setImpacto(valor)} value={impacto}>
              <SelectTrigger className="w-40" id={`${prefixo}-impacto`}>
                <SelectValue>{(valor) => IMPACTOS[valor] ?? valor}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {impactosDoTipo('incidente').map((opcao) => (
                  <SelectItem key={opcao} value={opcao}>
                    {IMPACTOS[opcao]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor={`${prefixo}-mensagem`}>Mensagem</Label>
        <Textarea
          aria-invalid={erroDaMensagem ? true : undefined}
          className="min-h-24"
          id={`${prefixo}-mensagem`}
          onChange={(event) => {
            setMensagem(event.target.value);
            setErroMensagem(null);
            setErroApi(null);
          }}
          value={mensagem}
        />
        <FieldError id={`${prefixo}-mensagem-erro`} message={erroDaMensagem} />
      </div>

      <DialogFooter>
        <DialogClose render={<Button disabled={enviando} type="button" variant="outline" />}>
          Cancelar
        </DialogClose>
        <Button disabled={enviando} type="submit">
          {enviando ? 'Publicando…' : 'Publicar atualização'}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{ incidente: object | null, onClose: () => void, adminApi: object, onAtualizado: () => void }} props
 */
export function AtualizarIncidenteDialog({ incidente, onClose, adminApi, onAtualizado }) {
  return (
    <Dialog onOpenChange={(aberto) => !aberto && onClose()} open={Boolean(incidente)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Atualizar: {incidente?.titulo}</DialogTitle>
          <DialogDescription>A atualização entra na linha do tempo pública.</DialogDescription>
        </DialogHeader>
        {incidente && (
          <FormAtualizacao
            adminApi={adminApi}
            incidente={incidente}
            onAtualizado={() => {
              onClose();
              onAtualizado();
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
