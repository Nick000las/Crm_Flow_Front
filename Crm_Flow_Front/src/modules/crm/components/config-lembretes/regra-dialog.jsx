/**
 * @file Criar ou editar uma regra de lembrete (Negócio M6.2 e M6.3): canal, tipo de tarefa,
 * antecedência, os campos do canal e ativo. E-mail: assunto e texto com variáveis. WhatsApp:
 * template aprovado e o mapeamento das variáveis dele. O canal não muda na edição.
 */
import { useState } from 'react';
import { Sparkles } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { DialogoComRascunho } from '@/components/dialogo-com-rascunho';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useRascunhoDoDialogo } from '@/hooks/use-rascunho-do-dialogo';
import { semChave } from '@/lib/objetos';
import { getFieldError } from '@/services/api';

import { useCriarRegraLembrete, useEditarRegraLembrete } from '../../hooks/use-lembretes';
import { opcoesDeTipo } from '../../lib/atividades';
import {
  ativoPadrao,
  CANAIS_LEMBRETE,
  chaveDaVariavel,
  ehWhatsapp,
  MENSAGENS_LEMBRETE,
  payloadDaRegra,
  podeCriarNoTipo,
  rotuloDoCanal,
  templateDaRegra,
  validarRegra,
  valoresIniciais,
  variaveisDoTemplate,
} from '../../lib/lembretes';
import { CampoForm } from '../campo-form';
import { SelectSimples } from '../select-simples';
import { CamposDoEmail } from './campos-do-email';
import { CamposDoWhatsapp } from './campos-do-whatsapp';

const CAMPOS_DO_SERVIDOR = [
  'canal',
  'tipoAtividade',
  'antecedenciaMinutos',
  'assunto',
  'texto',
  'templateId',
  'variaveis',
  'ativo',
];

const NOME_DO_SUGERIDO = Object.freeze({
  assunto: 'o assunto',
  texto: 'o texto',
  variaveis: 'os valores das variáveis',
});

/** O que o assistente escreveu sozinho, para o DONO revisar. */
function AvisoDeSugestao({ sugeridos }) {
  const nomes = sugeridos.map((campo) => NOME_DO_SUGERIDO[campo] ?? campo);

  if (nomes.length === 0) {
    return null;
  }

  return (
    <Alert icon={Sparkles} variant="info">
      <p>Sugestão do assistente: {nomes.join(', ')}. Revise antes de salvar.</p>
    </Alert>
  );
}

