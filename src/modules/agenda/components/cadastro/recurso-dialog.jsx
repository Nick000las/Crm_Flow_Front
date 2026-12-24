/**
 * @file Criar e editar um recurso da agenda (S3-A01): profissional, sala ou unidade, com nome,
 * unidade (para profissional e sala), endereço e link do mapa (para unidade) e descrição. O tipo
 * só se escolhe ao criar.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Recolhivel } from '@/components/motion/recolhivel';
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
import { Radio } from '@/components/ui/radio';
import { Textarea } from '@/components/ui/textarea';
import { focusFirstInvalidField } from '@/lib/form-validation';
import { CampoForm } from '@/modules/crm/components/campo-form';
import { SelectSimples } from '@/modules/crm/components/select-simples';

import { LIMITES_DO_CADASTRO as L, TIPOS_DE_RECURSO } from '../../constants';
import { useCriarRecurso, useEditarRecurso } from '../../hooks/use-cadastro';
import { corpoDoRecurso, errosDoBack, validarRecurso } from '../../lib/cadastro';
import { TEXTOS_CADASTRO } from '../../lib/cadastro-textos';

const T = TEXTOS_CADASTRO.recursos;
const D = T.dialogo;
const TIPOS = Object.values(TIPOS_DE_RECURSO);

/**
 * @param {{ recurso: object | null, unidades: object[], onConcluido: (aviso: string) => void }} props
 */
