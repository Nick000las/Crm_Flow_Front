/**
 * @file Uma linha da matriz: em que telas o campo aparece, se é obrigatório e a posição. Cada
 * checkbox salva na hora (`PUT` parcial); enquanto salva, a linha mostra o valor pedido e
 * trava.
 */
import { Pencil } from 'lucide-react';

import { FieldError } from '@/components/field-error';
import { Surge } from '@/components/motion/surge';
import { TextoCortado } from '@/components/texto-cortado';
import { TableCell, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { toApiError } from '@/services/api';

import { CAMADA, ROTULOS_CONTEXTO, ROTULOS_TIPO } from '../../constants';
import { useAtualizarCampoConfigurado } from '../../hooks/use-configuracoes-campos';
import { bloqueios, CONTEXTOS, parcialDeVisibilidade } from '../../lib/configuracoes-campos';
import { EM_CARTOES_PELO_CONTEINER as EM_CARTOES } from '../../lib/tabela-em-cartoes';
import { BotaoIcone } from '../botao-icone';
import { MenuExcluir } from '../menu-excluir';
import { BotoesOrdem } from '../ordenavel/botoes-ordem';
import { PuxadorOrdem } from '../ordenavel/puxador-ordem';
import { useLinhaOrdenavel } from '../ordenavel/use-linha-ordenavel';
import { CheckboxDaMatriz } from './checkbox-da-matriz';

const CELULA_DA_MATRIZ = cn(
  'text-center',
  EM_CARTOES.celula,
  EM_CARTOES.comRotulo,
  '@max-3xl:order-1',
);

/** As células fixas têm fundo próprio: sem isto, o destaque da linha arrastada falharia nelas. */
const FUNDO_NO_ARRASTE = '[tr.bg-muted>&]:bg-muted';

const CAMPOS_DO_ERRO = Object.freeze(['visibilidade', 'obrigatorio', 'label', 'sensivel']);

/** Mensagem do 400 por campo (`fields.visibilidade` etc.), senão a geral. */
function mensagemDoErro(error) {
  const apiError = toApiError(error);
  const doCampo = CAMPOS_DO_ERRO.map((chave) => apiError.fields[chave]?.[0]).find(Boolean);

  return doCampo ?? apiError.message;
}

/**
 * Uma linha da matriz: em que telas o campo aparece, se é obrigatório e a
 * posição. Cada checkbox salva na hora (`PUT` parcial); enquanto salva, a
 * linha mostra o valor pedido e trava.
 *
 * @param {{
 *   campo: import('../../types').CampoConfigurado,
 *   indice: number,
 *   total: number,
 *   ordemOcupada: boolean,
 *   onMover: (de: number, para: number) => void,
 *   onEditar: (campo: import('../../types').CampoConfigurado) => void,
 *   onExcluir: (campo: import('../../types').CampoConfigurado) => void,
 *   onSalvo?: (mensagem: string) => void,
 * }} props
 */
export function LinhaCampo({
  campo,
  indice,
  total,
  ordemOcupada,
  onMover,
  onEditar,
  onExcluir,
  onSalvo,
}) {
  const atualizar = useAtualizarCampoConfigurado();
  const { linha, puxador } = useLinhaOrdenavel(campo.id, ordemOcupada);

  // Enquanto o PUT não volta, mostra o que foi pedido (sem "piscar" de volta).
  const pedido = atualizar.isPending ? atualizar.variables.parcial : {};
  const exibido = {
    ...campo,
    obrigatorio: pedido.obrigatorio ?? campo.obrigatorio,
    sensivel: pedido.sensivel ?? campo.sensivel,
    visibilidade: { ...campo.visibilidade, ...pedido.visibilidade },
  };
  const travas = bloqueios(exibido);
  const personalizado = campo.camada === CAMADA.CAMADA_3;
  const idBase = `config-campo-${campo.id}`;
  const erroId = `${idBase}-erro`;

  function salvar(parcial) {
    atualizar.mutate(
      { id: campo.id, parcial },
      { onSuccess: () => onSalvo?.(`Campo "${campo.label}" salvo.`) },
    );
  }

  return (
    <TableRow
      {...linha}
      data-item-animado={campo.id}
      className={cn(EM_CARTOES.linha, linha.className)}
    >
      <TableCell className={cn('pr-0', EM_CARTOES.celula)}>
        <PuxadorOrdem {...puxador} rotulo={campo.label} />
      </TableCell>

      <TableCell
        className={cn(
          'sticky left-0 z-10 bg-card whitespace-normal',
          FUNDO_NO_ARRASTE,
          EM_CARTOES.celula,
          '@max-3xl:flex-1',
        )}
      >
        <TextoCortado className="block font-medium @3xl:truncate">{campo.label}</TextoCortado>
        <Surge gap={0} visivel={Boolean(campo.labelPadrao && campo.label !== campo.labelPadrao)}>
          <TextoCortado className="block text-2xs text-muted-foreground @3xl:truncate">
            Padrão: {campo.labelPadrao}
          </TextoCortado>
        </Surge>
        <Surge gap={0} visivel={Boolean(atualizar.error)}>
          <FieldError
            className="pt-1"
            id={erroId}
            message={atualizar.error ? mensagemDoErro(atualizar.error) : null}
          />
        </Surge>
      </TableCell>

      <TableCell
        className={cn(
          'text-sm whitespace-nowrap',
          EM_CARTOES.celula,
          '@max-3xl:order-1 @max-3xl:w-full',
        )}
      >
        {ROTULOS_TIPO[campo.tipo] ?? campo.tipo}
        <span className="meta-label block text-muted-foreground @max-3xl:ml-2 @max-3xl:inline">
          {personalizado ? 'Personalizado' : 'Sistema'}
        </span>
      </TableCell>

      {CONTEXTOS.map((contexto) => (
        <TableCell className={CELULA_DA_MATRIZ} key={contexto}>
          <span aria-hidden="true" className={EM_CARTOES.rotulo}>
            {ROTULOS_CONTEXTO[contexto]}
          </span>
          <CheckboxDaMatriz
            checked={exibido.visibilidade[contexto]}
            id={`${idBase}-${contexto}`}
            motivo={travas.visibilidade[contexto]}
            ocupado={atualizar.isPending}
            onChange={(ligado) => salvar(parcialDeVisibilidade(contexto, ligado))}
            rotulo={`${ROTULOS_CONTEXTO[contexto]}: ${campo.label}`}
          />
        </TableCell>
      ))}

      <TableCell className={CELULA_DA_MATRIZ}>
        <span aria-hidden="true" className={EM_CARTOES.rotulo}>
          Obrigatório
        </span>
        <CheckboxDaMatriz
          checked={exibido.obrigatorio}
          id={`${idBase}-obrigatorio`}
          motivo={travas.obrigatorio}
          ocupado={atualizar.isPending}
          onChange={(obrigatorio) => salvar({ obrigatorio })}
          rotulo={`Obrigatório: ${campo.label}`}
        />
      </TableCell>

      <TableCell className={CELULA_DA_MATRIZ}>
        <span aria-hidden="true" className={EM_CARTOES.rotulo}>
          Sensível
        </span>
        <CheckboxDaMatriz
          checked={Boolean(exibido.sensivel)}
          id={`${idBase}-sensivel`}
          motivo={travas.sensivel}
          ocupado={atualizar.isPending}
          onChange={(sensivel) => salvar({ sensivel })}
          rotulo={`Sensível: ${campo.label}`}
        />
      </TableCell>

      <TableCell
        className={cn(
          'bg-card text-right whitespace-nowrap @5xl:sticky @5xl:right-0 @5xl:z-10',
          FUNDO_NO_ARRASTE,
          EM_CARTOES.celula,
        )}
      >
        <BotoesOrdem
          desabilitado={ordemOcupada}
          indice={indice}
          onMover={onMover}
          rotulo={campo.label}
          total={total}
        />
        <BotaoIcone
          disabled={Boolean(travas.renomear)}
          icone={Pencil}
          onClick={() => onEditar(campo)}
          rotulo={
            travas.renomear ?? (personalizado ? `Editar ${campo.label}` : `Renomear ${campo.label}`)
          }
        />
        {personalizado && <MenuExcluir nome={campo.label} onExcluir={() => onExcluir(campo)} />}
      </TableCell>
    </TableRow>
  );
}
