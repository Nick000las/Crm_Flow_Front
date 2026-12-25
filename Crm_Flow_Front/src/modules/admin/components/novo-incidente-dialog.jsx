/**
 * @file Abertura de incidente ou manutenção na página de status (`POST /admin/status/incidentes`):
 * tipo, título, impacto, componentes, primeira mensagem e a janela prevista (horário de Brasília).
 */
import { useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { DialogoComRascunho } from '@/components/dialogo-com-rascunho';
import { FieldError } from '@/components/field-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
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
import { Radio } from '@/components/ui/radio';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useRascunhoDoDialogo } from '@/hooks/use-rascunho-do-dialogo';
import {
  COMPONENTES,
  IMPACTOS,
  impactosDoTipo,
  TIPOS_INCIDENTE,
  validarIncidente,
  valoresIniciaisDoIncidente,
} from '@/lib/status-plataforma';
import { getFieldError, toApiError } from '@/services/api-error';

const CAMPOS = ['titulo', 'impacto', 'componentes', 'mensagem', 'inicioPrevisto', 'fimPrevisto'];

function CampoDataHora({ id, rotulo, data, hora, onData, onHora, erro }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{rotulo}</Label>
      <div className="flex gap-2">
        <Input
          aria-invalid={erro ? true : undefined}
          className="w-40 tabular-nums"
          id={id}
          onChange={(event) => onData(event.target.value)}
          type="date"
          value={data}
        />
        <Input
          aria-label={`${rotulo}: hora`}
          className="w-28 tabular-nums"
          onChange={(event) => onHora(event.target.value)}
          type="time"
          value={hora}
        />
      </div>
      <FieldError id={`${id}-erro`} message={erro} />
    </div>
  );
}

