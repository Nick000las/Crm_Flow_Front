/**
 * @file Criar e editar um serviço da agenda (S3-A01): nome, duração, intervalo depois do
 * atendimento, instruções de preparo e quais recursos o atendem. Criar é em dois passos no back (o serviço e a lista de
 * quem atende); se o segundo falhar, o diálogo vira edição do serviço já criado e salvar de novo
 * não duplica nada.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { TextoCortado } from '@/components/texto-cortado';
import { Alert } from '@/components/ui/alert';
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
import { Textarea } from '@/components/ui/textarea';
import { focusFirstInvalidField } from '@/lib/form-validation';
import { CampoForm } from '@/modules/crm/components/campo-form';

import { LIMITES_DO_CADASTRO as L } from '../../constants';
import {
  useCriarServico,
  useDefinirRecursosDoServico,
  useEditarServico,
} from '../../hooks/use-cadastro';
import {
  alternarId,
  corpoDoServico,
  errosDoBack,
  mesmosIds,
  validarServico,
} from '../../lib/cadastro';
import { TEXTOS_CADASTRO } from '../../lib/cadastro-textos';

const T = TEXTOS_CADASTRO.servicos;
const D = T.dialogo;

/**
 * @param {{ servico: object | null, recursos: object[], onConcluido: (aviso: string) => void }} props
 */
