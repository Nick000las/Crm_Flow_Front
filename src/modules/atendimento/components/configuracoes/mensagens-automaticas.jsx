/**
 * @file Mensagens automáticas do bot (S1-C09): boas-vindas e encerramento por inatividade em "Jeito de
 * conversar", fora do horário em "Horário". Cada tela edita só os campos dela; os outros vão no corpo
 * como estão gravados. Quem monta já conferiu que é o DONO.
 */
import { useId, useRef, useState } from 'react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { ErroQueAbre } from '@/components/horario-do-dia';
import { AsyncContent } from '@/components/loading-skeletons';
import { Recolhivel } from '@/components/motion/recolhivel';
import { StatusToast } from '@/components/status-toast';
import { Card } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { focusFirstInvalidField } from '@/lib/form-validation';
import { isAccessError } from '@/services/api-error';

import {
  useMensagensAutomaticas,
  useSalvarMensagensAutomaticas,
} from '../../hooks/use-mensagens-automaticas';
import { useRascunhoDaSecao } from '../../hooks/use-rascunho-da-secao';
import {
  corpoDasMensagens,
  validarMensagens,
  valoresDasMensagens,
} from '../../lib/mensagens-automaticas';
import { TEXTOS_MENSAGENS_AUTOMATICAS as T } from '../../lib/mensagens-automaticas-textos';
import { MensagensEsqueleto } from './esqueletos-das-secoes';

/** Montado com os dados carregados: o rascunho nasce deles. */
function Formulario({ inicial, campos, comHoras }) {
  const formRef = useRef(null);
  const { limites } = inicial;
  const id = useId();
  const [salvo, setSalvo] = useState(() => valoresDasMensagens(inicial));
  const [valores, setValores] = useState(salvo);
  const [mostrarErros, setMostrarErros] = useState(false);
  const [aviso, setAviso] = useState('');
  const mutacao = useSalvarMensagensAutomaticas();
  const sujo = JSON.stringify(valores) !== JSON.stringify(salvo);
  const erros = mostrarErros ? validarMensagens(valores, limites) : {};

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

  function salvar() {
    const invalidos = Object.keys(validarMensagens(valores, limites));

    if (invalidos.length > 0) {
      setMostrarErros(true);
      focusFirstInvalidField(formRef.current, invalidos);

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

  useRascunhoDaSecao({ sujo, salvando: mutacao.isPending, salvar, descartar });

  function handleSubmit(event) {
    event.preventDefault();
    salvar();
  }

  return (
    <Card className="overflow-hidden p-0" layout="plain">
      <Form className="grid" noValidate onSubmit={handleSubmit} ref={formRef}>
        <StatusToast message={aviso} onDismiss={() => setAviso('')} />
        <Recolhivel aberto={Boolean(mutacao.error)}>
          <div className="px-5 pt-5">
            <ApiErrorAlert error={mutacao.error} />
          </div>
        </Recolhivel>
        <div className="grid gap-5 p-5">
          {campos.map((campo) => (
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
              <ErroQueAbre id={`${id}-${campo}-erro`} message={erros[campo]} />
            </div>
          ))}

          {comHoras && (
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
              <ErroQueAbre id={`${id}-horas-erro`} message={erros.inatividadeHoras} />
            </div>
          )}
        </div>
      </Form>
    </Card>
  );
}

/**
 * @param {{
 *   campos: ('boasVindas' | 'foraDoHorario' | 'inatividade')[],
 *   titulo: string,
 *   descricao: string,
 *   comHoras?: boolean,
 * }} props `comHoras`: mostra o prazo do encerramento por inatividade.
 */
export function MensagensAutomaticas({ campos, titulo, descricao, comHoras = false }) {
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
    conteudo = <Formulario campos={campos} comHoras={comHoras} inicial={data} />;
  }

  return (
    <section aria-labelledby={idTitulo} className="grid gap-3">
      <div className="grid gap-1">
        <h3 className="text-sm font-semibold" id={idTitulo}>
          {titulo}
        </h3>
        <p className="text-sm text-muted-foreground">{descricao}</p>
      </div>
      <AsyncContent
        loading={isPending && !error}
        skeleton={
          <MensagensEsqueleto campos={campos.length} horas={comHoras} label={T.carregando} />
        }
      >
        {conteudo}
      </AsyncContent>
    </section>
  );
}
