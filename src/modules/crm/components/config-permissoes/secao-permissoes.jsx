/**
 * @file Configurações › Permissões por campo (`crm.permissoes`, DONO/MASTER): o que cada papel
 * configurável edita, só vê ou nem vê. DONO e MASTER sempre veem e editam tudo.
 */
import { useState } from 'react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { BarraSalvarConfig } from '@/components/barra-salvar-config';
import { FieldError } from '@/components/field-error';
import { TableSkeleton } from '@/components/loading-skeletons';
import { Surge } from '@/components/motion/surge';
import { SelectSimples } from '@/components/select-simples';
import { TextoCortado } from '@/components/texto-cortado';
import { Card } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Table, TableBody, TableCell, TableColumnsHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/hooks/useAuth';
import { temFeature } from '@/lib/acesso';
import { cn } from '@/lib/utils';
import { ACCESS_ERROR_CODES, isAccessError, toApiError } from '@/services/api';

import { CAMADA, CRM_FEATURES, PAPEIS_PERMISSAO, ROTULOS_ACESSO } from '../../constants';
import { usePermissoes, useSalvarPermissoes } from '../../hooks/use-permissoes';
import { useRegistrarRascunhoConfig } from '../../hooks/use-rascunho-config';
import { modeloDasPermissoes } from '../../lib/modelos-de-tabela';
import {
  avisosDaMatriz,
  campoTravado,
  errosDasPermissoes,
  MENSAGENS_PERMISSOES,
  permissoesMudaram,
  permissoesParaEnvio,
  rotuloDoPapel,
  validarPermissoes,
  valoresDasPermissoes,
} from '../../lib/permissoes';
import { EM_CARTOES } from '../../lib/tabela-em-cartoes';
import { AvisoDaSecao } from '../aviso-da-secao';
import { ControleTravado } from '../controle-travado';
import { SeloSensivel } from '../selo-sensivel';

const OPCOES_ACESSO = Object.entries(ROTULOS_ACESSO).map(([valor, rotulo]) => ({ valor, rotulo }));
const SEM_ERROS = Object.freeze({ porCampo: {}, porPapel: {}, outros: [] });

const modeloDaMatriz = (papeis) =>
  modeloDasPermissoes(papeis.map((papel) => ({ id: papel, rotulo: rotuloDoPapel(papel) })));

/** Cada flag é uma coluna: dá para saber quais virão antes da resposta. */
const papeisEsperados = (user) => [
  ...(temFeature(user, CRM_FEATURES.PERMISSOES) ? [PAPEIS_PERMISSAO.OPERADOR] : []),
  ...(temFeature(user, CRM_FEATURES.ASSISTENTE) ? [PAPEIS_PERMISSAO.BOT] : []),
];

/**
 * O rascunho da matriz. Montado com `key` pela resposta: depois de salvar,
 * ela vira a base e o form recomeça limpo.
 */
