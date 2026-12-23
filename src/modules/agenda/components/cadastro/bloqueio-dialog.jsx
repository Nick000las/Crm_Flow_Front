/**
 * @file Criar um bloqueio da agenda (S3-A01): férias, feriado ou ausência pontual, para um
 * recurso ou para a empresa toda, em dias inteiros ou com horário. Datas e horas são do relógio da
 * empresa; o corpo leva os instantes ISO que o back pede.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Recolhivel } from '@/components/motion/recolhivel';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { focusFirstInvalidField } from '@/lib/form-validation';
import { CampoForm } from '@/modules/crm/components/campo-form';
import { SelectSimples } from '@/modules/crm/components/select-simples';

import { TIPOS_DE_BLOQUEIO } from '../../constants';
import { useCriarBloqueio } from '../../hooks/use-cadastro';
import { errosDoBack, montarBloqueio, opcoesDeRecursos } from '../../lib/cadastro';
import { TEXTOS_CADASTRO } from '../../lib/cadastro-textos';

const T = TEXTOS_CADASTRO.bloqueios;
const D = T.dialogo;
const OPCOES_DE_TIPO = Object.values(TIPOS_DE_BLOQUEIO).map((tipo) => ({
  valor: tipo,
  rotulo: T.tipos[tipo],
}));

/**
 * @param {{ recursos: object[], fuso?: string, hoje: string, recursoInicial: string,
 *   onConcluido: (aviso: string) => void }} props
 */
