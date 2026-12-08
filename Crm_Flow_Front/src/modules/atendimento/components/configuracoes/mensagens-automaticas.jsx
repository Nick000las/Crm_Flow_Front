/**
 * @file Mensagens automáticas na seção Bot das Configurações do Atendimento (S1-C09): boas-vindas,
 * fora do horário e encerramento por inatividade. Quem monta já conferiu que é o DONO.
 */
import { useEffect, useId, useState } from 'react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { AsyncContent } from '@/components/loading-skeletons';
import { StatusToast } from '@/components/status-toast';
import { Card } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { focusFirstInvalidField } from '@/lib/form-validation';
import { isAccessError } from '@/services/api-error';

import {
  useMensagensAutomaticas,
  useSalvarMensagensAutomaticas,
} from '../../hooks/use-mensagens-automaticas';
import {
  CAMPOS_DE_TEXTO,
  corpoDasMensagens,
  validarMensagens,
  valoresDasMensagens,
} from '../../lib/mensagens-automaticas';
import { TEXTOS_MENSAGENS_AUTOMATICAS as T } from '../../lib/mensagens-automaticas-textos';
import { RodapeDoHorario } from './horario-rodape';

/** Montado com os dados carregados: o rascunho nasce deles. */
function Formulario({ inicial, onSujoChange }) {
  const { limites } = inicial;
  const id = useId();
  const [salvo, setSalvo] = useState(() => valoresDasMensagens(inicial));
  const [valores, setValores] = useState(salvo);
  const [mostrarErros, setMostrarErros] = useState(false);
  const [aviso, setAviso] = useState('');
  const mutacao = useSalvarMensagensAutomaticas();
  const sujo = JSON.stringify(valores) !== JSON.stringify(salvo);
  const erros = mostrarErros ? validarMensagens(valores, limites) : {};

  useEffect(() => {
    onSujoChange?.(sujo);
  }, [sujo, onSujoChange]);

  useEffect(() => () => onSujoChange?.(false), [onSujoChange]);

  function alterar(campo, valor) {
    setValores((atuais) => ({ ...atuais, [campo]: valor }));
    setAviso('');

    if (mutacao.error) {
      mutacao.reset();
    }
  }

  function descartar() {
    setValores(salvo);
    setMostrarErros(false);
    mutacao.reset();
  }

  function handleSubmit(event) {
    event.preventDefault();

    const invalidos = Object.keys(validarMensagens(valores, limites));

    if (invalidos.length > 0) {
      setMostrarErros(true);
      focusFirstInvalidField(event.currentTarget, invalidos);

      return;
    }

    mutacao.mutate(corpoDasMensagens(valores), {
      onSuccess: (dados) => {
        const gravados = valoresDasMensagens(dados);

        setSalvo(gravados);
        setValores(gravados);
        setMostrarErros(false);
        setAviso(T.salvo);
      },
    });
  }

  return (
    <Card className="overflow-hidden p-0" layout="plain">
      <Form className="grid" noValidate onSubmit={handleSubmit}>
        <div className="grid gap-5 p-5">
          <StatusToast message={aviso} onDismiss={() => setAviso('')} />

          {CAMPOS_DE_TEXTO.map((campo) => (
            <div className="grid gap-1.5" key={campo}>
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor={`${id}-${campo}`}>{T.campos[campo].rotulo}</Label>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {T.contador(valores[campo].length, limites.texto)}
                </span>
              </div>
              <Textarea
                aria-describedby={`${id}-${campo}-ajuda ${id}-${campo}-erro`}
                aria-invalid={erros[campo] ? true : undefined}
                className="field-sizing-fixed h-28 resize-none"
                id={`${id}-${campo}`}
                name={campo}
                onChange={(evento) => alterar(campo, evento.target.value)}
                value={valores[campo]}
              />
              <p className="text-xs text-muted-foreground" id={`${id}-${campo}-ajuda`}>
                {T.campos[campo].ajuda}
              </p>
              <FieldError id={`${id}-${campo}-erro`} message={erros[campo]} />
            </div>
          ))}

          <div className="grid gap-1.5">
            <Label htmlFor={`${id}-horas`}>{T.horas}</Label>
            <Input
              aria-describedby={`${id}-horas-ajuda ${id}-horas-erro`}
              aria-invalid={erros.inatividadeHoras ? true : undefined}
              className="w-40 tabular-nums"
              id={`${id}-horas`}
              inputMode="numeric"
              name="inatividadeHoras"
              onChange={(evento) => alterar('inatividadeHoras', evento.target.value)}
              value={valores.inatividadeHoras}
            />
            <p className="text-xs text-muted-foreground" id={`${id}-horas-ajuda`}>
              {T.ajudaHoras(limites.horasMinimo, limites.horasMaximo)}
            </p>
            <FieldError id={`${id}-horas-erro`} message={erros.inatividadeHoras} />
          </div>
        </div>

        <RodapeDoHorario
          erro={mutacao.error}
          onDescartar={descartar}
          rotuloDescartar={T.descartar}
          rotuloSalvar={T.salvar}
          salvando={mutacao.isPending}
          sujo={sujo}
        />
      </Form>
    </Card>
  );
}

/**
 * @param {{ onSujoChange?: (sujo: boolean) => void }} props  avisa a página quando há texto não salvo.
 */
export function MensagensAutomaticas({ onSujoChange }) {
  const { data, isPending, error } = useMensagensAutomaticas();
  const idTitulo = useId();
  let conteudo = null;

  if (error) {
    conteudo = isAccessError(error) ? (
      <AcessoIndisponivel error={error} />
    ) : (
      <ApiErrorAlert error={error} />
    );
  } else if (data?.limites) {
    conteudo = <Formulario inicial={data} onSujoChange={onSujoChange} />;
  }

  return (
    <section aria-labelledby={idTitulo} className="mt-8 grid gap-3">
      <div className="grid gap-1">
        <h3 className="text-sm font-semibold tracking-tight" id={idTitulo}>
          {T.titulo}
        </h3>
        <p className="text-sm text-muted-foreground">{T.descricao}</p>
      </div>
      <AsyncContent
        loading={isPending && !error}
        skeleton={
          <div aria-busy="true" role="status">
            <span className="sr-only">{T.carregando}</span>
            <Skeleton className="h-48 w-full rounded-xl" />
          </div>
        }
      >
        {conteudo}
      </AsyncContent>
    </section>
  );
}