/** Montado só com o dialog aberto: cada abertura parte da regra atual. */
function FormRegra({ regra, sugestao, regras, tipos, opcoes, temEmailResposta, onSalvo }) {
  const editando = Boolean(regra);
  // Tipos com vaga (a regra em edição não conta contra o próprio tipo).
  const opcoesTipo = opcoesDeTipo(tipos, regra?.tipoAtividade).filter((opcao) =>
    podeCriarNoTipo(regras, opcao.valor, regra?.id),
  );
  const antecedencias = opcoes?.antecedencias ?? [];
  const templates = opcoes?.templates ?? [];
  // Sem template que sirva, o WhatsApp não aparece para a regra nova.
  const opcoesCanal = (opcoes?.canais ?? [])
    .filter((canal) => canal.key !== CANAIS_LEMBRETE.WHATSAPP || templates.length > 0)
    .map((canal) => ({ valor: canal.key, rotulo: canal.label }));
  // O template proposto pelo assistente vale no lugar do que a regra tem.
  const partida = sugestao ? { ...regra, ...sugestao.dados } : regra;
  const templateSumiu = ehWhatsapp(partida) && !templateDaRegra(partida, templates);
  const [valores, setValores] = useState(() =>
    valoresIniciais(regra, sugestao, {
      tipo: opcoesTipo[0]?.valor ?? '',
      antecedencia: antecedencias[0]?.minutos ?? null,
      templates,
      temEmailResposta,
    }),
  );
  const [errosCliente, setErrosCliente] = useState({});
  const criar = useCriarRegraLembrete();
  const editar = useEditarRegraLembrete();
  const mutacao = editando ? editar : criar;
  const whatsapp = ehWhatsapp(valores);
  const template = whatsapp ? templateDaRegra(valores, templates) : null;

  const erroDoServidor = (campo) => {
    const erro = mutacao.error ? getFieldError(mutacao.error, campo) : null;

    return campo === 'ativo' && erro && !whatsapp ? MENSAGENS_LEMBRETE.SEM_EMAIL_RESPOSTA : erro;
  };
  const erroDe = (campo) => errosCliente[campo] ?? erroDoServidor(campo);
  const erroSemCampo =
    mutacao.error && !CAMPOS_DO_SERVIDOR.some((campo) => getFieldError(mutacao.error, campo));

  useRascunhoDoDialogo(valores, mutacao.isPending);

  function mudar(parcial, camposLimpos) {
    setValores((atuais) => ({ ...atuais, ...parcial }));

    setErrosCliente((atuais) =>
      camposLimpos.reduce((erros, campo) => semChave(erros, campo), atuais),
    );

    if (mutacao.error) {
      mutacao.reset();
    }
  }

  const alterar = (campo, valor) => mudar({ [campo]: valor }, [campo]);

  function alterarCanal(canal) {
    setErrosCliente({});
    mudar({ canal, ativo: ativoPadrao(canal, temEmailResposta) }, []);
  }

  function alterarTemplate(templateId) {
    const novo = templateDaRegra({ templateId }, templates);

    setErrosCliente({});
    mudar({ templateId, variaveis: variaveisDoTemplate(valores.variaveis, novo) }, []);
  }

  function alterarVariavel(posicao, valor) {
    const variaveis = { ...valores.variaveis, [String(posicao)]: valor };

    mudar({ variaveis: variaveisDoTemplate(variaveis, template) }, [
      chaveDaVariavel(posicao),
      'variaveis',
    ]);
  }

  function handleSubmit(event) {
    event.preventDefault();

    const erros = validarRegra(valores, template);
    const primeiro = Object.keys(erros)[0];

    if (primeiro) {
      setErrosCliente(erros);

      document
        .getElementById(
          primeiro.startsWith('variaveis.')
            ? `regra-variavel-${primeiro.slice('variaveis.'.length)}`
            : `regra-${primeiro}`,
        )
        ?.focus();

      return;
    }

    const mudancas = payloadDaRegra(valores, regra);

    if (!mudancas) {
      onSalvo(null);

      return;
    }

    const corpo = sugestao ? { ...mudancas, textoOriginal: sugestao.textoOriginal } : mudancas;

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

  return (
    <Form className="grid gap-4" noValidate onSubmit={handleSubmit}>
      {sugestao && <AvisoDeSugestao sugeridos={sugestao.sugeridos} />}
      {editando ? (
        <p className="text-sm text-muted-foreground">
          Canal:{' '}
          <span className="font-medium text-foreground">
            {rotuloDoCanal(opcoes?.canais, valores.canal)}
          </span>
        </p>
      ) : (
        <CampoForm
          ajuda={templates.length === 0 ? MENSAGENS_LEMBRETE.SEM_TEMPLATES : null}
          erro={erroDe('canal')}
          id="regra-canal"
          label="Canal"
          obrigatorio
        >
          {(controle) => (
            <SelectSimples
              {...controle}
              onChange={alterarCanal}
              opcoes={opcoesCanal}
              value={valores.canal}
            />
          )}
        </CampoForm>
      )}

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

      {whatsapp ? (
        <CamposDoWhatsapp
          erroDe={erroDe}
          onTemplate={alterarTemplate}
          onVariavel={alterarVariavel}
          template={template}
          templateSumiu={templateSumiu && !valores.templateId}
          templates={templates}
          valores={valores}
          valoresDeVariavel={opcoes?.valoresDeVariavel ?? []}
        />
      ) : (
        <CamposDoEmail
          alterar={alterar}
          erroDe={erroDe}
          valores={valores}
          variaveis={opcoes?.variaveis ?? []}
        />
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
          !whatsapp &&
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
 *   sugestao?: import('../../api/assistente-configuracao.api').Proposta | null,
 *   regras: import('../../api/lembretes.api').RegraLembrete[],
 *   tipos: import('../../lib/opcoes').Opcao[] | undefined,
 *   opcoes: import('../../api/lembretes.api').ConfigLembretes['opcoes'] | undefined,
 *   temEmailResposta: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   onSalvo: (aviso: string | null) => void,
 * }} props `regra`: `undefined` = fechado; `null` = nova; objeto = editando. `sugestao`: a proposta do
 *   assistente a ajustar (M8.2); `regra` continua sendo a original
 */
export function RegraDialog({
  regra,
  sugestao = null,
  regras,
  tipos,
  opcoes,
  temEmailResposta,
  onOpenChange,
  onSalvo,
}) {
  const open = regra !== undefined;

  return (
    <DialogoComRascunho onClose={() => onOpenChange(false)} open={open}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{regra ? 'Editar regra de lembrete' : 'Nova regra de lembrete'}</DialogTitle>
          <DialogDescription>
            {ehWhatsapp(regra)
              ? 'O contato da tarefa recebe este template pelo WhatsApp quando faltar o tempo escolhido. A resposta chega na caixa de entrada do atendimento.'
              : 'O contato da tarefa recebe o lembrete quando faltar o tempo escolhido para a data da tarefa: por e-mail ou, com um template aprovado, pelo WhatsApp.'}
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
            sugestao={sugestao}
            temEmailResposta={temEmailResposta}
            tipos={tipos}
          />
        )}
      </DialogContent>
    </DialogoComRascunho>
  );
}
