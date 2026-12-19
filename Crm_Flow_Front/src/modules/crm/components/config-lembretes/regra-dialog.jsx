/**
 * @file Criar ou editar uma regra de lembrete por e-mail: tipo de tarefa, antecedência, assunto,
 * texto (com botões que inserem as variáveis no cursor) e ativo. O canal é sempre e-mail e não
 * muda na edição.
 */
import { useRef, useState } from 'react';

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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { semChave } from '@/lib/objetos';
import { getFieldError } from '@/services/api';

import { useCriarRegraLembrete, useEditarRegraLembrete } from '../../hooks/use-lembretes';
import { opcoesDeTipo } from '../../lib/atividades';
import {
  inserirVariavel,
  LIMITES_LEMBRETE,
  MENSAGENS_LEMBRETE,
  payloadDaRegra,
  podeCriarNoTipo,
  semQuebraDeLinha,
  validarRegra,
  valoresDaRegra,
} from '../../lib/lembretes';
import { CampoForm } from '../campo-form';
import { SelectSimples } from '../select-simples';

const CAMPOS_DO_SERVIDOR = ['tipoAtividade', 'antecedenciaMinutos', 'assunto', 'texto', 'ativo'];

/** O que a variável vira no e-mail, para a dica do botão. */
const DICA_DA_VARIAVEL = Object.freeze({
  '{nome}': 'Primeiro nome do contato',
  '{data}': 'Data da tarefa, no fuso da empresa',
  '{hora}': 'Hora da tarefa, no fuso da empresa',
  '{empresa_tenant}': 'Nome da sua empresa',
});

