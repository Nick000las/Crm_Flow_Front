/**
 * @file Criar ou editar um alerta da equipe (Negócio M8.3). Os campos saem do tipo que o back
 * descreve: tempo só quando o tipo tem, destinatário só entre os que ele aceita. O tipo não muda
 * na edição.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { DialogoComRascunho } from '@/components/dialogo-com-rascunho';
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
import { Switch } from '@/components/ui/switch';
import { useRascunhoDoDialogo } from '@/hooks/use-rascunho-do-dialogo';
import { semChave } from '@/lib/objetos';
import { CampoForm } from '@/modules/crm/components/campo-form';
import { SelectSimples } from '@/modules/crm/components/select-simples';
import { getFieldError } from '@/services/api';

import { useCriarAlerta, useEditarAlerta } from '../hooks/use-alertas';
import {
  CANAIS,
  corpoDoAlerta,
  PRIORIDADES,
  rotuloDoDestinatario,
  validarAlerta,
  valoresDoTipo,
  valoresIniciais,
} from '../lib/alertas';

const CAMPOS_DO_SERVIDOR = ['tipo', 'tempo', 'prioridade', 'canais', 'destinatario'];
const MODO_PRIORIDADE = 'prioridade';
const MODO_ESCOLHER = 'escolher';
const OPCOES_DE_MODO = [
  { valor: MODO_PRIORIDADE, rotulo: 'Seguir a prioridade' },
  { valor: MODO_ESCOLHER, rotulo: 'Escolher os meios' },
];

/** Montado só com o dialog aberto: cada abertura parte do alerta atual. */
function FormAlerta({ alerta, sugestao, tipos, onSalvo }) {
  const [valores, setValores] = useState(() => valoresIniciais(alerta, sugestao, tipos));
  const [errosCliente, setErrosCliente] = useState({});
  const criar = useCriarAlerta();
  const editar = useEditarAlerta();
  const mutacao = alerta ? editar : criar;
  const tipo = tipos.find((item) => item.tipo === valores.tipo);
  const prioridade = PRIORIDADES.find((item) => item.valor === valores.prioridade);

  const erroDe = (campo) =>
    errosCliente[campo] ?? (mutacao.error ? getFieldError(mutacao.error, campo) : null);
  const erroSemCampo =
    mutacao.error && !CAMPOS_DO_SERVIDOR.some((campo) => getFieldError(mutacao.error, campo));

  useRascunhoDoDialogo(valores, mutacao.isPending);

  function alterar(campo, valor) {
    setValores((atuais) => ({ ...atuais, [campo]: valor }));
    setErrosCliente((atuais) => semChave(atuais, campo));

    if (mutacao.error) {
      mutacao.reset();
    }
  }

  function alterarTipo(nome) {
    setValores(valoresDoTipo(tipos.find((item) => item.tipo === nome)));
    setErrosCliente({});
    mutacao.reset();
  }

  function alternarCanal(canal, ligado) {
    alterar(
      'canais',
      CANAIS.map(({ valor }) => valor).filter((valor) =>
        valor === canal ? ligado : valores.canais.includes(valor),
      ),
    );
  }

  function handleSubmit(event) {
    event.preventDefault();

    const erros = validarAlerta(valores, tipo);

    if (Object.keys(erros).length > 0) {
      setErrosCliente(erros);

      document
        .getElementById(erros.tempo ? 'alerta-tempo' : `alerta-canal-${CANAIS[0].valor}`)
        ?.focus();

      return;
    }

    const mudancas = corpoDoAlerta(valores, tipo, alerta);

    if (!mudancas) {
      onSalvo(null);

      return;
    }

    const corpo = sugestao ? { ...mudancas, textoOriginal: sugestao.textoOriginal } : mudancas;

    if (alerta) {
      editar.mutate(
        { id: alerta.id, parcial: corpo },
        { onSuccess: () => onSalvo('Alerta salvo.') },
      );

      return;
    }

    criar.mutate(corpo, { onSuccess: () => onSalvo('Alerta criado.') });
  }

  return (
    <Form className="grid gap-4" noValidate onSubmit={handleSubmit}>
      {alerta ? (
        <p className="text-sm text-muted-foreground">
          Alerta: <span className="font-medium text-foreground">{tipo.titulo}</span>
        </p>
      ) : (
        <CampoForm erro={erroDe('tipo')} id="alerta-tipo" label="Avisar sobre" obrigatorio>
          {(controle) => (
            <SelectSimples
              {...controle}
              onChange={alterarTipo}
              opcoes={tipos.map((item) => ({ valor: item.tipo, rotulo: item.titulo }))}
              value={valores.tipo}
            />
          )}
        </CampoForm>
      )}

      {tipo.tempo && (
        <CampoForm
          ajuda={`De ${tipo.tempo.minimo} a ${tipo.tempo.maximo} ${tipo.unidade}.`}
          erro={erroDe('tempo')}
          id="alerta-tempo"
          label={`Tempo (em ${tipo.unidade})`}
          obrigatorio
        >
          {(controle) => (
            <Input
              {...controle}
              autoComplete="off"
              className="w-32"
              inputMode="numeric"
              onChange={(event) => alterar('tempo', event.target.value)}
              value={valores.tempo}
            />
          )}
        </CampoForm>
      )}

      <CampoForm
        ajuda={prioridade && `Por padrão, avisa por: ${prioridade.saida}.`}
        erro={erroDe('prioridade')}
        id="alerta-prioridade"
        label="Prioridade"
        obrigatorio
      >
        {(controle) => (
          <SelectSimples
            {...controle}
            onChange={(valor) => alterar('prioridade', valor)}
            opcoes={PRIORIDADES.map(({ valor, rotulo }) => ({ valor, rotulo }))}
            value={valores.prioridade}
          />
        )}
      </CampoForm>

      <CampoForm
        erro={valores.canais ? null : erroDe('canais')}
        id="alerta-modo"
        label="Por onde avisar"
      >
        {(controle) => (
          <SelectSimples
            {...controle}
            onChange={(modo) =>
              alterar(
                'canais',
                // Sem escolha anterior, começa vazio: a pessoa marca o que quer.
                modo === MODO_ESCOLHER ? (alerta?.canaisEscolhidos ?? []) : null,
              )
            }
            opcoes={OPCOES_DE_MODO}
            value={valores.canais ? MODO_ESCOLHER : MODO_PRIORIDADE}
          />
        )}
      </CampoForm>

      {valores.canais && (
        <CampoForm comoGrupo erro={erroDe('canais')} id="alerta-canais" label="Meios de aviso">
          {() => (
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {CANAIS.map(({ valor, rotulo }) => (
                <label
                  className="flex cursor-pointer items-center gap-2 text-sm"
                  htmlFor={`alerta-canal-${valor}`}
                  key={valor}
                >
                  <Checkbox
                    checked={valores.canais.includes(valor)}
                    id={`alerta-canal-${valor}`}
                    onCheckedChange={(ligado) => alternarCanal(valor, Boolean(ligado))}
                  />
                  {rotulo}
                </label>
              ))}
            </div>
          )}
        </CampoForm>
      )}

      {tipo.destinatarios.length > 1 ? (
        <CampoForm
          erro={erroDe('destinatario')}
          id="alerta-destinatario"
          label="Quem recebe"
          obrigatorio
        >
          {(controle) => (
            <SelectSimples
              {...controle}
              onChange={(valor) => alterar('destinatario', valor)}
              opcoes={tipo.destinatarios.map((valor) => ({
                valor,
                rotulo: rotuloDoDestinatario(valor),
              }))}
              value={valores.destinatario}
            />
          )}
        </CampoForm>
      ) : (
        <p className="text-sm text-muted-foreground">
          Quem recebe:{' '}
          <span className="font-medium text-foreground">
            {rotuloDoDestinatario(valores.destinatario)}
          </span>
        </p>
      )}

      <div className="flex items-center gap-2">
        <Switch
          checked={valores.ativo}
          id="alerta-ativo"
          onCheckedChange={(ligado) => alterar('ativo', ligado)}
        />
        <Label htmlFor="alerta-ativo">Ligado</Label>
      </div>

      {erroSemCampo && (
        <ApiErrorAlert error={mutacao.error} id="alerta-erro" title="Não foi possível salvar" />
      )}

      <DialogFooter>
        <DialogClose
          render={<Button disabled={mutacao.isPending} type="button" variant="outline" />}
        >
          Cancelar
        </DialogClose>
        <Button
          disabled={mutacao.isPending}
          loading={mutacao.isPending}
          loadingText="Salvando…"
          type="submit"
        >
          {alerta ? 'Salvar alterações' : 'Criar alerta'}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{
 *   alerta: import('../api/alertas.api').Alerta | null | undefined,
 *   sugestao?: import('@/modules/crm/api/assistente-configuracao.api').Proposta | null,
 *   tipos: import('../api/alertas.api').TipoDeAlerta[],
 *   onOpenChange: (open: boolean) => void,
 *   onSalvo: (aviso: string | null) => void,
 * }} props `alerta`: `undefined` = fechado; `null` = novo; objeto = editando. `sugestao`: a proposta
 *   do assistente a ajustar
 */
export function AlertaDialog({ alerta, sugestao = null, tipos, onOpenChange, onSalvo }) {
  const open = alerta !== undefined;

  return (
    <DialogoComRascunho onClose={() => onOpenChange(false)} open={open}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{alerta ? 'Editar alerta' : 'Novo alerta'}</DialogTitle>
          <DialogDescription>
            O aviso vai só para a equipe. Seus clientes não recebem nada.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <FormAlerta
            alerta={alerta}
            key={alerta?.id ?? 'novo'}
            onSalvo={(aviso) => {
              onOpenChange(false);
              onSalvo(aviso);
            }}
            sugestao={sugestao}
            tipos={tipos}
          />
        )}
      </DialogContent>
    </DialogoComRascunho>
  );
}