function FormDoServico({ servico, recursos, onConcluido }) {
  const criar = useCriarServico();
  const editar = useEditarServico();
  const definirRecursos = useDefinirRecursosDoServico();
  const [idCriado, setIdCriado] = useState(null);
  const idAtual = servico?.id ?? idCriado;
  const criando = !idAtual;
  const [valores, setValores] = useState({
    nome: servico?.nome ?? '',
    descricao: servico?.descricao ?? '',
    instrucoesDePreparo: servico?.instrucoesDePreparo ?? '',
    duracao: servico ? String(servico.duracaoMinutos) : '',
    intervalo: servico ? String(servico.intervaloMinutos) : '0',
  });
  const [recursoIds, setRecursoIds] = useState(servico?.recursoIds ?? []);
  const [erros, setErros] = useState({});
  const [falhaNosRecursos, setFalhaNosRecursos] = useState(false);
  const pendente = criar.isPending || editar.isPending || definirRecursos.isPending;
  const erroDoBack = criar.error ?? editar.error ?? definirRecursos.error;
  const errosDoServidor = errosDoBack(erroDoBack);
  const erroDe = (campo) => erros[campo] ?? errosDoServidor[campo];

  const mudar = (campo, valor) => {
    setValores((atuais) => ({ ...atuais, [campo]: valor }));
    setErros((atuais) => ({ ...atuais, [campo]: undefined }));
  };

  async function enviar(evento) {
    evento.preventDefault();

    const invalidos = validarServico(valores);

    setErros(invalidos);

    if (Object.keys(invalidos).length > 0) {
      focusFirstInvalidField(evento.currentTarget, [
        'nome',
        'duracao',
        'intervalo',
        'descricao',
        'instrucoesDePreparo',
      ]);

      return;
    }

    const corpo = corpoDoServico(valores);
    const eraNovo = criando;
    let id = idAtual;

    setFalhaNosRecursos(false);

    try {
      if (eraNovo) {
        const criado = await criar.mutateAsync({ ...corpo, ativo: true });

        id = criado.id;
        setIdCriado(id);
      } else {
        await editar.mutateAsync({ id, corpo });
      }
    } catch {
      return;
    }

    try {
      if (!mesmosIds(recursoIds, servico?.recursoIds ?? []) || eraNovo) {
        if (recursoIds.length > 0 || !eraNovo) {
          await definirRecursos.mutateAsync({ id, recursoIds });
        }
      }

      onConcluido(eraNovo ? D.sucessoCriado : D.sucessoEditado);
    } catch {
      setFalhaNosRecursos(true);
    }
  }

  return (
    <Form className="grid min-w-0 gap-4" noValidate onSubmit={enviar}>
      <CampoForm erro={erroDe('nome')} id="servico-nome" label={D.nome} obrigatorio>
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

      <div className="grid gap-4 items-start sm:grid-cols-2 sm:[&>*>label]:min-h-7 sm:[&>*>label]:items-end">
        <CampoForm
          ajuda={D.duracaoAjuda}
          erro={erroDe('duracao') ?? errosDoServidor.duracaoMinutos}
          id="servico-duracao"
          label={D.duracao}
          obrigatorio
        >
          {(controle) => (
            <Input
              {...controle}
              inputMode="numeric"
              name="duracao"
              onChange={(evento) => mudar('duracao', evento.target.value)}
              value={valores.duracao}
            />
          )}
        </CampoForm>
        <CampoForm
          ajuda={D.intervaloAjuda}
          erro={erroDe('intervalo') ?? errosDoServidor.intervaloMinutos}
          id="servico-intervalo"
          label={D.intervalo}
        >
          {(controle) => (
            <Input
              {...controle}
              inputMode="numeric"
              name="intervalo"
              onChange={(evento) => mudar('intervalo', evento.target.value)}
              value={valores.intervalo}
            />
          )}
        </CampoForm>
      </div>

      <CampoForm
        erro={erroDe('descricao')}
        id="servico-descricao"
        label={`${D.descricaoCampo} (${TEXTOS_CADASTRO.opcional})`}
      >
        {(controle) => (
          <Textarea
            {...controle}
            maxLength={2000}
            name="descricao"
            onChange={(evento) => mudar('descricao', evento.target.value)}
            rows={2}
            value={valores.descricao}
          />
        )}
      </CampoForm>

      <CampoForm
        ajuda={D.preparoAjuda}
        erro={erroDe('instrucoesDePreparo')}
        id="servico-preparo"
        label={`${D.preparo} (${TEXTOS_CADASTRO.opcional})`}
      >
        {(controle) => (
          <Textarea
            {...controle}
            maxLength={L.INSTRUCOES_DE_PREPARO_MAXIMAS}
            name="instrucoesDePreparo"
            onChange={(evento) => mudar('instrucoesDePreparo', evento.target.value)}
            rows={3}
            value={valores.instrucoesDePreparo}
          />
        )}
      </CampoForm>

      <CampoForm
        ajuda={recursos.length > 0 ? D.quemAtendeAjuda : D.semRecursos}
        comoGrupo
        erro={errosDoServidor.recursoIds}
        id="servico-recursos"
        label={D.quemAtende}
      >
        {() => (
          <ul className="grid-cols-1 grid max-h-48 gap-1 overflow-y-auto rounded-lg border border-border p-1.5">
            {recursos.map((recurso) => (
              <li key={recurso.id}>
                <Label
                  className="min-h-9 cursor-pointer gap-2.5 rounded-md px-2 py-1 font-normal hover:bg-accent pointer-coarse:min-h-11"
                  htmlFor={`servico-recurso-${recurso.id}`}
                >
                  <Checkbox
                    checked={recursoIds.includes(recurso.id)}
                    id={`servico-recurso-${recurso.id}`}
                    onCheckedChange={(marcado) =>
                      setRecursoIds((atuais) => alternarId(atuais, recurso.id, marcado))
                    }
                  />
                  <TextoCortado className="min-w-0 truncate">
                    {recurso.nome}
                    <span className="text-muted-foreground">
                      {' '}
                      · {TEXTOS_CADASTRO.recursos.tipos[recurso.tipo]}
                      {recurso.ativo ? '' : ` · ${TEXTOS_CADASTRO.inativo}`}
                    </span>
                  </TextoCortado>
                </Label>
              </li>
            ))}
          </ul>
        )}
      </CampoForm>

      {falhaNosRecursos && (
        <Alert variant="warning">
          <p className="text-foreground" role="alert">
            {D.criadoMasSemRecursos}
          </p>
        </Alert>
      )}
      <ApiErrorAlert error={erroDoBack} title={D.erro} />

      <DialogFooter>
        <DialogClose render={<Button disabled={pendente} type="button" variant="outline" />}>
          {TEXTOS_CADASTRO.cancelar}
        </DialogClose>
        <Button
          loading={pendente}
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
 *   servico: object | null,
 *   recursos: object[],
 *   onAbertoChange: (aberto: boolean) => void,
 *   onConcluido: (aviso: string) => void,
 * }} props  `servico` nulo = criar
 */
export function ServicoDialog({ aberto, servico, recursos, onAbertoChange, onConcluido }) {
  return (
    <Dialog onOpenChange={onAbertoChange} open={aberto}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{servico ? D.tituloEditar : D.tituloNovo}</DialogTitle>
          <DialogDescription>{D.descricao}</DialogDescription>
        </DialogHeader>
        {aberto && (
          <FormDoServico
            key={servico?.id ?? 'novo'}
            onConcluido={(aviso) => {
              onAbertoChange(false);
              onConcluido(aviso);
            }}
            recursos={recursos}
            servico={servico}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