function FormDoBloqueio({ recursos, fuso, hoje, recursoInicial, onConcluido }) {
  const criar = useCriarBloqueio();
  const [valores, setValores] = useState({
    tipo: TIPOS_DE_BLOQUEIO.FERIAS,
    recursoId: recursoInicial,
    motivo: '',
    diaInteiro: true,
    dataInicio: hoje,
    horaInicio: '08:00',
    dataFim: hoje,
    horaFim: '18:00',
  });
  const [erros, setErros] = useState({});
  const errosDoServidor = errosDoBack(criar.error);
  const erroDe = (campo) => erros[campo] ?? errosDoServidor[campo];

  const mudar = (campo, valor) => {
    setValores((atuais) => {
      const proximos = { ...atuais, [campo]: valor };

      // O fim acompanha o início enquanto estiver antes dele (a escolha mais comum é um dia só).
      if (campo === 'dataInicio' && (!atuais.dataFim || atuais.dataFim < valor)) {
        proximos.dataFim = valor;
      }

      return proximos;
    });

    setErros((atuais) => ({ ...atuais, [campo]: undefined }));
  };

  async function enviar(evento) {
    evento.preventDefault();

    const { erros: invalidos, corpo } = montarBloqueio(valores, fuso);

    setErros(invalidos);

    if (!corpo) {
      focusFirstInvalidField(evento.currentTarget, [
        'dataInicio',
        'horaInicio',
        'dataFim',
        'horaFim',
        'motivo',
      ]);

      return;
    }

    try {
      await criar.mutateAsync(corpo);
      onConcluido(D.sucesso);
    } catch {
      // O alerta do diálogo mostra o motivo; a lista já foi relida.
    }
  }

  return (
    <Form className="grid min-w-0 gap-4" noValidate onSubmit={enviar}>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <CampoForm id="bloqueio-tipo" label={D.tipo}>
          {(controle) => (
            <SelectSimples
              {...controle}
              onChange={(valor) => mudar('tipo', valor || TIPOS_DE_BLOQUEIO.PONTUAL)}
              opcoes={OPCOES_DE_TIPO}
              value={valores.tipo}
            />
          )}
        </CampoForm>
        <CampoForm erro={errosDoServidor.recursoId} id="bloqueio-recurso" label={D.recurso}>
          {(controle) => (
            <SelectSimples
              {...controle}
              onChange={(valor) => mudar('recursoId', valor)}
              opcoes={opcoesDeRecursos(recursos)}
              value={valores.recursoId}
              vazio={T.empresaToda}
            />
          )}
        </CampoForm>
      </div>

      <CampoForm
        erro={erroDe('motivo')}
        id="bloqueio-motivo"
        label={`${D.motivo} (${TEXTOS_CADASTRO.opcional})`}
      >
        {(controle) => (
          <Input
            {...controle}
            autoComplete="off"
            maxLength={200}
            name="motivo"
            onChange={(evento) => mudar('motivo', evento.target.value)}
            placeholder={D.motivoPlaceholder}
            value={valores.motivo}
          />
        )}
      </CampoForm>

      <div className="grid gap-1">
        <Label
          className="min-h-9 cursor-pointer gap-2.5 font-normal pointer-coarse:min-h-11"
          htmlFor="bloqueio-dia-inteiro"
        >
          <Checkbox
            checked={valores.diaInteiro}
            id="bloqueio-dia-inteiro"
            onCheckedChange={(marcado) => mudar('diaInteiro', marcado)}
          />
          {D.diaInteiro}
        </Label>
        <p className="text-xs text-muted-foreground">{D.diaInteiroAjuda}</p>
      </div>

      <div className="grid items-start gap-4 sm:grid-cols-2">
        <CampoForm
          erro={erroDe('dataInicio')}
          id="bloqueio-data-inicio"
          label={D.dataInicio}
          obrigatorio
        >
          {(controle) => (
            <Input
              {...controle}
              name="dataInicio"
              onChange={(evento) => mudar('dataInicio', evento.target.value)}
              type="date"
              value={valores.dataInicio}
            />
          )}
        </CampoForm>
        <CampoForm erro={erroDe('dataFim')} id="bloqueio-data-fim" label={D.dataFim} obrigatorio>
          {(controle) => (
            <Input
              {...controle}
              min={valores.dataInicio || undefined}
              name="dataFim"
              onChange={(evento) => mudar('dataFim', evento.target.value)}
              type="date"
              value={valores.dataFim}
            />
          )}
        </CampoForm>
        {/* A margem anula o `gap` da grade, que apareceria de uma vez; o respiro vai dentro. */}
        <Recolhivel aberto={!valores.diaInteiro} className="col-span-full -mt-4">
          <div className="grid items-start gap-4 pt-4 sm:grid-cols-2">
            <CampoForm
              erro={erros.horaInicio}
              id="bloqueio-hora-inicio"
              label={D.horaInicio}
              obrigatorio
            >
              {(controle) => (
                <Input
                  {...controle}
                  name="horaInicio"
                  onChange={(evento) => mudar('horaInicio', evento.target.value)}
                  type="time"
                  value={valores.horaInicio}
                />
              )}
            </CampoForm>
            <CampoForm erro={erros.horaFim} id="bloqueio-hora-fim" label={D.horaFim} obrigatorio>
              {(controle) => (
                <Input
                  {...controle}
                  name="horaFim"
                  onChange={(evento) => mudar('horaFim', evento.target.value)}
                  type="time"
                  value={valores.horaFim}
                />
              )}
            </CampoForm>
          </div>
        </Recolhivel>
      </div>
      {fuso && <p className="-mt-2 text-xs text-muted-foreground">{D.fusoAjuda(fuso)}</p>}

      <ApiErrorAlert error={criar.error} title={D.erro} />

      <DialogFooter>
        <DialogClose render={<Button disabled={criar.isPending} type="button" variant="outline" />}>
          {TEXTOS_CADASTRO.cancelar}
        </DialogClose>
        <Button loading={criar.isPending} loadingText={D.criando} type="submit">
          {D.criar}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{
 *   aberto: boolean,
 *   recursos: object[],
 *   fuso?: string,
 *   hoje: string,
 *   recursoInicial?: string,
 *   onAbertoChange: (aberto: boolean) => void,
 *   onConcluido: (aviso: string) => void,
 * }} props
 */
export function BloqueioDialog({
  aberto,
  recursos,
  fuso,
  hoje,
  recursoInicial = '',
  onAbertoChange,
  onConcluido,
}) {
  return (
    <Dialog onOpenChange={onAbertoChange} open={aberto}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{D.titulo}</DialogTitle>
          <DialogDescription>{D.descricao}</DialogDescription>
        </DialogHeader>
        {aberto && (
          <FormDoBloqueio
            fuso={fuso}
            hoje={hoje}
            onConcluido={(aviso) => {
              onAbertoChange(false);
              onConcluido(aviso);
            }}
            recursoInicial={recursoInicial}
            recursos={recursos}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