function FormDoRecurso({ recurso, unidades, onConcluido }) {
  const criando = !recurso;
  const criar = useCriarRecurso();
  const editar = useEditarRecurso();
  const mutacao = criando ? criar : editar;
  const [valores, setValores] = useState({
    tipo: recurso?.tipo ?? TIPOS_DE_RECURSO.PROFISSIONAL,
    nome: recurso?.nome ?? '',
    descricao: recurso?.descricao ?? '',
    unidadeId: recurso?.unidadeId ?? '',
    endereco: recurso?.endereco ?? '',
    linkDoMapa: recurso?.linkDoMapa ?? '',
  });
  const [erros, setErros] = useState({});
  const errosDoServidor = errosDoBack(mutacao.error);
  const erroDe = (campo) => erros[campo] ?? errosDoServidor[campo];
  const opcoesDeUnidade = unidades
    .filter(
      (unidade) =>
        unidade.id !== recurso?.id && (unidade.ativo || unidade.id === valores.unidadeId),
    )
    .map((unidade) => ({ valor: unidade.id, rotulo: unidade.nome }));
  const mostraUnidade = valores.tipo !== TIPOS_DE_RECURSO.UNIDADE && opcoesDeUnidade.length > 0;

  const mudar = (campo, valor) => {
    setValores((atuais) => ({ ...atuais, [campo]: valor }));
    setErros((atuais) => ({ ...atuais, [campo]: undefined }));
  };

  async function enviar(evento) {
    evento.preventDefault();

    const invalidos = validarRecurso(valores);

    setErros(invalidos);

    if (Object.keys(invalidos).length > 0) {
      focusFirstInvalidField(evento.currentTarget, ['nome', 'endereco', 'linkDoMapa', 'descricao']);

      return;
    }

    const corpo = corpoDoRecurso(valores, { criando });

    try {
      if (criando) {
        await criar.mutateAsync(corpo);
      } else {
        await editar.mutateAsync({ id: recurso.id, corpo });
      }

      onConcluido(criando ? D.sucessoCriado : D.sucessoEditado);
    } catch {
      // O alerta do diálogo mostra o motivo; o cadastro já foi relido.
    }
  }

  return (
    <Form className="flex min-w-0 flex-col gap-4" noValidate onSubmit={enviar}>
      {criando ? (
        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-medium">{D.tipo}</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {TIPOS.map((tipo) => (
              <div className="flex min-h-9 items-center gap-2 pointer-coarse:min-h-11" key={tipo}>
                <Radio
                  checked={valores.tipo === tipo}
                  id={`recurso-tipo-${tipo}`}
                  name="tipo"
                  onChange={() => mudar('tipo', tipo)}
                  value={tipo}
                />
                <Label className="text-sm font-normal" htmlFor={`recurso-tipo-${tipo}`}>
                  {T.tipos[tipo]}
                </Label>
              </div>
            ))}
          </div>
        </fieldset>
      ) : (
        <p className="text-sm text-muted-foreground">
          {D.tipo}: <span className="font-medium text-foreground">{T.tipos[recurso.tipo]}</span>
        </p>
      )}

      <CampoForm erro={erroDe('nome')} id="recurso-nome" label={D.nome} obrigatorio>
        {(controle) => (
          <Input
            {...controle}
            autoComplete="off"
            maxLength={120}
            name="nome"
            onChange={(evento) => mudar('nome', evento.target.value)}
            placeholder={D.nomePlaceholder}
            value={valores.nome}
          />
        )}
      </CampoForm>

      {/* A margem anula o `gap` do formulário, que apareceria de uma vez; o respiro vai dentro. */}
      <Recolhivel aberto={mostraUnidade} className="-mt-4">
        <div className="pt-4">
          <CampoForm
            ajuda={D.unidadeAjuda}
            erro={erroDe('unidadeId')}
            id="recurso-unidade"
            label={D.unidade}
          >
            {(controle) => (
              <SelectSimples
                {...controle}
                onChange={(valor) => mudar('unidadeId', valor)}
                opcoes={opcoesDeUnidade}
                value={valores.unidadeId}
                vazio={D.semUnidade}
              />
            )}
          </CampoForm>
        </div>
      </Recolhivel>

      <Recolhivel aberto={valores.tipo === TIPOS_DE_RECURSO.UNIDADE} className="-mt-4">
        <div className="grid gap-4 pt-4">
          <CampoForm
            ajuda={D.enderecoAjuda}
            erro={erroDe('endereco')}
            id="recurso-endereco"
            label={`${D.endereco} (${TEXTOS_CADASTRO.opcional})`}
          >
            {(controle) => (
              <Input
                {...controle}
                autoComplete="off"
                maxLength={L.ENDERECO_MAXIMO}
                name="endereco"
                onChange={(evento) => mudar('endereco', evento.target.value)}
                value={valores.endereco}
              />
            )}
          </CampoForm>
          <CampoForm
            ajuda={D.linkDoMapaAjuda}
            erro={erroDe('linkDoMapa')}
            id="recurso-mapa"
            label={`${D.linkDoMapa} (${TEXTOS_CADASTRO.opcional})`}
          >
            {(controle) => (
              <Input
                {...controle}
                autoComplete="off"
                inputMode="url"
                maxLength={L.LINK_DO_MAPA_MAXIMO}
                name="linkDoMapa"
                onChange={(evento) => mudar('linkDoMapa', evento.target.value)}
                value={valores.linkDoMapa}
              />
            )}
          </CampoForm>
        </div>
      </Recolhivel>

      <CampoForm
        ajuda={D.descricaoAjuda}
        erro={erroDe('descricao')}
        id="recurso-descricao"
        label={`${D.descricao} (${TEXTOS_CADASTRO.opcional})`}
      >
        {(controle) => (
          <Textarea
            {...controle}
            maxLength={2000}
            name="descricao"
            onChange={(evento) => mudar('descricao', evento.target.value)}
            rows={3}
            value={valores.descricao}
          />
        )}
      </CampoForm>

      <ApiErrorAlert error={mutacao.error} title={D.erro} />

      <DialogFooter>
        <DialogClose
          render={<Button disabled={mutacao.isPending} type="button" variant="outline" />}
        >
          {TEXTOS_CADASTRO.cancelar}
        </DialogClose>
        <Button
          loading={mutacao.isPending}
          loadingText={criando ? D.criando : TEXTOS_CADASTRO.salvando}
          type="submit"
        >
          {criando ? D.criar : TEXTOS_CADASTRO.salvar}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{
 *   aberto: boolean,
 *   recurso: object | null,
 *   unidades: object[],
 *   onAbertoChange: (aberto: boolean) => void,
 *   onConcluido: (aviso: string) => void,
 * }} props  `recurso` nulo = criar
 */
export function RecursoDialog({ aberto, recurso, unidades, onAbertoChange, onConcluido }) {
  return (
    <Dialog onOpenChange={onAbertoChange} open={aberto}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{recurso ? D.tituloEditar : D.tituloNovo}</DialogTitle>
          <DialogDescription>
            {!recurso
              ? D.descricaoNovo
              : unidades.some((unidade) => unidade.id !== recurso.id)
                ? D.descricaoEditar
                : D.descricaoEditarSemUnidade}
          </DialogDescription>
        </DialogHeader>
        {aberto && (
          <FormDoRecurso
            key={recurso?.id ?? 'novo'}
            onConcluido={(aviso) => {
              onAbertoChange(false);
              onConcluido(aviso);
            }}
            recurso={recurso}
            unidades={unidades}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