function FormIncidente({ adminApi, onCriado }) {
  const prefixo = useId();
  const [valores, setValores] = useState(valoresIniciaisDoIncidente);
  const [erros, setErros] = useState({});
  const [erroApi, setErroApi] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const id = (campo) => `${prefixo}-${campo}`;
  const erroDo = (campo) => erros[campo] ?? (erroApi ? getFieldError(erroApi, campo) : null);
  const erroGeral =
    erroApi && !CAMPOS.some((campo) => getFieldError(erroApi, campo)) ? erroApi : null;
  const manutencao = valores.tipo === 'manutencao';

  useRascunhoDoDialogo(valores, enviando);

  function alterar(parcial) {
    setValores((atuais) => ({ ...atuais, ...parcial }));
    setErros({});
    setErroApi(null);
  }

  function trocarTipo(tipo) {
    alterar({ tipo, impacto: impactosDoTipo(tipo)[0] });
  }

  function alternarComponente(chave, marcado) {
    alterar({
      componentes: marcado
        ? [...valores.componentes, chave]
        : valores.componentes.filter((atual) => atual !== chave),
    });
  }

  async function enviar(event) {
    event.preventDefault();

    if (enviando) {
      return;
    }

    const resultado = validarIncidente(valores);

    if ('erros' in resultado) {
      setErros(resultado.erros);

      const primeiro = CAMPOS.find((campo) => resultado.erros[campo]);

      document.getElementById(id(primeiro))?.focus();

      return;
    }

    setEnviando(true);

    try {
      await adminApi.post('/admin/status/incidentes', resultado.corpo);
      onCriado();
    } catch (error) {
      setErroApi(toApiError(error));
      setEnviando(false);
    }
  }

  return (
    <Form className="grid gap-4" noValidate onSubmit={enviar}>
      {erroGeral && <ApiErrorAlert error={erroGeral} />}

      <fieldset className="flex flex-wrap gap-4">
        <legend className="mb-1 text-sm font-medium">Tipo</legend>
        {Object.entries(TIPOS_INCIDENTE).map(([tipo, rotulo]) => (
          <div className="flex items-center gap-2" key={tipo}>
            <Radio
              checked={valores.tipo === tipo}
              id={`${prefixo}-tipo-${tipo}`}
              name={`${prefixo}-tipo`}
              onChange={() => trocarTipo(tipo)}
            />
            <Label className="cursor-pointer font-normal" htmlFor={`${prefixo}-tipo-${tipo}`}>
              {rotulo}
            </Label>
          </div>
        ))}
      </fieldset>

      <div className="grid gap-1.5">
        <Label htmlFor={id('titulo')}>Título</Label>
        <Input
          aria-invalid={erroDo('titulo') ? true : undefined}
          id={id('titulo')}
          onChange={(event) => alterar({ titulo: event.target.value })}
          placeholder={
            manutencao
              ? 'Manutenção programada do banco de dados'
              : 'Lentidão no envio de mensagens'
          }
          value={valores.titulo}
        />
        <FieldError id={`${id('titulo')}-erro`} message={erroDo('titulo')} />
      </div>

      {!manutencao && (
        <div className="grid gap-1.5">
          <Label htmlFor={id('impacto')}>Impacto</Label>
          <Select
            onValueChange={(valor) => valor && alterar({ impacto: valor })}
            value={valores.impacto}
          >
            <SelectTrigger className="w-48" id={id('impacto')}>
              <SelectValue>{(valor) => IMPACTOS[valor] ?? valor}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {impactosDoTipo('incidente').map((impacto) => (
                <SelectItem key={impacto} value={impacto}>
                  {IMPACTOS[impacto]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            O incidente sobrepõe o estado automático dos componentes marcados.
          </p>
          <FieldError id={`${id('impacto')}-erro`} message={erroDo('impacto')} />
        </div>
      )}

      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">Componentes afetados</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {Object.entries(COMPONENTES).map(([chave, rotulo], indice) => (
            <div className="flex items-center gap-2" key={chave}>
              <Checkbox
                checked={valores.componentes.includes(chave)}
                id={indice === 0 ? id('componentes') : `${prefixo}-componente-${chave}`}
                onCheckedChange={(marcado) => alternarComponente(chave, marcado === true)}
              />
              <Label
                className="cursor-pointer font-normal"
                htmlFor={indice === 0 ? id('componentes') : `${prefixo}-componente-${chave}`}
              >
                {rotulo}
              </Label>
            </div>
          ))}
        </div>
        <FieldError id={`${id('componentes')}-erro`} message={erroDo('componentes')} />
      </fieldset>

      {manutencao && (
        <div className="flex flex-wrap gap-4">
          <CampoDataHora
            data={valores.inicioData}
            erro={erroDo('inicioPrevisto')}
            hora={valores.inicioHora}
            id={id('inicioPrevisto')}
            onData={(inicioData) => alterar({ inicioData })}
            onHora={(inicioHora) => alterar({ inicioHora })}
            rotulo="Início previsto"
          />
          <CampoDataHora
            data={valores.fimData}
            erro={erroDo('fimPrevisto')}
            hora={valores.fimHora}
            id={id('fimPrevisto')}
            onData={(fimData) => alterar({ fimData })}
            onHora={(fimHora) => alterar({ fimHora })}
            rotulo="Fim previsto"
          />
          <p className="w-full text-xs text-muted-foreground">
            Horário de Brasília. A manutenção entra em andamento e termina sozinha nesses horários.
          </p>
        </div>
      )}

      <div className="grid gap-1.5">
        <Label htmlFor={id('mensagem')}>Primeira atualização</Label>
        <Textarea
          aria-invalid={erroDo('mensagem') ? true : undefined}
          className="min-h-24"
          id={id('mensagem')}
          onChange={(event) => alterar({ mensagem: event.target.value })}
          placeholder="O que está acontecendo e o que os clientes devem esperar."
          value={valores.mensagem}
        />
        <p className="text-xs text-muted-foreground">Aparece na página pública de status.</p>
        <FieldError id={`${id('mensagem')}-erro`} message={erroDo('mensagem')} />
      </div>

      <DialogFooter>
        <DialogClose render={<Button disabled={enviando} type="button" variant="outline" />}>
          Cancelar
        </DialogClose>
        <Button disabled={enviando} type="submit">
          {enviando ? 'Publicando…' : manutencao ? 'Agendar manutenção' : 'Abrir incidente'}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/** @param {{ open: boolean, onOpenChange: (open: boolean) => void, adminApi: object, onCriado: () => void }} props */
export function NovoIncidenteDialog({ open, onOpenChange, adminApi, onCriado }) {
  return (
    <DialogoComRascunho onClose={() => onOpenChange(false)} open={open}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Novo incidente ou manutenção</DialogTitle>
          <DialogDescription>
            Publicado na hora na página pública de status e no feed Atom.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <FormIncidente
            adminApi={adminApi}
            onCriado={() => {
              onOpenChange(false);
              onCriado();
            }}
          />
        )}
      </DialogContent>
    </DialogoComRascunho>
  );
}
