/**
 * @file Campos da regra de lembrete por e-mail (Negócio M6.2): assunto, texto e os botões que
 * inserem as variáveis no cursor do último campo focado.
 */
import { useRef } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

import { inserirVariavel, LIMITES_LEMBRETE, semQuebraDeLinha } from '../../lib/lembretes';
import { CampoForm } from '../campo-form';

/** O que a variável vira no e-mail, para a dica do botão. */
const DICA_DA_VARIAVEL = Object.freeze({
  '{nome}': 'Primeiro nome do contato',
  '{data}': 'Data da tarefa, no fuso da empresa',
  '{hora}': 'Hora da tarefa, no fuso da empresa',
  '{empresa_tenant}': 'Nome da sua empresa',
});

/**
 * @param {{
 *   valores: { assunto: string, texto: string },
 *   variaveis: string[],
 *   erroDe: (campo: string) => string | null | undefined,
 *   alterar: (campo: 'assunto' | 'texto', valor: string) => void,
 * }} props
 */
export function CamposDoEmail({ valores, variaveis, erroDe, alterar }) {
  const assuntoRef = useRef(null);
  const textoRef = useRef(null);
  const ultimoCampoRef = useRef('texto');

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

  return (
    <>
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
    </>
  );
}
