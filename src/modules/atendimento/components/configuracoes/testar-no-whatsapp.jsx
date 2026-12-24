/**
 * @file Testar no próprio WhatsApp do dono (S2-A17): o dono cadastra o número dele, manda mensagens
 * da conta dele para a empresa e avalia cada resposta do bot com 👍/👎 (botões de texto, não de
 * cor). Número de teste não cria pessoa nem negócio no CRM. Só o DONO, com a flag `atendimento.ia`.
 */
import { useId, useState } from 'react';
import { ChevronDown, MessageSquare, Trash2 } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { ListaQueAbre, VazioOuLista } from '@/components/motion/lista-que-abre';
import { ItemRecolhivel, Recolhivel } from '@/components/motion/recolhivel';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

import {
  useDefinirNumeroDeTeste,
  useNumeroDeTeste,
  useRemoverNumeroDeTeste,
  useRespostasDoWhatsappDeTeste,
} from '../../hooks/use-testes-do-bot';
import {
  formatarNumeroDeTeste,
  normalizarNumeroDeTeste,
  quandoTexto,
} from '../../lib/testes-do-bot';
import { TEXTOS_TESTES as T } from '../../lib/testes-do-bot-textos';
import { AvaliacaoDaResposta } from './avaliacao-da-resposta';

/** A conversa do número de teste: cadastro, respostas do bot e 👍/👎 de cada uma. */
export function TestarNoWhatsapp() {
  const id = useId();
  const numero = useNumeroDeTeste();
  const salvar = useDefinirNumeroDeTeste();
  const remover = useRemoverNumeroDeTeste();
  const cadastrado = Boolean(numero.data?.numero);
  const respostas = useRespostasDoWhatsappDeTeste(cadastrado);
  const [aberto, setAberto] = useState(false);
  const [campo, setCampo] = useState('');
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');

  function cadastrar(event) {
    event.preventDefault();

    const normalizado = normalizarNumeroDeTeste(campo);

    if (!normalizado.valido || !normalizado.numero) {
      setErro(T.whatsappErroNumero);
      setAviso('');

      return;
    }

    setErro('');

    salvar.mutate(normalizado.numero, {
      onSuccess: (dados) => {
        setCampo('');
        setAviso(T.whatsappSalvo(formatarNumeroDeTeste(dados.numero) ?? ''));
      },
    });
  }

  function tirar() {
    setAviso('');
    remover.mutate(undefined, { onSuccess: () => setAviso(T.whatsappRemovido) });
  }

  const recebidas = respostas.data?.itens ?? [];
  const erroDaLeitura = numero.error ?? respostas.error;

  return (
    <Card className="mt-4 min-w-0" layout="plain">
      <h3>
        <button
          aria-controls={`${id}-painel`}
          aria-expanded={aberto}
          className="flex w-full min-w-0 cursor-pointer items-center gap-3 rounded-xl p-5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          onClick={() => setAberto((atual) => !atual)}
          type="button"
        >
          <MessageSquare aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1 text-sm font-semibold">{T.whatsappTitulo}</span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              'size-4 shrink-0 text-muted-foreground transition-transform duration-[var(--motion-duration-fast)]',
              aberto && 'rotate-180',
            )}
          />
        </button>
      </h3>
      <Recolhivel aberto={aberto} id={`${id}-painel`}>
        <div className="grid min-w-0 gap-4 px-5 pb-5">
          <p className="max-w-prose text-xs text-muted-foreground">
            {T.whatsappDescricao} {T.whatsappSemEfeito}
          </p>

          {erroDaLeitura && <ApiErrorAlert error={erroDaLeitura} />}

          {numero.isPending && (
            <p className="text-sm text-muted-foreground" role="status">
              {T.carregando}
            </p>
          )}

          {numero.data && (
            <VazioOuLista
              vazio={!cadastrado}
              aviso={
                <div className="grid min-w-0 gap-3">
                  <p className="text-sm text-muted-foreground">{T.whatsappVazio}</p>
                  <Form className="grid min-w-0 gap-2" noValidate onSubmit={cadastrar}>
                    <Label htmlFor={`${id}-numero`}>{T.whatsappCampo}</Label>
                    <Input
                      aria-describedby={`${id}-ajuda${erro ? ` ${id}-erro` : ''}`}
                      aria-invalid={erro ? true : undefined}
                      id={`${id}-numero`}
                      inputMode="tel"
                      onChange={(event) => setCampo(event.target.value)}
                      value={campo}
                    />
                    <p className="text-xs text-muted-foreground" id={`${id}-ajuda`}>
                      {T.whatsappAjuda}
                    </p>
                    <FieldError id={`${id}-erro`} message={erro} />
                    <div>
                      <Button
                        loading={salvar.isPending}
                        loadingText={T.whatsappSalvando}
                        size="sm"
                        type="submit"
                      >
                        <MessageSquare aria-hidden="true" />
                        {T.whatsappSalvar}
                      </Button>
                    </div>
                    {salvar.error && (
                      <ApiErrorAlert error={salvar.error} title={T.whatsappFalhou} />
                    )}
                  </Form>
                </div>
              }
            >
              {cadastrado && (
                <div className="grid min-w-0 gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm text-foreground" role="status">
                      {T.whatsappCadastrado(
                        formatarNumeroDeTeste(numero.data.numero) ?? numero.data.numero,
                        quandoTexto(numero.data.cadastradoEm),
                      )}
                    </p>
                    <Button
                      loading={remover.isPending}
                      loadingText={T.whatsappRemovendo}
                      onClick={tirar}
                      size="xs"
                      variant="outline"
                    >
                      <Trash2 aria-hidden="true" />
                      {T.whatsappRemover}
                    </Button>
                  </div>
                  {aviso && (
                    <p className="flow-aparece text-xs text-muted-foreground" role="status">
                      {aviso}
                    </p>
                  )}

                  <h4 className="text-sm font-medium text-foreground">
                    {T.whatsappRespostasTitulo}
                  </h4>
                  {respostas.data && (
                    <VazioOuLista
                      vazio={recebidas.length === 0}
                      aviso={
                        <p className="text-sm text-muted-foreground">{T.whatsappRespostasVazias}</p>
                      }
                    >
                      <ListaQueAbre
                        aria-label={T.whatsappRespostasTitulo}
                        className="-mb-2"
                        ordem={recebidas.map((resposta) => resposta.id)}
                      >
                        {recebidas.map((resposta) => (
                          <ItemRecolhivel as="li" data-item-animado={resposta.id} key={resposta.id}>
                            <div className="pb-2">
                              <div className="surface-subtle grid min-w-0 gap-2 p-3.5">
                                <p className="break-words text-sm text-foreground">
                                  {resposta.trechoDaResposta}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {T.whatsappRespostaQuando(quandoTexto(resposta.recebidaEm))}
                                </p>
                                <AvaliacaoDaResposta
                                  origem="whatsapp"
                                  trechoDaResposta={resposta.trechoDaResposta}
                                />
                              </div>
                            </div>
                          </ItemRecolhivel>
                        ))}
                      </ListaQueAbre>
                    </VazioOuLista>
                  )}
                </div>
              )}
            </VazioOuLista>
          )}
        </div>
      </Recolhivel>
    </Card>
  );
}
