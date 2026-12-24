/**
 * @file Criar ou editar uma regra de campo. Na edição o tipo não muda (o back não aceita); a
 * regra do sistema não chega aqui (só liga/desliga na lista).
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { CampoForm } from '@/components/campo-form';
import { Surge } from '@/components/motion/surge';
import { SelectSimples } from '@/components/select-simples';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getFieldError } from '@/services/api';

import {
  CATEGORIAS_STATUS,
  ROTULOS_CATEGORIA,
  ROTULOS_TIPO_REGRA,
  TIPOS_REGRA,
} from '../../constants';
import { useCriarRegra, useEditarRegra } from '../../hooks/use-regras';
import { fraseDoForm, payloadDaRegra, validarRegra, valoresDaRegra } from '../../lib/regras';
import { CondicaoDeCampo } from '../condicao-de-campo';

const CAMPOS_DO_SERVIDOR = [
  'campoId',
  'condicao',
  'condicao.campoId',
  'condicao.operador',
  'condicao.valor',
  'efeito',
];
const CATEGORIAS = Object.values(CATEGORIAS_STATUS);
const FINAIS = [CATEGORIAS_STATUS.GANHO, CATEGORIAS_STATUS.PERDIDO];

/** Grupo de checkboxes `{ valor, rotulo }` que edita uma lista de valores. */
function Marcaveis({ id, itens, marcados, onChange }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {itens.map((item) => {
        const itemId = `${id}-${item.valor}`;

        return (
          <label className="flex items-center gap-2 text-sm" htmlFor={itemId} key={item.valor}>
            <Checkbox
              checked={marcados.includes(item.valor)}
              id={itemId}
              onCheckedChange={(marcado) =>
                onChange(
                  marcado
                    ? [...marcados, item.valor]
                    : marcados.filter((atual) => atual !== item.valor),
                )
              }
            />
            {item.rotulo}
          </label>
        );
      })}
    </div>
  );
}

function CondicaoPorStatus({ valores, statusDoTenant, erro, onChange }) {
  return (
    <CampoForm comoGrupo erro={erro} id="regra-status" label="Para entrar em" obrigatorio>
      {() => (
        <div className="grid gap-3">
          <Marcaveis
            id="regra-status"
            itens={statusDoTenant}
            marcados={valores.status}
            onChange={(status) => onChange({ status })}
          />
          <p className="text-xs text-muted-foreground">Ou em qualquer etapa de:</p>
          <Marcaveis
            id="regra-categoria"
            itens={CATEGORIAS.map((valor) => ({ valor, rotulo: ROTULOS_CATEGORIA[valor] }))}
            marcados={valores.categorias}
            onChange={(categorias) => onChange({ categorias })}
          />
        </div>
      )}
    </CampoForm>
  );
}

/** A condição da regra condicional: de outro campo que não o afetado. */
function CondicaoDaRegra({ valores, campos, erroDe, onChange }) {
  return (
    <fieldset className="grid gap-3">
      <legend className="sr-only">Condição</legend>
      <CondicaoDeCampo
        campos={campos.filter((atual) => atual.id !== valores.campoId)}
        condicao={valores.condicao}
        erros={{
          campo: erroDe('condicao.campoId'),
          operador: erroDe('condicao.operador'),
          valor: erroDe('condicao.valor'),
        }}
        idBase="regra-condicao"
        onChange={(condicao) => onChange({ condicao })}
      />
    </fieldset>
  );
}

function Efeitos({ valores, erro, onChange }) {
  return (
    <CampoForm comoGrupo erro={erro} id="regra-efeito" label="O que acontece com ele" obrigatorio>
      {() => (
        <div className="grid gap-2">
          <label className="flex items-center gap-2 text-sm" htmlFor="regra-efeito-obrigatorio">
            <Checkbox
              checked={valores.obrigatorio}
              id="regra-efeito-obrigatorio"
              onCheckedChange={(marcado) => onChange({ obrigatorio: Boolean(marcado) })}
            />
            Fica obrigatório
          </label>
          <label className="flex items-center gap-2 text-sm" htmlFor="regra-efeito-visivel">
            <Checkbox
              checked={valores.visivel}
              id="regra-efeito-visivel"
              onCheckedChange={(marcado) => onChange({ visivel: Boolean(marcado) })}
            />
            Só aparece quando a condição vale
          </label>
        </div>
      )}
    </CampoForm>
  );
}

