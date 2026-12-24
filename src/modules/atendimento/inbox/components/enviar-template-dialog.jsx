/**
 * @file Diálogo de envio de template pelo inbox (S1-F04, INB-12): escolher um aprovado, preencher o
 * que o CRM não preenche, ver a prévia e a categoria (S1-F05) e enviar.
 */
import { useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Alert } from '@/components/ui/alert';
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
import { NativeSelect } from '@/components/ui/native-select';

import { AvisoDeCusto } from '../../templates/components/aviso-de-custo';
import { PreviaDoTemplate } from '../../templates/components/previa-do-template';
import {
  useEnviarTemplateNaConversa,
  usePreviaDoTemplate,
  useTemplatesDaConversa,
} from '../hooks/use-template-inbox';
import {
  botoesComLinkDinamico,
  corpoDoEnvio,
  estaCompleto,
  VALOR_DA_VARIAVEL_MAXIMO,
  valoresDaPrevia,
} from '../lib/template-inbox';
import { TEXTOS_TEMPLATE_INBOX as T } from '../lib/template-inbox-textos';

const FALHOU = 'falhou';

function Campo({ label, value, onChange, readOnly = false, ajuda }) {
  const id = useId();

  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        aria-describedby={ajuda ? `${id}-ajuda` : undefined}
        autoComplete="off"
        id={id}
        maxLength={VALOR_DA_VARIAVEL_MAXIMO}
        onChange={onChange}
        readOnly={readOnly}
        required={!readOnly}
        value={value}
      />
      {ajuda && (
        <p className="text-xs text-muted-foreground" id={`${id}-ajuda`}>
          {ajuda}
        </p>
      )}
    </div>
  );
}

/** Montado a cada template escolhido: os campos começam vazios. */
function DadosDoTemplate({ conversaId, template, onEnviado }) {
  const [valores, setValores] = useState({});
  const [links, setLinks] = useState({});
  const previa = usePreviaDoTemplate(conversaId, template.id);
  const envio = useEnviarTemplateNaConversa(conversaId);
  const dados = { template, previa: previa.data, valores, links };
  const completo = !previa.error && estaCompleto(dados);
  const posicoes = [...new Set(template.variaveis.map(({ posicao }) => posicao))].sort(
    (a, b) => a - b,
  );
  const naoSaiu = envio.data?.envioEstado === FALHOU;

  function enviar(evento) {
    evento.preventDefault();

    if (!completo || envio.isPending) {
      return;
    }

    envio.mutate(
      { templateId: template.id, corpo: corpoDoEnvio(dados) },
      {
        onSuccess: (resposta) => (resposta.envioEstado === FALHOU ? undefined : onEnviado()),
      },
    );
  }

  return (
    <Form className="flex flex-col gap-4" onSubmit={enviar}>
      <AvisoDeCusto categoria={template.categoria} />
      <Recolhivel aberto={previa.isPending} className="-mt-4">
        <div className="pt-4">
          <p className="text-sm text-muted-foreground" role="status">
            {T.conferindo}
          </p>
        </div>
      </Recolhivel>
      <ApiErrorAlert error={previa.error} title={T.erroPrevia} />
      <Recolhivel aberto={Boolean(previa.data && !previa.error)} className="-mt-4">
        <div className="pt-4">
          {previa.data && !previa.error && (
            <div className="grid gap-4">
              {posicoes.map((posicao) =>
                previa.data.pendentes.includes(posicao) ? (
                  <Campo
                    key={posicao}
                    label={T.variavel(posicao)}
                    onChange={(evento) =>
                      setValores((atuais) => ({ ...atuais, [posicao]: evento.target.value }))
                    }
                    value={valores[posicao] ?? ''}
                  />
                ) : (
                  <Campo
                    ajuda={T.preenchidoPeloCrm}
                    key={posicao}
                    label={T.variavel(posicao)}
                    readOnly
                    value={previa.data.valores[posicao] ?? ''}
                  />
                ),
              )}
              {botoesComLinkDinamico(template).map(({ indice, texto }) => (
                <Campo
                  key={indice}
                  label={T.link(texto)}
                  onChange={(evento) =>
                    setLinks((atuais) => ({ ...atuais, [indice]: evento.target.value }))
                  }
                  value={links[indice] ?? ''}
                />
              ))}
              <PreviaDoTemplate campos={[]} valores={valoresDaPrevia(dados)} />
            </div>
          )}
        </div>
      </Recolhivel>
      <ApiErrorAlert error={envio.error} title={T.erroEnvio} />
      {naoSaiu && <Alert variant="destructive">{envio.data.erroMotivo ?? T.naoSaiu}</Alert>}
      <DialogFooter>
        <DialogClose render={<Button disabled={envio.isPending} type="button" variant="outline" />}>
          {T.cancelar}
        </DialogClose>
        <Button
          disabled={!completo}
          loading={envio.isPending}
          loadingText={T.enviando}
          type="submit"
        >
          {T.enviar}
        </Button>
      </DialogFooter>
    </Form>
  );
}

function EscolhaDoTemplate({ conversaId, onEnviado }) {
  const id = useId();
  const [templateId, setTemplateId] = useState('');
  const templates = useTemplatesDaConversa(conversaId);
  const lista = templates.data ?? [];
  const escolhido = lista.find((template) => template.id === templateId);

  if (templates.data && lista.length === 0) {
    return <p className="flow-aparece text-sm text-muted-foreground">{T.semTemplates}</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-1.5">
        <Label htmlFor={id}>{T.campo}</Label>
        <NativeSelect
          disabled={!templates.data}
          id={id}
          onChange={(evento) => setTemplateId(evento.target.value)}
          value={templateId}
        >
          <option value="">{templates.isPending ? T.carregando : T.escolha}</option>
          {lista.map((template) => (
            <option key={template.id} value={template.id}>
              {`${template.nome} (${template.idioma})`}
            </option>
          ))}
        </NativeSelect>
      </div>
      <ApiErrorAlert error={templates.error} title={T.erroLista} />
      <Recolhivel aberto={Boolean(escolhido)} className="-mt-4">
        <div className="pt-4">
          {escolhido && (
            <DadosDoTemplate
              conversaId={conversaId}
              key={escolhido.id}
              onEnviado={onEnviado}
              template={escolhido}
            />
          )}
        </div>
      </Recolhivel>
    </div>
  );
}

/** @param {{ conversaId: string, open: boolean, onOpenChange: (open: boolean) => void }} props */
export function EnviarTemplateDialog({ conversaId, open, onOpenChange }) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{T.titulo}</DialogTitle>
          <DialogDescription>{T.descricao}</DialogDescription>
        </DialogHeader>
        <EscolhaDoTemplate conversaId={conversaId} onEnviado={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
