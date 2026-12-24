/**
 * @file Formulário do texto "Sobre a empresa" (CFG-04), com contador e exemplos clicáveis: na aba das
 * Configurações e dentro do passo 2 da configuração guiada. Salva pela barra única da tela.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { Plus } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

import { useSalvarInstrucoes } from '../../hooks/use-instrucoes';
import { useRascunhoDaSecao } from '../../hooks/use-rascunho-da-secao';
import {
  contarCaracteres,
  EXEMPLOS_DE_INSTRUCOES,
  inserirExemplo,
  validarTextoDasInstrucoes,
} from '../../lib/instrucoes';
import { TEXTOS_INSTRUCOES as T } from '../../lib/instrucoes-textos';

/** Primeira mensagem do campo `instrucoes` que o back devolveu, se houver. */
function erroDoCampo(error) {
  const valor = error?.fields?.instrucoes;

  return Array.isArray(valor) ? (valor[0] ?? null) : (valor ?? null);
}

/**
 * Montado com o texto já carregado: o rascunho nasce dele. Mantém o último texto confirmado pelo
 * back em `salvo` para saber se há alterações.
 *
 * @param {{
 *   inicial: { instrucoes: string, limite: number },
 *   embutido?: boolean,
 *   onSujoChange?: (sujo: boolean) => void,
 * }} props `embutido`: dentro do passo da configuração guiada, sem título nem cartão próprios
 */
export function FormularioInstrucoes({ inicial, embutido = false, onSujoChange }) {
  const { limite } = inicial;
  const idPrefixo = useId();
  const idCampo = `${idPrefixo}-instrucoes`;
  const idAjuda = `${idPrefixo}-ajuda`;
  const idContador = `${idPrefixo}-contador`;
  const idErro = `${idPrefixo}-erro`;
  const campoRef = useRef(null);
  const [salvo, setSalvo] = useState(inicial.instrucoes);
  const [texto, setTexto] = useState(inicial.instrucoes);
  const [mostrarErro, setMostrarErro] = useState(false);
  const [aviso, setAviso] = useState('');
  const mutacao = useSalvarInstrucoes();
  const sujo = texto !== salvo;

  useEffect(() => {
    onSujoChange?.(sujo);

    return () => onSujoChange?.(false);
  }, [sujo, onSujoChange]);

  const erroDoTexto = validarTextoDasInstrucoes(texto, limite);
  const erroDoServidor = erroDoCampo(mutacao.error);
  const erroVisivel = (mostrarErro && erroDoTexto) || erroDoServidor;
  const usados = contarCaracteres(texto);
  const estourou = usados > limite;

  function alterar(valor) {
    setTexto(valor);
    setAviso('');

    if (mutacao.error) {
      mutacao.reset();
    }
  }

  function inserir(exemplo) {
    const resultado = inserirExemplo(texto, exemplo.texto, limite);

    if (!resultado.cabe) {
      setAviso(`Este exemplo não cabe no limite de ${limite} caracteres. Encurte o texto antes.`);

      return;
    }

    alterar(resultado.texto);
    campoRef.current?.focus();
  }

  function descartar() {
    setTexto(salvo);
    setMostrarErro(false);
    setAviso('');
    mutacao.reset();
  }

  function salvar() {
    if (erroDoTexto) {
      setMostrarErro(true);
      campoRef.current?.focus();

      return;
    }

    mutacao.mutate(texto, {
      onSuccess: (dados) => {
        setSalvo(dados.instrucoes);
        setMostrarErro(false);
        setAviso(T.salvo);
      },
    });
  }

  useRascunhoDaSecao({
    sujo,
    salvando: mutacao.isPending,
    podeSalvar: !estourou,
    salvar,
    descartar,
  });

  function handleSubmit(event) {
    event.preventDefault();
    salvar();
  }

  const descricoes = [idAjuda, idContador, erroVisivel ? idErro : null].filter(Boolean).join(' ');

  const formulario = (
    <Form className="grid" noValidate onSubmit={handleSubmit}>
      <div className={cn('grid gap-5', !embutido && 'p-5')}>
        {!erroDoServidor && mutacao.error && <ApiErrorAlert error={mutacao.error} />}

        <div className="grid gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor={idCampo}>{T.rotuloCampo}</Label>
            <p
              className={cn(
                'text-xs tabular-nums',
                estourou ? 'font-medium text-destructive' : 'text-muted-foreground',
              )}
              id={idContador}
            >
              {T.contador(usados, limite)}
            </p>
          </div>
          <Textarea
            aria-describedby={descricoes}
            aria-invalid={erroVisivel || estourou ? true : undefined}
            className="field-sizing-fixed h-56 resize-none"
            id={idCampo}
            onChange={(evento) => alterar(evento.target.value)}
            ref={campoRef}
            value={texto}
          />
          <p className="text-xs text-muted-foreground" id={idAjuda}>
            {T.ajudaCampo}
          </p>
          <FieldError id={idErro} message={erroVisivel ? (erroDoServidor ?? erroDoTexto) : null} />
        </div>

        <section
          aria-labelledby={`${idPrefixo}-exemplos`}
          className="surface-subtle grid gap-2.5 p-3.5"
        >
          <div className="grid gap-0.5">
            <h4 className="eyebrow" id={`${idPrefixo}-exemplos`}>
              {T.exemplosTitulo}
            </h4>
            <p className="text-xs text-muted-foreground">{T.exemplosAjuda}</p>
          </div>
          <ul className="flex flex-wrap gap-2">
            {EXEMPLOS_DE_INSTRUCOES.map((exemplo) => (
              <li key={exemplo.id}>
                <Button
                  aria-label={T.inserirExemplo(exemplo.titulo)}
                  disabled={mutacao.isPending}
                  onClick={() => inserir(exemplo)}
                  size="xs"
                  type="button"
                  variant="outline"
                >
                  <Plus aria-hidden="true" data-icon="inline-start" />
                  {exemplo.titulo}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Form>
  );

  return (
    <>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />

      {embutido ? (
        formulario
      ) : (
        <section aria-labelledby={`${idPrefixo}-titulo`} className="grid gap-3">
          <div className="grid gap-1">
            <h3 className="text-sm font-semibold" id={`${idPrefixo}-titulo`}>
              {T.titulo}
            </h3>
            <p className="text-sm text-muted-foreground">{T.descricao}</p>
          </div>
          <Card className="overflow-hidden p-0" layout="plain">
            {formulario}
          </Card>
        </section>
      )}
    </>
  );
}
