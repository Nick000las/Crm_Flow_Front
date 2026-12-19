/**
 * @file Campos da regra de lembrete por WhatsApp (Negócio M6.3): o template aprovado, a prévia do
 * corpo e o que vai em cada variável. A posição que o template já liga a um campo da pessoa
 * (`posicoesComCampo`) não precisa de valor; as outras precisam.
 */
import { TriangleAlert } from 'lucide-react';

import { FieldError } from '@/components/field-error';
import { Alert } from '@/components/ui/alert';

import {
  chaveDaVariavel,
  MENSAGENS_LEMBRETE,
  previaDoTemplate,
  ROTULO_DO_VALOR,
} from '../../lib/lembretes';
import { CampoForm } from '../campo-form';
import { SelectSimples } from '../select-simples';

/**
 * @param {{
 *   valores: { templateId: string, variaveis: Record<string, string> },
 *   template: import('../../api/lembretes.api').TemplateDeLembrete | null,
 *   templates: import('../../api/lembretes.api').TemplateDeLembrete[],
 *   valoresDeVariavel: string[],
 *   templateSumiu: boolean,
 *   erroDe: (campo: string) => string | null | undefined,
 *   onTemplate: (templateId: string) => void,
 *   onVariavel: (posicao: number, valor: string) => void,
 * }} props `templateSumiu`: a regra em edição aponta para um template que não serve mais
 */
export function CamposDoWhatsapp({
  valores,
  template,
  templates,
  valoresDeVariavel,
  templateSumiu,
  erroDe,
  onTemplate,
  onVariavel,
}) {
  const opcoesTemplate = templates.map((item) => ({
    valor: item.id,
    rotulo: `${item.nome} · ${item.categoria}`,
  }));
  const opcoesValor = valoresDeVariavel.map((valor) => ({
    valor,
    rotulo: ROTULO_DO_VALOR[valor] ?? valor,
  }));
  const comCampo = new Set(template?.posicoesComCampo ?? []);

  return (
    <>
      {templateSumiu && (
        <Alert icon={TriangleAlert} variant="warning">
          <p>{MENSAGENS_LEMBRETE.TEMPLATE_INDISPONIVEL}</p>
        </Alert>
      )}

      <CampoForm
        ajuda="Só aparecem os templates aprovados pela Meta, de categoria aceita e de um canal ativo."
        erro={erroDe('templateId')}
        id="regra-templateId"
        label="Template"
        obrigatorio
      >
        {(controle) => (
          <SelectSimples
            {...controle}
            onChange={onTemplate}
            opcoes={opcoesTemplate}
            placeholder="Escolha o template"
            value={template ? valores.templateId : ''}
          />
        )}
      </CampoForm>

      {template && (
        <>
          <div className="grid gap-1.5">
            <p className="text-sm font-medium" id="regra-previa-titulo">
              Prévia da mensagem
            </p>
            <p
              aria-labelledby="regra-previa-titulo"
              className="rounded-lg border border-border/70 bg-surface/60 p-2.5 text-sm whitespace-pre-wrap break-words"
            >
              {previaDoTemplate(template, valores.variaveis)}
            </p>
          </div>

          {template.posicoes.length > 0 && (
            <fieldset className="grid gap-3" aria-describedby="regra-variaveis-erro">
              <legend className="mb-1 text-sm font-medium">O que vai em cada variável</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {template.posicoes.map((posicao) => {
                  const opcional = comCampo.has(posicao);

                  return (
                    <CampoForm
                      ajuda={opcional ? 'O template já preenche com um campo da pessoa.' : null}
                      erro={erroDe(chaveDaVariavel(posicao))}
                      id={`regra-variavel-${posicao}`}
                      key={posicao}
                      label={`Variável {{${posicao}}}`}
                      obrigatorio={!opcional}
                    >
                      {(controle) => (
                        <SelectSimples
                          {...controle}
                          onChange={(valor) => onVariavel(posicao, valor)}
                          opcoes={opcoesValor}
                          placeholder="Escolha o valor"
                          vazio={opcional ? 'Usar o campo do template' : undefined}
                          value={valores.variaveis[String(posicao)] ?? ''}
                        />
                      )}
                    </CampoForm>
                  );
                })}
              </div>
              <FieldError id="regra-variaveis-erro" message={erroDe('variaveis')} />
            </fieldset>
          )}
        </>
      )}
    </>
  );
}
