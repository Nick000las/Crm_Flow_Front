/**
 * @file Criar uma regra de comissão ou editar o rascunho dela (M7.4). A regra ativa vem da API sem os
 * dados (`rascunho: null`): eles são lidos da versão que está valendo, para o formulário nunca abrir
 * com valores que não são os da regra. Salvar só grava o rascunho; quem ativa é a prévia.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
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
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { criarRegra, salvarRascunho } from '@/modules/regras/api/regras.api';
import { useMutacaoDeRegra, useVersoes } from '@/modules/regras/hooks/use-regras';
import { nomeDuplicado } from '@/modules/regras/lib/regras';
import { ApiError, toApiError } from '@/services/api-error';

import {
  corpoDaRegra,
  NOME_MAX,
  opcoesDoCadastro,
  TIPO_DA_REGRA,
  TIPOS_DE_CALCULO,
  valoresDaRegra,
  VENCIMENTOS,
} from '../../lib/comissao';
import { erroDoCampo, opcoesDe } from '../../lib/formulario';
import { CampoDeDinheiro, CampoDeSelect, CampoDeTexto } from '../campos';

const VERSAO_SUMIU = new ApiError(
  'A versão que está valendo não foi encontrada. Recarregue a página.',
);

function CampoDePercentual(props) {
  return <CampoDeTexto autoComplete="off" inputMode="decimal" {...props} />;
}

function Interruptor({ id, rotulo, ajuda, checked, onChange }) {
  return (
    <div className="flex items-start gap-2">
      <Switch
        aria-describedby={`${id}-ajuda`}
        checked={checked}
        id={id}
        onCheckedChange={onChange}
      />
      <div className="grid gap-0.5">
        <Label htmlFor={id}>{rotulo}</Label>
        <p className="text-xs text-muted-foreground" id={`${id}-ajuda`}>
          {ajuda}
        </p>
      </div>
    </div>
  );
}

function CamposDosLimites({ valores, iniciais, cadastros, alterar, erro }) {
  const { profissionais, classificacoes, categorias } = cadastros;
  const doTipo = (tipo) => (classificacoes ?? []).filter((item) => item.tipo === tipo);
  const limites = [
    {
      campo: 'profissionalId',
      rotulo: 'Pessoa',
      vazio: 'Todas as pessoas',
      itens: profissionais ?? [],
    },
    {
      campo: 'especialidadeId',
      rotulo: 'Especialidade',
      vazio: 'Todas',
      itens: doTipo('especialidade'),
    },
    { campo: 'convenioId', rotulo: 'Convênio', vazio: 'Todos', itens: doTipo('convenio') },
    {
      campo: 'categoriaId',
      rotulo: 'Categoria da receita',
      vazio: 'Todas',
      itens: (categorias ?? []).filter(({ tipo }) => tipo === 'receita'),
    },
  ];

  return (
    <fieldset className="grid gap-3">
      <legend className="mb-1 text-sm font-medium">Para quem vale</legend>
      <p className="text-xs text-muted-foreground">
        Se mais de uma regra servir, vale só uma, nesta ordem: pessoa, especialidade, convênio,
        categoria e, por último, a geral.
      </p>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        {limites.map(({ campo, rotulo, vazio, itens }) => (
          <CampoDeSelect
            erro={erro(`dados.limites.${campo}`)}
            id={`regra-comissao-${campo}`}
            key={campo}
            onChange={(valor) => alterar({ [campo]: valor })}
            opcoes={opcoesDoCadastro(
              itens,
              itens.find(({ id }) => id === iniciais[campo]),
            )}
            rotulo={rotulo}
            value={valores[campo]}
            vazio={vazio}
          />
        ))}
      </div>
    </fieldset>
  );
}

function CamposDoCalculo({ valores, alterar, erro }) {
  const fixo = valores.calculo === 'fixo';

  return (
    <fieldset className="grid gap-4">
      <legend className="mb-1 text-sm font-medium">Quanto recebe</legend>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <CampoDeSelect
          erro={erro('dados.calculo')}
          id="regra-comissao-calculo"
          onChange={(calculo) => calculo && alterar({ calculo })}
          opcoes={opcoesDe(TIPOS_DE_CALCULO)}
          rotulo="Cálculo"
          value={valores.calculo}
        />
        {fixo ? (
          <CampoDeDinheiro
            ajuda="Por venda. No parcelado, divide-se entre as parcelas."
            erro={erro('dados.calculo.valorCentavos')}
            id="regra-comissao-fixo"
            onChange={(valorFixo) => alterar({ valorFixo })}
            rotulo="Valor (R$)"
            value={valores.valorFixo}
          />
        ) : (
          <CampoDePercentual
            ajuda="Do que o cliente paga. Juros não entram."
            erro={erro('dados.calculo.percentual')}
            id="regra-comissao-percentual"
            onChange={(percentual) => alterar({ percentual })}
            placeholder="40"
            rotulo="Percentual (%)"
            value={valores.percentual}
          />
        )}
      </div>
      {!fixo && (
        <>
          <Interruptor
            ajuda="O custo informado na conta sai antes do percentual."
            checked={valores.abaterCusto}
            id="regra-comissao-custo"
            onChange={(abaterCusto) => alterar({ abaterCusto })}
            rotulo="Descontar o custo"
          />
          <Interruptor
            ajuda="Só nos pagamentos em cartão. Você informa a taxa."
            checked={valores.descontarTaxa}
            id="regra-comissao-taxa"
            onChange={(descontarTaxa) => alterar({ descontarTaxa })}
            rotulo="Descontar a taxa do cartão"
          />
          {valores.descontarTaxa && (
            <div className="grid items-start gap-4 sm:grid-cols-2">
              <CampoDePercentual
                erro={erro('dados.calculo.taxaCartao.credito')}
                id="regra-comissao-credito"
                onChange={(taxaCredito) => alterar({ taxaCredito })}
                rotulo="Taxa no crédito (%)"
                value={valores.taxaCredito}
              />
              <CampoDePercentual
                erro={erro('dados.calculo.taxaCartao.debito')}
                id="regra-comissao-debito"
                onChange={(taxaDebito) => alterar({ taxaDebito })}
                rotulo="Taxa no débito (%)"
                value={valores.taxaDebito}
              />
            </div>
          )}
        </>
      )}
    </fieldset>
  );
}

function CamposDoVencimento({ valores, alterar, erro }) {
  return (
    <fieldset className="grid items-start gap-4 sm:grid-cols-2">
      <legend className="mb-1 text-sm font-medium">Quando a comissão vence</legend>
      <CampoDeSelect
        erro={erro('dados.vencimento')}
        id="regra-comissao-vencimento"
        onChange={(vencimento) => vencimento && alterar({ vencimento })}
        opcoes={opcoesDe(VENCIMENTOS)}
        rotulo="Vencimento"
        value={valores.vencimento}
      />
      {valores.vencimento === 'dias_depois' && (
        <CampoDeTexto
          erro={erro('dados.vencimento.dias')}
          id="regra-comissao-dias"
          inputMode="numeric"
          onChange={(dias) => alterar({ dias })}
          rotulo="Quantos dias"
          value={valores.dias}
        />
      )}
      {valores.vencimento === 'dia_do_mes_seguinte' && (
        <CampoDeTexto
          ajuda="Em mês mais curto, vale o último dia."
          erro={erro('dados.vencimento.dia')}
          id="regra-comissao-dia"
          inputMode="numeric"
          onChange={(dia) => alterar({ dia })}
          rotulo="Dia do mês"
          value={valores.dia}
        />
      )}
    </fieldset>
  );
}

function Formulario({ regra, iniciais, textoOriginal, cadastros, onSalva }) {
  const [valores, setValores] = useState(iniciais);
  const [errosLocais, setErrosLocais] = useState({});
  const salvar = useMutacaoDeRegra((api, corpo) =>
    regra
      ? salvarRascunho(api, regra.id, corpo)
      : criarRegra(api, { tipo: TIPO_DA_REGRA, ...corpo }),
  );
  const erroDaApi = salvar.error ? toApiError(salvar.error) : null;
  const duplicado = nomeDuplicado(erroDaApi) ? erroDaApi.message : null;
  const erro = erroDoCampo({ ...(duplicado && { nome: duplicado }), ...errosLocais }, erroDaApi);
  const alterar = (parcial) => setValores((atuais) => ({ ...atuais, ...parcial }));

  function enviar(event) {
    event.preventDefault();

    const { corpo, erros } = corpoDaRegra(valores);

    setErrosLocais(erros ?? {});

    if (corpo) {
      // O texto só vai quando veio do assistente: é ele que marca a origem da regra.
      salvar.mutate({ ...corpo, ...(textoOriginal && { textoOriginal }) }, { onSuccess: onSalva });
    }
  }

  return (
    <Form className="grid gap-5" noValidate onSubmit={enviar}>
      <CampoDeTexto
        erro={erro('nome')}
        id="regra-comissao-nome"
        maxLength={NOME_MAX}
        onChange={(nome) => alterar({ nome })}
        placeholder="Ex.: Comissão da Ana"
        rotulo="Nome da regra"
        value={valores.nome}
      />
      <CamposDosLimites
        alterar={alterar}
        cadastros={cadastros}
        erro={erro}
        iniciais={iniciais}
        valores={valores}
      />
      <CamposDoCalculo alterar={alterar} erro={erro} valores={valores} />
      <CamposDoVencimento alterar={alterar} erro={erro} valores={valores} />
      {erroDaApi && !duplicado && (
        <ApiErrorAlert error={erroDaApi} title="Não foi possível salvar a regra" />
      )}
      <DialogFooter>
        <DialogClose
          render={<Button disabled={salvar.isPending} type="button" variant="outline" />}
        >
          Cancelar
        </DialogClose>
        <Button loading={salvar.isPending} loadingText="Salvando…" type="submit">
          Salvar e ver prévia
        </Button>
      </DialogFooter>
    </Form>
  );
}

/** Lê os dados da versão ativa antes de abrir o formulário. */
function FormularioDaRegraAtiva({ regra, ...props }) {
  const versoes = useVersoes(regra.id);
  const ativa = versoes.data?.find(({ versao }) => versao === regra.versaoAtiva);

  if (ativa) {
    return (
      <Formulario {...props} iniciais={valoresDaRegra(regra.nome, ativa.dados)} regra={regra} />
    );
  }

  if (versoes.isFetching) {
    return <LoadingState label="Carregando a regra…" />;
  }

  return (
    <ApiErrorAlert error={versoes.error ?? VERSAO_SUMIU} title="Não foi possível abrir a regra" />
  );
}

