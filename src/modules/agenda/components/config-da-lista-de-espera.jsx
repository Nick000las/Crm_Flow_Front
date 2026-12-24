/**
 * @file Configuração dos avisos da lista de espera (S3-B02), só para o DONO: avisos ligados,
 * pessoas por vez, janela de resposta, validade e o template aprovado na Meta, com o texto
 * sugerido para cadastrar.
 */
import { useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { BarraSalvarConfig } from '@/components/barra-salvar-config';
import { CampoForm } from '@/components/campo-form';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';

import {
  useConfiguracaoDaListaDeEspera,
  useSalvarConfiguracaoDaListaDeEspera,
} from '../hooks/use-lista-de-espera';
import {
  corpoDaConfiguracao,
  validarConfiguracao,
  valoresDaConfiguracao,
} from '../lib/lista-de-espera';
import { TEXTOS_LISTA_DE_ESPERA } from '../lib/lista-de-espera-textos';
import { ErroDaSecao } from './cadastro/secao-do-cadastro';

const T = TEXTOS_LISTA_DE_ESPERA.config;

/**
 * @param {{ id: string, rotulo: string, valor: string, erro?: string,
 *   onChange: (valor: string) => void, inputMode?: string }} props
 */
function Campo({ id, rotulo, valor, erro, onChange, inputMode }) {
  return (
    <CampoForm erro={erro} id={id} label={rotulo}>
      {(controle) => (
        <Input
          {...controle}
          inputMode={inputMode}
          onChange={(evento) => onChange(evento.target.value)}
          value={valor}
        />
      )}
    </CampoForm>
  );
}

/** @param {{ onAviso: (aviso: string) => void }} props */
export function ConfigDaListaDeEspera({ onAviso }) {
  const lida = useConfiguracaoDaListaDeEspera({ enabled: true });

  if (lida.error && !lida.data) {
    return <ErroDaSecao erro={lida.error} onTentar={() => void lida.refetch()} titulo={T.erro} />;
  }

  if (!lida.data) {
    return <Skeleton className="h-40 w-full" />;
  }

  return <FormularioDaListaDeEspera dados={lida.data} onAviso={onAviso} />;
}

/**
 * O formulário, já com a configuração lida (o estado nasce dela).
 *
 * @param {{
 *   dados: import('../api/lista-de-espera.api').ConfiguracaoDaListaDoTenant,
 *   onAviso: (aviso: string) => void,
 * }} props
 */
function FormularioDaListaDeEspera({ dados, onAviso }) {
  const prefixo = useId();
  const gravar = useSalvarConfiguracaoDaListaDeEspera();
  const [valores, setValores] = useState(() => valoresDaConfiguracao(dados.configuracao));
  const salvos = valoresDaConfiguracao(dados.configuracao);
  const mudou = Object.keys(salvos).some((campo) => salvos[campo] !== valores[campo]);
  const [mostrarErros, setMostrarErros] = useState(false);
  const { opcoes, templateSugerido } = dados;
  const erros = validarConfiguracao(valores, opcoes);
  const visiveis = mostrarErros ? erros : {};
  const alterar = (parte) => setValores((atual) => ({ ...atual, ...parte }));

  function salvar(evento) {
    evento.preventDefault();

    if (Object.keys(erros).length > 0) {
      setMostrarErros(true);

      return;
    }

    gravar.mutate(corpoDaConfiguracao(valores), {
      onSuccess: (resposta) => {
        setValores(valoresDaConfiguracao(resposta.configuracao));
        setMostrarErros(false);
        onAviso(T.salvo);
      },
    });
  }

  return (
    <Card
      className="flow-aparece grid grid-cols-[minmax(0,1fr)] gap-5 p-5 wrap-anywhere"
      layout="plain"
    >
      <div className="grid gap-1">
        <h2 className="text-base font-semibold">{T.titulo}</h2>
        <p className="max-w-prose text-sm text-muted-foreground">{T.descricao}</p>
      </div>

      <Form className="grid gap-5" noValidate onSubmit={salvar}>
        {gravar.error && <ApiErrorAlert error={gravar.error} />}

        <div className="flex items-start gap-3">
          <Switch
            aria-describedby={`${prefixo}-ativos-ajuda`}
            aria-label={T.ativos}
            checked={valores.avisosAtivos}
            onCheckedChange={(avisosAtivos) => alterar({ avisosAtivos })}
          />
          <div className="grid gap-0.5">
            <span aria-hidden="true" className="text-sm leading-snug font-medium">
              {T.ativos}
            </span>
            <span className="text-xs text-muted-foreground" id={`${prefixo}-ativos-ajuda`}>
              {T.ativosAjuda}
            </span>
          </div>
        </div>

        <div className="grid items-start gap-4 sm:grid-cols-3 [&>*>label]:leading-snug sm:[&>*>label]:items-end sm:max-lg:[&>*>label]:min-h-10">
          <Campo
            erro={visiveis.lote}
            id={`${prefixo}-lote`}
            inputMode="numeric"
            onChange={(lote) => alterar({ lote })}
            rotulo={T.lote}
            valor={valores.lote}
          />
          <Campo
            erro={visiveis.janelaRespostaMinutos}
            id={`${prefixo}-janela`}
            inputMode="numeric"
            onChange={(janelaRespostaMinutos) => alterar({ janelaRespostaMinutos })}
            rotulo={T.janela}
            valor={valores.janelaRespostaMinutos}
          />
          <Campo
            erro={visiveis.validadeDias}
            id={`${prefixo}-validade`}
            inputMode="numeric"
            onChange={(validadeDias) => alterar({ validadeDias })}
            rotulo={T.validade}
            valor={valores.validadeDias}
          />
        </div>

        <div className="flex flex-col gap-3">
          <div className="grid gap-1">
            <p className="text-sm font-medium">{T.templateTitulo}</p>
            <p className="max-w-prose text-xs text-muted-foreground">{T.templateAjuda}</p>
          </div>
          <div className="surface-subtle grid gap-1 px-4 py-3 text-xs">
            <p className="font-medium">{T.sugerido}</p>
            <p className="text-muted-foreground">
              {T.nomeSugerido(templateSugerido.nome, templateSugerido.idioma)}
            </p>
            <p className="text-muted-foreground">{templateSugerido.corpo}</p>
            <div>
              <Button
                onClick={() =>
                  alterar({
                    templateNome: templateSugerido.nome,
                    templateIdioma: templateSugerido.idioma,
                    templateVariaveis: templateSugerido.variaveis.join(', '),
                  })
                }
                size="sm"
                type="button"
                variant="outline"
              >
                {T.usarSugerido}
              </Button>
            </div>
          </div>
          <Recolhivel aberto={Boolean(valores.templateNome)} className="-mt-3">
            <div className="pt-3">
              <p className="text-xs font-medium" role="status">
                {T.emUso(valores.templateNome, valores.templateNome !== salvos.templateNome)}
              </p>
            </div>
          </Recolhivel>
          <details
            className="text-sm"
            open={
              Boolean(
                visiveis.templateNome || visiveis.templateIdioma || visiveis.templateVariaveis,
              ) || undefined
            }
          >
            <summary className="w-fit cursor-pointer rounded-md text-xs font-medium text-muted-foreground outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50">
              {T.avancado}
            </summary>
            <div className="mt-3 grid gap-3">
              <div className="grid items-start gap-4 sm:grid-cols-[2fr_1fr]">
                <Campo
                  erro={visiveis.templateNome}
                  id={`${prefixo}-template-nome`}
                  onChange={(templateNome) => alterar({ templateNome })}
                  rotulo={T.templateNome}
                  valor={valores.templateNome}
                />
                <Campo
                  erro={visiveis.templateIdioma}
                  id={`${prefixo}-template-idioma`}
                  onChange={(templateIdioma) => alterar({ templateIdioma })}
                  rotulo={T.templateIdioma}
                  valor={valores.templateIdioma}
                />
              </div>
              <Campo
                erro={visiveis.templateVariaveis}
                id={`${prefixo}-template-variaveis`}
                onChange={(templateVariaveis) => alterar({ templateVariaveis })}
                rotulo={T.templateVariaveis}
                valor={valores.templateVariaveis}
              />
              <p className="text-xs text-muted-foreground">{T.semTemplate}</p>
            </div>
          </details>
        </div>

        <BarraSalvarConfig
          mudou={mudou}
          onDescartar={() => {
            setValores(salvos);
            setMostrarErros(false);
          }}
          rotuloSalvando={T.salvando}
          rotuloSalvar={T.salvar}
          salvando={gravar.isPending}
        />
      </Form>
    </Card>
  );
}