function FormPermissoes({ config, onSalvo }) {
  const [valores, setValores] = useState(() => valoresDasPermissoes(config));
  const [erros, setErros] = useState(SEM_ERROS);
  const salvar = useSalvarPermissoes();
  const modelo = modeloDaMatriz(config.papeis);
  const mudou = permissoesMudaram(valores, config);

  useRegistrarRascunhoConfig(mudou);

  const errosDePapel = Object.entries(erros.porPapel);
  const comErroMapeado =
    errosDePapel.length > 0 || Object.keys(erros.porCampo).length > 0 || erros.outros.length > 0;

  function alterar(papel, campoId, acesso) {
    setValores((atuais) => ({ ...atuais, [papel]: { ...atuais[papel], [campoId]: acesso } }));
    setErros(SEM_ERROS);

    if (salvar.error) {
      salvar.reset();
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    const locais = validarPermissoes(valores, config);

    if (Object.keys(locais).length > 0) {
      setErros({ ...SEM_ERROS, porPapel: locais });

      return;
    }

    salvar.mutate(permissoesParaEnvio(valores), {
      onSuccess: () => onSalvo('Permissões salvas.'),
      onError: (erro) => {
        const apiError = toApiError(erro);

        // A flag de uma coluna caiu: o hook recarrega a matriz (a coluna some).
        if (apiError.code === ACCESS_ERROR_CODES.FEATURE_NOT_ENABLED) {
          onSalvo(MENSAGENS_PERMISSOES.FLAG_DESLIGADA);

          return;
        }

        setErros(errosDasPermissoes(apiError.fields, config.papeis));
      },
    });
  }

  return (
    <Form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
      <Surge primeiro visivel={errosDePapel.length > 0 || erros.outros.length > 0}>
        <ul
          className="grid gap-1 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          {errosDePapel.map(([papel, mensagem]) => (
            <li key={papel}>
              {rotuloDoPapel(papel)}: {mensagem}
            </li>
          ))}
          {erros.outros.map((mensagem) => (
            <li key={mensagem}>{mensagem}</li>
          ))}
        </ul>
      </Surge>

      <Card layout="plain" aria-busy={salvar.isPending} className="overflow-x-auto">
        <Table className={EM_CARTOES.tabela} modelo={modelo}>
          <TableColumnsHeader modelo={modelo} />
          <TableBody>
            {config.campos.map((campo) => (
              <TableRow className={EM_CARTOES.linha} key={campo.id}>
                <TableCell className={cn('whitespace-normal', EM_CARTOES.celula, 'max-md:w-full')}>
                  <span className="flex items-center gap-2">
                    <TextoCortado className="text-sm md:truncate">{campo.label}</TextoCortado>
                    {campo.sensivel && <SeloSensivel className="shrink-0" />}
                    {campo.camada === CAMADA.CAMADA_3 && (
                      <span className="shrink-0 text-2xs text-muted-foreground">personalizado</span>
                    )}
                  </span>
                </TableCell>
                {config.papeis.map((papel) => {
                  const id = `permissao-${papel}-${campo.id}`;
                  const motivoId = `${id}-motivo`;
                  const erroId = `${id}-erro`;
                  const erro = erros.porCampo[campo.id]?.[papel] ?? null;
                  const travado = campoTravado(campo, papel);

                  return (
                    <TableCell className={EM_CARTOES.celula} key={papel}>
                      <span aria-hidden="true" className={cn('block', EM_CARTOES.rotulo)}>
                        {rotuloDoPapel(papel)}
                      </span>
                      <ControleTravado
                        motivo={travado ? MENSAGENS_PERMISSOES.SEMPRE_EDITAVEL : null}
                        motivoId={motivoId}
                      >
                        <SelectSimples
                          aria-describedby={
                            [travado && motivoId, erro && erroId].filter(Boolean).join(' ') ||
                            undefined
                          }
                          aria-invalid={erro ? true : undefined}
                          aria-label={`${campo.label}: acesso do ${rotuloDoPapel(papel)}`}
                          className={travado ? 'pointer-events-none w-28 sm:w-40' : 'w-28 sm:w-40'}
                          disabled={travado || salvar.isPending}
                          id={id}
                          onChange={(acesso) => acesso && alterar(papel, campo.id, acesso)}
                          opcoes={OPCOES_ACESSO}
                          value={valores[papel]?.[campo.id] ?? ''}
                        />
                      </ControleTravado>
                      <Surge gap={0} visivel={Boolean(erro)}>
                        <FieldError className="pt-1" id={erroId} message={erro} />
                      </Surge>
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Surge gap={4} visivel={Boolean(salvar.error) && !comErroMapeado}>
        <ApiErrorAlert error={salvar.error} id="permissoes-erro" title="Não foi possível salvar" />
      </Surge>

      <BarraSalvarConfig
        mudou={mudou}
        onDescartar={() => {
          setValores(valoresDasPermissoes(config));
          setErros(SEM_ERROS);
          salvar.reset();
        }}
        salvando={salvar.isPending}
      />
    </Form>
  );
}

/**
 * Configurações › Permissões por campo (DONO/MASTER): o que cada papel
 * configurável edita, só vê ou nem vê. As colunas são as de `papeis`:
 * Operador com `crm.permissoes`, Assistente com `crm.assistente` (pode vir
 * só uma). DONO e MASTER sempre veem e editam tudo.
 */
export function SecaoPermissoes() {
  const { user } = useAuth();
  const permissoesQuery = usePermissoes();
  const [aviso, setAviso] = useState(null);
  const erro = permissoesQuery.error;
  // Só o que chegou depois do esqueleto esmaece: com o cache, a troca de seção já anima.
  const [esperou] = useState(permissoesQuery.isPending);

  if (isAccessError(erro)) {
    return <AcessoIndisponivel error={erro} />;
  }

  if (erro) {
    return <ApiErrorAlert error={erro} id="permissoes-carregar-erro" />;
  }

  const config = permissoesQuery.data;
  const papeis = config?.papeis ?? papeisEsperados(user);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid max-w-2xl gap-1 text-sm text-muted-foreground">
        <p>
          Defina por papel se cada campo pode ser{' '}
          <strong className="font-medium text-foreground">editado</strong>,{' '}
          <strong className="font-medium text-foreground">visto</strong> ou fica{' '}
          <strong className="font-medium text-foreground">oculto</strong>.
        </p>
        {avisosDaMatriz(papeis).map((textoAviso) => (
          <p key={textoAviso}>{textoAviso}</p>
        ))}
      </div>

      <AvisoDaSecao mensagem={aviso} />

      {config ? (
        <div className={esperou ? 'flow-aparece' : undefined}>
          <FormPermissoes config={config} key={JSON.stringify(config)} onSalvo={setAviso} />
        </div>
      ) : (
        <TableSkeleton label="Carregando permissões…" modelo={modeloDaMatriz(papeis)} />
      )}
    </div>
  );
}