/** Montado só com o dialog aberto: cada abertura parte da regra atual. */
function FormRegra({ regra, regras, tipos, opcoes, temEmailResposta, onSalvo }) {
  const editando = Boolean(regra);
  // Tipos com vaga (a regra em edição não conta contra o próprio tipo).
  const opcoesTipo = opcoesDeTipo(tipos, regra?.tipoAtividade).filter((opcao) =>
    podeCriarNoTipo(regras, opcao.valor, regra?.id),
  );
  const antecedencias = opcoes?.antecedencias ?? [];
  const [valores, setValores] = useState(() => ({
    ...valoresDaRegra(regra, {
      tipo: opcoesTipo[0]?.valor ?? '',
      antecedencia: antecedencias[0]?.minutos ?? null,
    }),
    // Sem e-mail para respostas, a regra nova nasce desligada (ligada daria 400).
    ...(!regra && { ativo: temEmailResposta }),
  }));
  const [errosCliente, setErrosCliente] = useState({});
  const assuntoRef = useRef(null);
  const textoRef = useRef(null);
  const ultimoCampoRef = useRef('texto');
  const criar = useCriarRegraLembrete();
  const editar = useEditarRegraLembrete();
  const mutacao = editando ? editar : criar;

  const erroDoServidor = (campo) => {
    const erro = mutacao.error ? getFieldError(mutacao.error, campo) : null;

    return campo === 'ativo' && erro ? MENSAGENS_LEMBRETE.SEM_EMAIL_RESPOSTA : erro;
  };
  const erroDe = (campo) => errosCliente[campo] ?? erroDoServidor(campo);
  const erroSemCampo =
    mutacao.error && !CAMPOS_DO_SERVIDOR.some((campo) => getFieldError(mutacao.error, campo));

  function alterar(campo, valor) {
    setValores((atuais) => ({ ...atuais, [campo]: valor }));
    setErrosCliente((atuais) => semChave(atuais, campo));

    if (mutacao.error) {
      mutacao.reset();
    }
  }

  function inserir(variavel) {
    const campo = ultimoCampoRef.current;
    const elemento = (campo === 'assunto' ? assuntoRef : textoRef).current;
    const { texto, cursor } = inserirVariavel(
      valores[campo],
      elemento?.selectionStart,
      elemento?.selectionEnd,
      variavel,
    );

    alterar(campo, texto);

    // Depois do render com o texto novo: foco de volta e cursor logo após a variável.
    requestAnimationFrame(() => {
      elemento?.focus();
      elemento?.setSelectionRange(cursor, cursor);
    });
  }

  function handleSubmit(event) {
    event.preventDefault();

    const erros = validarRegra(valores);

    if (Object.keys(erros).length > 0) {
      setErrosCliente(erros);
      document.getElementById(`regra-${Object.keys(erros)[0]}`)?.focus();

      return;
    }

    const corpo = payloadDaRegra(valores, regra);

    if (!corpo) {
      onSalvo(null);

      return;
    }

    if (editando) {
      editar.mutate({ id: regra.id, parcial: corpo }, { onSuccess: () => onSalvo('Regra salva.') });

      return;
    }

    criar.mutate(corpo, { onSuccess: () => onSalvo('Regra criada.') });
  }

  if (opcoesTipo.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Todos os tipos de tarefa já têm o máximo de regras, ou não há tipo ativo. Remova uma regra
        ou ative um tipo em Configurações › Listas.
      </p>
    );
  }

  const variaveis = opcoes?.variaveis ?? [];

  return (
    <Form className="grid gap-4" noValidate onSubmit={handleSubmit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoForm
          erro={erroDe('tipoAtividade')}
          id="regra-tipoAtividade"
          label="Tipo de tarefa"
          obrigatorio
        >
          {(controle) => (
            <SelectSimples
              {...controle}
              onChange={(tipo) => alterar('tipoAtividade', tipo)}
              opcoes={opcoesTipo}
              value={valores.tipoAtividade}
            />
          )}
        </CampoForm>

        <CampoForm
          erro={erroDe('antecedenciaMinutos')}
          id="regra-antecedenciaMinutos"
          label="Enviar com antecedência de"
          obrigatorio
        >
          {(controle) => (
            <SelectSimples
              {...controle}
              onChange={(minutos) => alterar('antecedenciaMinutos', Number(minutos))}
              opcoes={antecedencias.map((opcao) => ({
                valor: String(opcao.minutos),
                rotulo: opcao.label,
              }))}
              value={
                valores.antecedenciaMinutos === null ? '' : String(valores.antecedenciaMinutos)
              }
            />
          )}
        </CampoForm>
      </div>

      <CampoForm erro={erroDe('assunto')} id="regra-assunto" label="Assunto" obrigatorio>
        {(controle) => (
          <Input
            {...controle}
            className="w-full"
            maxLength={LIMITES_LEMBRETE.ASSUNTO}
            onChange={(event) => alterar('assunto', semQuebraDeLinha(event.target.value))}
            onFocus={() => {
              ultimoCampoRef.current = 'assunto';
            }}
            placeholder="Ex.: Lembrete da sua reunião em {data}"
            ref={assuntoRef}
            value={valores.assunto}
          />
        )}
      </CampoForm>

      <CampoForm
        ajuda={`${valores.texto.length} de ${LIMITES_LEMBRETE.TEXTO} caracteres`}
        erro={erroDe('texto')}
        id="regra-texto"
        label="Texto do e-mail"
        obrigatorio
      >
        {(controle) => (
          <Textarea
            {...controle}
            className="min-h-32"
            maxLength={LIMITES_LEMBRETE.TEXTO}
            onChange={(event) => alterar('texto', event.target.value)}
            onFocus={() => {
              ultimoCampoRef.current = 'texto';
            }}
            placeholder="Olá, {nome}! Passando para lembrar do nosso compromisso em {data}, às {hora}."
            ref={textoRef}
            value={valores.texto}
          />
        )}
      </CampoForm>

      {variaveis.length > 0 && (
        <div className="grid gap-1.5">
          <p className="text-xs text-muted-foreground" id="regra-variaveis-ajuda">
            Inserir no assunto ou no texto (onde estiver o cursor):
          </p>
          <div
            aria-describedby="regra-variaveis-ajuda"
            className="flex flex-wrap gap-1.5"
            role="group"
          >
            {variaveis.map((variavel) => (
              <Button
                key={variavel}
                // Não tira o foco do campo: a seleção continua onde estava.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => inserir(variavel)}
                size="xs"
                title={DICA_DA_VARIAVEL[variavel]}
                type="button"
                variant="outline"
              >
                <span className="font-mono">{variavel}</span>
                {DICA_DA_VARIAVEL[variavel] && (
                  <span className="sr-only">: {DICA_DA_VARIAVEL[variavel]}</span>
                )}
              </Button>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-1.5">
        <div className="flex items-center gap-2">
          <Switch
            aria-describedby={erroDe('ativo') ? 'regra-ativo-erro' : undefined}
            checked={valores.ativo}
            id="regra-ativo"
            onCheckedChange={(ligado) => alterar('ativo', ligado)}
          />
          <Label htmlFor="regra-ativo">Ativa</Label>
        </div>
        {erroDe('ativo') ? (
          <p className="text-xs text-destructive" id="regra-ativo-erro">
            {erroDe('ativo')}
          </p>
        ) : (
          !temEmailResposta && (
            <p className="text-xs text-muted-foreground">
              {MENSAGENS_LEMBRETE.SEM_EMAIL_RESPOSTA}: a regra fica salva, desligada.
            </p>
          )
        )}
      </div>

      {erroSemCampo && (
        <ApiErrorAlert error={mutacao.error} id="regra-erro" title="Não foi possível salvar" />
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
          {editando ? 'Salvar alterações' : 'Criar regra'}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{
 *   regra: import('../../api/lembretes.api').RegraLembrete | null | undefined,
 *   regras: import('../../api/lembretes.api').RegraLembrete[],
 *   tipos: import('../../lib/opcoes').Opcao[] | undefined,
 *   opcoes: import('../../api/lembretes.api').ConfigLembretes['opcoes'] | undefined,
 *   temEmailResposta: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   onSalvo: (aviso: string | null) => void,
 * }} props `regra`: `undefined` = fechado; `null` = nova; objeto = editando
 */
export function RegraDialog({
  regra,
  regras,
  tipos,
  opcoes,
  temEmailResposta,
  onOpenChange,
  onSalvo,
}) {
  const open = regra !== undefined;

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{regra ? 'Editar regra de lembrete' : 'Nova regra de lembrete'}</DialogTitle>
          <DialogDescription>
            O contato da tarefa recebe este e-mail quando faltar o tempo escolhido para a data da
            tarefa.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <FormRegra
            key={regra?.id ?? 'nova'}
            onSalvo={(aviso) => {
              onOpenChange(false);
              onSalvo(aviso);
            }}
            opcoes={opcoes}
            regra={regra}
            regras={regras}
            temEmailResposta={temEmailResposta}
            tipos={tipos}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
