/**
 * @file Publicação de versão de documento legal (`POST /admin/documentos-legais`): tipo, texto em
 * Markdown com pré-visualização e vigência (agora ou data e hora de Brasília). Confirma antes,
 * porque a versão publicada não muda e passa a pedir aceite em todas as contas.
 */
import { useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { FieldError } from '@/components/field-error';
import { MarkdownSeguro } from '@/components/markdown-seguro';
import { ModalPresence } from '@/components/motion/modal-presence';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { formatarDataLegal, rotuloDoDocumento } from '@/lib/legal';
import { getFieldError, toApiError } from '@/services/api-error';

import {
  CONTEUDO_MAX,
  documentoParaEnvio,
  mensagemDoConflito,
  proximaVersao,
  TIPOS_DOCUMENTO,
  valoresIniciaisDoDocumento,
} from '../lib/documentos-legais';

const CAMPOS = ['tipo', 'conteudo', 'vigenteDesde'];

/** Quem vai precisar aceitar, pelo tipo: a privacidade é por usuário; os contratos, por DONO. */
function quemVaiAceitar(tipo) {
  return tipo === 'privacidade'
    ? 'todos os usuários de todas as contas'
    : 'um DONO de cada conta (o aceite vale para a conta inteira)';
}

/** Montado só com o diálogo aberto: sempre reabre vazio. */
function FormDocumento({ adminApi, versoes, onPublicado, onSalvandoChange }) {
  const prefixo = useId();
  const [valores, setValores] = useState(valoresIniciaisDoDocumento);
  const [errosCliente, setErrosCliente] = useState({});
  const [erroApi, setErroApi] = useState(null);
  const [erroVigencia, setErroVigencia] = useState(null);
  const [confirmando, setConfirmando] = useState(null);

  const id = (campo) => `${prefixo}-${campo}`;
  const erroDo = (campo) =>
    errosCliente[campo] ??
    (campo === 'vigenteDesde' ? erroVigencia : null) ??
    (erroApi ? getFieldError(erroApi, campo) : null);
  const temErroDeCampo = erroApi && CAMPOS.some((campo) => getFieldError(erroApi, campo));
  const erroGeral = erroApi && !temErroDeCampo ? erroApi : null;
  const tamanho = valores.conteudo.trim().length;

  function alterar(parcial) {
    setValores((atuais) => ({ ...atuais, ...parcial }));
    setErrosCliente({});
    setErroApi(null);
    setErroVigencia(null);
  }

  function handleSubmit(event) {
    event.preventDefault();

    const resultado = documentoParaEnvio(valores);

    if ('erros' in resultado) {
      setErrosCliente(resultado.erros);

      const primeiro = CAMPOS.find((campo) => resultado.erros[campo]);

      document.getElementById(id(primeiro))?.focus();

      return;
    }

    setConfirmando(resultado.corpo);
  }

  async function publicar() {
    onSalvandoChange(true);

    try {
      await adminApi.post('/admin/documentos-legais', confirmando);
      onSalvandoChange(false);
      onPublicado();

      return true;
    } catch (error) {
      const apiError = toApiError(error);

      onSalvandoChange(false);
      setConfirmando(null);

      if (apiError.code === 'RESOURCE_CONFLICT') {
        setErroVigencia(mensagemDoConflito(apiError));
      } else {
        setErroApi(apiError);
      }

      return false;
    }
  }

  function descricaoDaConfirmacao(corpo) {
    const quando = corpo.vigenteDesde
      ? `a partir de ${formatarDataLegal(corpo.vigenteDesde)} às ${valores.hora}`
      : 'imediatamente';

    return `Vai pedir o aceite de ${quemVaiAceitar(corpo.tipo)} ${quando}. Enquanto não aceitarem, essas pessoas ficam bloqueadas. Uma versão publicada não pode ser editada nem excluída: para corrigir, publique outra.`;
  }

  return (
    <>
      <Form className="grid min-h-0 gap-4" noValidate onSubmit={handleSubmit}>
        {erroGeral && <ApiErrorAlert error={erroGeral} />}

        <div className="grid gap-1.5">
          <Label htmlFor={id('tipo')}>Documento</Label>
          <Select
            onValueChange={(tipo) => alterar({ tipo: tipo ?? '' })}
            value={valores.tipo || null}
          >
            <SelectTrigger
              aria-invalid={erroDo('tipo') ? true : undefined}
              className="w-full sm:w-80"
              id={id('tipo')}
              size="lg"
            >
              <SelectValue placeholder="Escolha o documento">
                {(tipo) =>
                  tipo
                    ? `${rotuloDoDocumento(tipo)} · versão ${proximaVersao(versoes, tipo)}`
                    : 'Escolha o documento'
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {TIPOS_DOCUMENTO.map((tipo) => (
                <SelectItem key={tipo} value={tipo}>
                  {rotuloDoDocumento(tipo)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError id={`${id('tipo')}-erro`} message={erroDo('tipo')} />
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor={id('conteudo')}>Texto (Markdown)</Label>
          <Tabs defaultValue="escrever">
            <TabsList>
              <TabsTrigger value="escrever">Escrever</TabsTrigger>
              <TabsTrigger value="previa">Pré-visualizar</TabsTrigger>
            </TabsList>
            <TabsContent value="escrever">
              <Textarea
                aria-describedby={`${id('conteudo')}-ajuda`}
                aria-invalid={erroDo('conteudo') ? true : undefined}
                className="max-h-[45vh] min-h-64 font-mono text-xs"
                id={id('conteudo')}
                onChange={(event) => alterar({ conteudo: event.target.value })}
                placeholder={'# Termos de uso\n\nTexto do documento…'}
                value={valores.conteudo}
              />
            </TabsContent>
            <TabsContent value="previa">
              <div className="max-h-[45vh] min-h-64 overflow-y-auto rounded-lg border border-border p-4">
                {valores.conteudo.trim() ? (
                  <MarkdownSeguro>{valores.conteudo}</MarkdownSeguro>
                ) : (
                  <p className="text-sm text-muted-foreground">Nada para pré-visualizar ainda.</p>
                )}
              </div>
            </TabsContent>
          </Tabs>
          <div
            className="flex justify-between gap-3 text-xs text-muted-foreground"
            id={`${id('conteudo')}-ajuda`}
          >
            <span>HTML não é exibido; use Markdown.</span>
            <span
              className={tamanho > CONTEUDO_MAX ? 'text-destructive tabular-nums' : 'tabular-nums'}
            >
              {tamanho.toLocaleString('pt-BR')}/{CONTEUDO_MAX.toLocaleString('pt-BR')}
            </span>
          </div>
          <FieldError id={`${id('conteudo')}-erro`} message={erroDo('conteudo')} />
        </div>

        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-medium">Vale a partir de</legend>
          <div className="flex items-center gap-2">
            <Radio
              checked={valores.quando === 'agora'}
              id={`${prefixo}-agora`}
              name={`${prefixo}-quando`}
              onChange={() => alterar({ quando: 'agora' })}
            />
            <Label className="cursor-pointer font-normal" htmlFor={`${prefixo}-agora`}>
              Agora
            </Label>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Radio
              checked={valores.quando === 'data'}
              id={`${prefixo}-data`}
              name={`${prefixo}-quando`}
              onChange={() => alterar({ quando: 'data' })}
            />
            <Label className="cursor-pointer font-normal" htmlFor={`${prefixo}-data`}>
              Data e hora
            </Label>
            <Input
              aria-describedby={`${id('vigenteDesde')}-ajuda`}
              aria-invalid={erroDo('vigenteDesde') ? true : undefined}
              aria-label="Data em que a versão passa a valer"
              className="w-40 tabular-nums"
              disabled={valores.quando !== 'data'}
              id={id('vigenteDesde')}
              onChange={(event) => alterar({ data: event.target.value })}
              type="date"
              value={valores.data}
            />
            <Input
              aria-label="Hora em que a versão passa a valer"
              className="w-28 tabular-nums"
              disabled={valores.quando !== 'data'}
              onChange={(event) => alterar({ hora: event.target.value })}
              type="time"
              value={valores.hora}
            />
          </div>
          <p className="text-xs text-muted-foreground" id={`${id('vigenteDesde')}-ajuda`}>
            Horário de Brasília. A data precisa ser posterior à da última versão deste documento.
          </p>
          <FieldError id={`${id('vigenteDesde')}-erro`} message={erroDo('vigenteDesde')} />
        </fieldset>

        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
          <Button type="submit">Publicar versão</Button>
        </DialogFooter>
      </Form>

      <ModalPresence>
        {confirmando && (
          <ConfirmationDialog
            confirmLabel="Publicar"
            description={descricaoDaConfirmacao(confirmando)}
            onClose={() => setConfirmando(null)}
            onConfirm={publicar}
            pendingLabel="Publicando…"
            title={`Publicar ${rotuloDoDocumento(confirmando.tipo)} · versão ${proximaVersao(versoes, confirmando.tipo)}?`}
          />
        )}
      </ModalPresence>
    </>
  );
}

/**
 * @param {{
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   adminApi: { post(path: string, body?: unknown): Promise<unknown> },
 *   versoes: { tipo: string, versao: number }[],
 *   onPublicado: () => void,
 * }} props `versoes` = lista atual, para mostrar o número da próxima versão
 */
export function PublicarDocumentoDialog({ open, onOpenChange, adminApi, versoes, onPublicado }) {
  const [salvando, setSalvando] = useState(false);

  return (
    <Dialog
      onOpenChange={(proximo) => {
        if (!salvando) {
          onOpenChange(proximo);
        }
      }}
      open={open}
    >
      <DialogContent
        className="max-h-[92vh] overflow-y-auto sm:max-w-3xl"
        showCloseButton={!salvando}
      >
        <DialogHeader>
          <DialogTitle>Publicar versão de documento legal</DialogTitle>
          <DialogDescription>
            O número da versão é automático. Publicar não altera versões anteriores.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <FormDocumento
            adminApi={adminApi}
            onPublicado={() => {
              onOpenChange(false);
              onPublicado();
            }}
            onSalvandoChange={setSalvando}
            versoes={versoes}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