/** Montado só com o dialog aberto: cada abertura parte da regra atual. */
function FormRegra({ regra, campos, onSalvo }) {
  const editando = Boolean(regra);
  const [iniciais] = useState(() => valoresDaRegra(regra, campos));
  const [valores, setValores] = useState(iniciais);
  const [errosCliente, setErrosCliente] = useState({});
  const criar = useCriarRegra();
  const editar = useEditarRegra();
  const mutacao = editando ? editar : criar;

  const porEtapa = valores.kind === TIPOS_REGRA.POR_STATUS;
  const comId = campos.filter((campo) => campo.id);
  const doStatus = comId.find((campo) => campo.chave === 'status');
  // Ganho e Perdido já se escolhem pela categoria: a etapa final só aparece se a regra a guardava
  // ao abrir, e continua na lista ao ser desmarcada.
  const statusDoTenant = (doStatus?.opcoesLista ?? [])
    .filter((opcao) => !FINAIS.includes(opcao.category) || iniciais.status.includes(opcao.key))
    .map((opcao) => ({ valor: opcao.key, rotulo: opcao.label }));
  const opcoesAlvo = comId
    .filter((campo) => (porEtapa ? campo !== doStatus : campo.id !== valores.condicao.campoId))
    .map((campo) => ({ valor: campo.id, rotulo: campo.label }));

  const frase = fraseDoForm(valores, comId);

  const erroDe = (campo) =>
    errosCliente[campo] ?? (mutacao.error ? getFieldError(mutacao.error, campo) : null);
  const erroSemCampo =
    mutacao.error && !CAMPOS_DO_SERVIDOR.some((campo) => getFieldError(mutacao.error, campo));

  function alterar(parcial) {
    setValores((atuais) => ({ ...atuais, ...parcial }));
    setErrosCliente({});

    if (mutacao.error) {
      mutacao.reset();
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    const erros = validarRegra(valores, comId);

    if (Object.keys(erros).length > 0) {
      setErrosCliente(erros);

      return;
    }

    const corpo = payloadDaRegra(valores, comId, regra);

    if (!corpo) {
      onSalvo(null);

      return;
    }

    if (editando) {
      editar.mutate(
        { id: regra.id, parcial: corpo },
        { onSuccess: () => onSalvo('Regra atualizada.') },
      );
    } else {
      criar.mutate(corpo, { onSuccess: () => onSalvo('Regra criada.') });
    }
  }

  const corpo = (
    <div className="flex flex-col gap-4">
      {/* Um bloco fecha enquanto o outro abre: a altura do diálogo acompanha a troca de tipo. */}
      <Surge visivel={porEtapa}>
        <CondicaoPorStatus
          erro={erroDe('condicao')}
          onChange={alterar}
          statusDoTenant={statusDoTenant}
          valores={valores}
        />
      </Surge>
      <Surge visivel={!porEtapa}>
        <CondicaoDaRegra campos={comId} erroDe={erroDe} onChange={alterar} valores={valores} />
      </Surge>

      <CampoForm
        erro={erroDe('campoId')}
        id="regra-campo"
        label={porEtapa ? 'Exigir o campo' : 'Então o campo'}
        obrigatorio
      >
        {(controle) => (
          <SelectSimples
            {...controle}
            onChange={(campoId) => alterar({ campoId })}
            opcoes={opcoesAlvo}
            value={valores.campoId}
          />
        )}
      </CampoForm>

      <Surge visivel={!porEtapa}>
        <Efeitos erro={erroDe('efeito')} onChange={alterar} valores={valores} />
      </Surge>
      <Surge visivel={Boolean(frase)}>
        <p className="rounded-lg border border-border bg-surface px-3 py-2 text-sm wrap-anywhere">
          {frase}.
        </p>
      </Surge>
    </div>
  );

  return (
    <Form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
      {editando ? (
        corpo
      ) : (
        // Na criação, o tipo é uma aba; o painel é o resto do form.
        <Tabs
          onValueChange={(kind) => {
            setErrosCliente({});
            mutacao.reset();
            setValores({ ...valoresDaRegra(null, comId, kind), campoId: valores.campoId });
          }}
          value={valores.kind}
        >
          <TabsList aria-label="Tipo da regra" className="mb-2" variant="line">
            {Object.values(TIPOS_REGRA).map((kind) => (
              <TabsTrigger key={kind} value={kind}>
                {ROTULOS_TIPO_REGRA[kind]}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value={valores.kind}>{corpo}</TabsContent>
        </Tabs>
      )}

      <Surge visivel={Boolean(erroSemCampo)}>
        <ApiErrorAlert
          error={mutacao.error}
          id="regra-erro"
          title="Não foi possível salvar a regra"
        />
      </Surge>

      <DialogFooter>
        <DialogClose
          render={<Button disabled={mutacao.isPending} type="button" variant="outline" />}
        >
          Cancelar
        </DialogClose>
        <Button
          aria-busy={mutacao.isPending}
          disabled={mutacao.isPending}
          type="submit"
          loading={mutacao.isPending}
          loadingText="Salvando…"
        >
          {editando ? 'Salvar alterações' : 'Criar regra'}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * Criar ou editar uma regra de campo. Na edição o tipo não muda (o back
 * não aceita); a regra do sistema não chega aqui (só liga/desliga na lista).
 *
 * @param {{
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   regra?: import('../../lib/regras').Regra | null,
 *   campos: import('../../types').Campo[],
 *   onSalvo: (aviso: string | null) => void,
 * }} props `onSalvo(null)` = nada mudou
 */
export function RegraDialog({ open, onOpenChange, regra, campos, onSalvo }) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{regra ? 'Editar regra' : 'Nova regra'}</DialogTitle>
          <DialogDescription>
            {regra
              ? ROTULOS_TIPO_REGRA[regra.kind]
              : 'Quando um campo fica obrigatório ou aparece no formulário do lead.'}
          </DialogDescription>
        </DialogHeader>
        <FormRegra
          campos={campos}
          key={regra?.id ?? 'nova'}
          onSalvo={(aviso) => {
            onOpenChange(false);
            onSalvo(aviso);
          }}
          regra={regra}
        />
      </DialogContent>
    </Dialog>
  );
}