/**
 * @param {{
 *   aberto: { regra?: any, proposta?: any } | null,
 *   cadastros: { profissionais?: any[], classificacoes?: any[], categorias?: any[] },
 *   onClose: () => void,
 *   onSalva: (regra: any) => void,
 * }} props `proposta`: o que o assistente montou ("Ajustar"), por cima da regra ou numa regra nova
 */
export function RegraDeComissaoDialog({ aberto, cadastros, onClose, onSalva }) {
  const { regra, proposta } = aberto ?? {};
  const comum = { cadastros, onSalva, textoOriginal: proposta?.textoOriginal };
  const dados = proposta?.dados.dados ?? regra?.rascunho;

  return (
    <Dialog onOpenChange={(valor) => !valor && onClose()} open={Boolean(aberto)}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{regra ? 'Editar regra de comissão' : 'Nova regra de comissão'}</DialogTitle>
          <DialogDescription>
            {regra?.versaoAtiva
              ? 'A versão ativa segue valendo até você confirmar a prévia da nova.'
              : 'A regra só passa a valer depois que você confirmar a prévia.'}
          </DialogDescription>
        </DialogHeader>
        {aberto &&
          (regra && !dados ? (
            <FormularioDaRegraAtiva key={regra.id} regra={regra} {...comum} />
          ) : (
            <Formulario
              key={regra?.id ?? 'nova'}
              {...comum}
              iniciais={valoresDaRegra(proposta?.dados.nome ?? regra?.nome, dados)}
              regra={regra}
            />
          ))}
      </DialogContent>
    </Dialog>
  );
}
