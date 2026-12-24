/**
 * @file Diálogo de criação e edição de template com prévia: salva o rascunho e envia para a
 * aprovação da Meta. Fora de rascunho e rejeitado, é só leitura.
 */
import { useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { flushSync } from 'react-dom';
import { Link } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { semChave } from '@/lib/objetos';

import { ROTAS_ATENDIMENTO } from '../../constants';
import { CATEGORIAS_DO_TEMPLATE, IDIOMAS_DO_TEMPLATE, LIMITES_DO_TEMPLATE } from '../constants';
import { useCamposDoTemplate, useEnviarTemplate, useSalvarTemplate } from '../hooks/use-templates';
import {
  corpoDeCriacao,
  corpoDeEdicao,
  ehVariavelNumerada,
  errosDaApi,
  inserirVariavel,
  normalizarNome,
  podeEditar,
  proximoNumero,
  validarRascunho,
  valoresDoTemplate,
  variaveisDoTexto,
} from '../lib/templates';
import { TEXTOS_TEMPLATES as T } from '../lib/templates-textos';
import { AvisoDeCusto } from './aviso-de-custo';
import { BotoesDoTemplate } from './botoes-do-template';
import { CampoDoTemplate } from './campo-do-template';
import { PreviaDoTemplate } from './previa-do-template';

const ROTA_CAMPOS = `${ROTAS_ATENDIMENTO.CONFIGURACOES}/campos`;

/** Inclui o valor atual na lista, para um idioma cadastrado fora das opções da tela. */
function comValorAtual(opcoes, valor) {
  return opcoes.some((opcao) => opcao.valor === valor)
    ? opcoes
    : [...opcoes, { valor, rotulo: valor }];
}

function Variaveis({ valores, campos, erro, onExemplo }) {
  const tokens = variaveisDoTexto(valores.corpo);
  const rotulos = new Map(campos.map((campo) => [campo.chave, campo.rotulo]));

  return (
    <Recolhivel aberto={tokens.length > 0 || Boolean(erro)} className="-mt-4">
      <section className="grid gap-2 pt-4">
        <div className="grid gap-0.5">
          <h3 className="text-sm font-semibold">{T.exemplosTitulo}</h3>
          <p className="text-xs text-muted-foreground">{T.ajudaExemplos}</p>
        </div>
        {erro && (
          <p className="flow-aparece text-xs text-destructive" role="alert">
            {erro}
          </p>
        )}
        <div className="grid gap-2 sm:grid-cols-2">
          {tokens.map((token) => (
            <CampoDoTemplate
              key={token}
              label={
                ehVariavelNumerada(token)
                  ? T.exemploNumerado(token)
                  : T.exemploDoCampo(rotulos.get(token) ?? token)
              }
            >
              {(props) => (
                <Input
                  {...props}
                  maxLength={LIMITES_DO_TEMPLATE.EXEMPLO}
                  onChange={(e) => onExemplo(token, e.target.value)}
                  placeholder={rotulos.get(token)}
                  value={valores.exemplos[token] ?? ''}
                />
              )}
            </CampoDoTemplate>
          ))}
        </div>
      </section>
    </Recolhivel>
  );
}

/** Montado só com o diálogo aberto: o rascunho nasce do template escolhido. */
function FormTemplate({
  template,
  modelo,
  canais,
  onSujoChange,
  onFechar,
  onPedirFechar,
  onAviso,
}) {
  const somenteLeitura = !podeEditar(template);
  const [valores, setValores] = useState(() =>
    valoresDoTemplate(template ?? modelo, { canalId: canais.length === 1 ? canais[0].id : '' }),
  );
  // Depois de criado, salvar de novo edita o mesmo template (inclusive se o envio falhar).
  const [salvoId, setSalvoId] = useState(template?.id ?? null);
  const [errosCliente, setErrosCliente] = useState({});
  const [acao, setAcao] = useState(null);
  const corpoRef = useRef(null);
  const { data: campos = [], isSuccess: camposCarregados } = useCamposDoTemplate();
  const salvar = useSalvarTemplate();
  const enviar = useEnviarTemplate();
  const erro = salvar.error ?? enviar.error;
  const { porCampo, geral } = errosDaApi(erro);
  const erroDe = (campo) => errosCliente[campo] ?? porCampo[campo];
  const ocupado = acao !== null;
  const travaNomeEIdioma = Boolean(template?.metaTemplateId);

  function alterar(campo, valor) {
    setValores((atuais) => ({ ...atuais, [campo]: valor }));
    setErrosCliente((atuais) => semChave(atuais, campo));
    salvar.reset();
    enviar.reset();
    onSujoChange(true);
  }

  function inserir(chave) {
    const campo = corpoRef.current;
    const { texto, cursor } = inserirVariavel(
      valores.corpo,
      chave,
      campo?.selectionStart,
      campo?.selectionEnd,
    );

    // Síncrono: o cursor precisa estar no lugar antes da próxima tecla.
    flushSync(() => alterar('corpo', texto));
    campo?.focus();
    campo?.setSelectionRange(cursor, cursor);
  }

  async function gravar(eEnviar) {
    const erros = validarRascunho(valores);

    if (Object.keys(erros).length > 0) {
      setErrosCliente(erros);

      return;
    }

    setAcao(eEnviar ? 'enviar' : 'salvar');
    salvar.reset();
    enviar.reset();

    try {
      const salvo = await salvar.mutateAsync(
        salvoId
          ? { id: salvoId, corpo: corpoDeEdicao(valores) }
          : { corpo: corpoDeCriacao(valores) },
      );

      setSalvoId(salvo.id);
      onSujoChange(false);

      if (eEnviar) {
        await enviar.mutateAsync(salvo.id);
      }

      onAviso(eEnviar ? T.enviado : T.salvo);
      onFechar();
    } catch {
      // O erro fica na mutação e aparece nos campos ou no alerta.
    } finally {
      setAcao(null);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (!somenteLeitura && !ocupado) {
      gravar(false);
    }
  }

  return (
    <Form
      className="flex min-h-0 flex-1 flex-col overflow-hidden [@media(max-height:500px)]:flex-none [@media(max-height:500px)]:overflow-visible"
      noValidate
      onSubmit={handleSubmit}
    >
      <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_20rem] lg:overflow-hidden [@media(max-height:500px)]:flex-none [@media(max-height:500px)]:overflow-visible">
        <div className="min-w-0 space-y-5 px-6 py-5 lg:overflow-y-auto">
          {geral && <ApiErrorAlert error={geral} />}
          {template?.motivoRejeicao && !erro && (
            <p className="surface-subtle p-3 text-sm" role="note">
              <strong>{T.motivo}:</strong> {template.motivoRejeicao}
            </p>
          )}
          {somenteLeitura && (
            <p className="surface-subtle p-3 text-sm text-muted-foreground" role="note">
              {T.somenteLeitura}
            </p>
          )}

          <fieldset
            className="grid min-w-0 content-start gap-6"
            disabled={somenteLeitura || ocupado}
          >
            <section className="grid gap-4">
              <h3 className="eyebrow">Identificação</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <CampoDoTemplate erro={erroDe('canalId')} label={T.campoCanal}>
                  {(props) => (
                    <NativeSelect
                      {...props}
                      disabled={Boolean(salvoId)}
                      onChange={(e) => alterar('canalId', e.target.value)}
                      value={valores.canalId}
                    >
                      <option value="">{T.escolhaCanal}</option>
                      {canais.map((canal) => (
                        <option key={canal.id} value={canal.id}>
                          {canal.nome}
                        </option>
                      ))}
                    </NativeSelect>
                  )}
                </CampoDoTemplate>
                <CampoDoTemplate ajuda={T.ajudaNome} erro={erroDe('nome')} label={T.campoNome}>
                  {(props) => (
                    <Input
                      {...props}
                      autoComplete="off"
                      disabled={travaNomeEIdioma}
                      maxLength={LIMITES_DO_TEMPLATE.NOME}
                      onChange={(e) => alterar('nome', normalizarNome(e.target.value))}
                      value={valores.nome}
                    />
                  )}
                </CampoDoTemplate>
                <CampoDoTemplate erro={erroDe('categoria')} label={T.campoCategoria}>
                  {(props) => (
                    <NativeSelect
                      {...props}
                      onChange={(e) => alterar('categoria', e.target.value)}
                      value={valores.categoria}
                    >
                      {comValorAtual(CATEGORIAS_DO_TEMPLATE, valores.categoria).map((opcao) => (
                        <option key={opcao.valor} value={opcao.valor}>
                          {opcao.rotulo}
                        </option>
                      ))}
                    </NativeSelect>
                  )}
                </CampoDoTemplate>
                <CampoDoTemplate erro={erroDe('idioma')} label={T.campoIdioma}>
                  {(props) => (
                    <NativeSelect
                      {...props}
                      disabled={travaNomeEIdioma}
                      onChange={(e) => alterar('idioma', e.target.value)}
                      value={valores.idioma}
                    >
                      {comValorAtual(IDIOMAS_DO_TEMPLATE, valores.idioma).map((opcao) => (
                        <option key={opcao.valor} value={opcao.valor}>
                          {opcao.rotulo}
                        </option>
                      ))}
                    </NativeSelect>
                  )}
                </CampoDoTemplate>
              </div>

              <AvisoDeCusto categoria={valores.categoria} />
            </section>

            <section className="flex flex-col gap-4 border-t border-border pt-5">
              <h3 className="eyebrow">Conteúdo</h3>

              <CampoDoTemplate erro={erroDe('cabecalho')} label={T.campoCabecalho}>
                {(props) => (
                  <Input
                    {...props}
                    maxLength={LIMITES_DO_TEMPLATE.CABECALHO}
                    onChange={(e) => alterar('cabecalho', e.target.value)}
                    value={valores.cabecalho}
                  />
                )}
              </CampoDoTemplate>

              <div className="grid gap-2.5">
                <CampoDoTemplate
                  ajuda={T.ajudaCorpo}
                  erro={erroDe('corpo')}
                  extra={
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {T.contador(valores.corpo.length, LIMITES_DO_TEMPLATE.CORPO)}
                    </span>
                  }
                  label={T.campoCorpo}
                >
                  {(props) => (
                    <Textarea
                      {...props}
                      className="field-sizing-fixed h-32 resize-none"
                      maxLength={LIMITES_DO_TEMPLATE.CORPO}
                      onChange={(e) => alterar('corpo', e.target.value)}
                      ref={corpoRef}
                      value={valores.corpo}
                    />
                  )}
                </CampoDoTemplate>
                {!somenteLeitura && (
                  <div className="surface-subtle grid gap-2 p-3">
                    <div
                      aria-label={T.inserirCampo}
                      className="flex flex-wrap items-center gap-1.5"
                      role="group"
                    >
                      {campos.map((campo) => (
                        <Button
                          aria-label={T.inserirCampoRotulo(campo.rotulo)}
                          key={campo.chave}
                          onClick={() => inserir(campo.chave)}
                          size="xs"
                          type="button"
                          variant="outline"
                        >
                          {campo.rotulo}
                        </Button>
                      ))}
                      <Button
                        onClick={() => inserir(proximoNumero(valores.corpo))}
                        size="xs"
                        type="button"
                        variant="outline"
                      >
                        <Plus aria-hidden="true" data-icon="inline-start" />
                        {T.inserirManual}
                      </Button>
                    </div>
                    {camposCarregados && campos.length === 0 && (
                      <p className="text-xs text-muted-foreground">
                        {T.semCampos}{' '}
                        <Link className="font-medium underline underline-offset-4" to={ROTA_CAMPOS}>
                          {T.liberarCampos}
                        </Link>
                      </p>
                    )}
                  </div>
                )}
              </div>

              <Variaveis
                campos={campos}
                erro={erroDe('variaveis')}
                onExemplo={(token, exemplo) =>
                  alterar('exemplos', { ...valores.exemplos, [token]: exemplo })
                }
                valores={valores}
              />

              <CampoDoTemplate erro={erroDe('rodape')} label={T.campoRodape}>
                {(props) => (
                  <Input
                    {...props}
                    maxLength={LIMITES_DO_TEMPLATE.RODAPE}
                    onChange={(e) => alterar('rodape', e.target.value)}
                    value={valores.rodape}
                  />
                )}
              </CampoDoTemplate>
            </section>

            <div className="border-t border-border pt-5">
              <BotoesDoTemplate
                botoes={valores.botoes}
                erros={porCampo}
                onChange={(botoes) => alterar('botoes', botoes)}
              />
            </div>
          </fieldset>
        </div>

        <aside className="border-t border-border bg-surface/60 px-6 py-5 lg:overflow-y-auto lg:border-t-0 lg:border-l">
          <PreviaDoTemplate campos={campos} valores={valores} />
        </aside>
      </div>

      <DialogFooter className="mx-0 mb-0 shrink-0 px-6 py-4">
        <Button disabled={ocupado} onClick={onPedirFechar} type="button" variant="outline">
          {somenteLeitura ? T.fechar : T.cancelar}
        </Button>
        {!somenteLeitura && (
          <>
            <Button
              disabled={ocupado}
              loading={acao === 'salvar'}
              loadingText={T.salvando}
              type="submit"
              variant="outline"
            >
              {T.salvar}
            </Button>
            <Button
              disabled={ocupado}
              loading={acao === 'enviar'}
              loadingText={T.enviando}
              onClick={() => gravar(true)}
              type="button"
            >
              {T.salvarEEnviar}
            </Button>
          </>
        )}
      </DialogFooter>
    </Form>
  );
}

function tituloDo(template) {
  if (!template) {
    return T.tituloNovo;
  }

  return podeEditar(template) ? T.tituloEditar : T.tituloVer;
}

/**
 * @param {{
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   template: import('../api/templates.api').Template | null,
 *   modelo?: object | null,  texto inicial de uma mensagem nova (sugestão dos Lembretes)
 *   canais: import('../../api/canais.api').Canal[],
 *   onAviso: (texto: string) => void,
 *   abertura: number,
 * }} props
 */
export function TemplateDialog({
  open,
  onOpenChange,
  template,
  modelo,
  canais,
  onAviso,
  abertura,
}) {
  const [sujo, setSujo] = useState(false);
  const [descartando, setDescartando] = useState(false);

  function fechar() {
    setSujo(false);
    setDescartando(false);
    onOpenChange(false);
  }

  function pedirFechar() {
    if (sujo) {
      setDescartando(true);
    } else {
      fechar();
    }
  }

  return (
    <>
      <Dialog onOpenChange={(proximo) => !proximo && pedirFechar()} open={open}>
        <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-5xl [@media(max-height:500px)]:overflow-y-auto">
          <DialogHeader className="shrink-0 border-b border-border px-6 py-4 pr-12">
            <DialogTitle>{tituloDo(template)}</DialogTitle>
            <DialogDescription>{T.descricaoDialog}</DialogDescription>
          </DialogHeader>
          {open && (
            <FormTemplate
              canais={canais}
              key={`${template?.id ?? 'novo'}-${abertura}`}
              modelo={modelo}
              onAviso={onAviso}
              onFechar={fechar}
              onPedirFechar={pedirFechar}
              onSujoChange={setSujo}
              template={template}
            />
          )}
        </DialogContent>
      </Dialog>

      <ModalPresence>
        {descartando && (
          <ConfirmationDialog
            cancelLabel={T.continuar}
            confirmLabel={T.descartar}
            description={T.descartarDescricao}
            onClose={() => setDescartando(false)}
            onConfirm={fechar}
            pendingLabel={T.descartar}
            title={T.descartarTitulo}
          />
        )}
      </ModalPresence>
    </>
  );
}
