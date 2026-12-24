/**
 * @file Uma opção da lista. "Ativa" salva na hora; desativar some dos seletores, mas o lead que
 * já a tem continua mostrando (com o selo "inativa"). O 409 de "último status da categoria"
 * aparece na própria linha.
 */
import { Pencil } from 'lucide-react';

import { FieldError } from '@/components/field-error';
import { Surge } from '@/components/motion/surge';
import { Switch } from '@/components/ui/switch';
import { TableCell, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { toApiError } from '@/services/api';

import { useAtualizarOpcao } from '../../hooks/use-listas';
import { motivoNaoExclui } from '../../lib/listas';
import { EM_CARTOES } from '../../lib/tabela-em-cartoes';
import { BotaoIcone } from '../botao-icone';
import { MenuExcluir } from '../menu-excluir';
import { OpcaoBadge } from '../opcao-badge';
import { BotoesOrdem } from '../ordenavel/botoes-ordem';
import { PuxadorOrdem } from '../ordenavel/puxador-ordem';
import { useLinhaOrdenavel } from '../ordenavel/use-linha-ordenavel';

/**
 * Uma opção da lista. "Ativa" salva na hora; desativar some dos seletores,
 * mas o lead que já a tem continua mostrando (com o selo "inativa"). O 409
 * de "último status da categoria" aparece na própria linha.
 *
 * @param {{
 *   tipo: string,
 *   opcao: import('../../lib/listas').OpcaoConfigurada,
 *   indice: number,
 *   total: number,
 *   ordemOcupada: boolean,
 *   onMover: (de: number, para: number) => void,
 *   onEditar: (opcao: import('../../lib/listas').OpcaoConfigurada) => void,
 *   onExcluir: (opcao: import('../../lib/listas').OpcaoConfigurada) => void,
 *   onSalvo?: (mensagem: string) => void,
 * }} props
 */
export function LinhaOpcao({
  tipo,
  opcao,
  indice,
  total,
  ordemOcupada,
  onMover,
  onEditar,
  onExcluir,
  onSalvo,
}) {
  const atualizar = useAtualizarOpcao();
  const { linha, puxador } = useLinhaOrdenavel(opcao.id, ordemOcupada);
  const ativo = atualizar.isPending ? atualizar.variables.parcial.ativo : opcao.ativo;
  const idBase = `opcao-${opcao.id}`;
  const motivoExcluir = motivoNaoExclui(opcao);

  return (
    <TableRow
      {...linha}
      className={cn(EM_CARTOES.linha, linha.className)}
      data-item-animado={opcao.id}
    >
      <TableCell className={cn('pr-0', EM_CARTOES.celula)}>
        <PuxadorOrdem {...puxador} rotulo={opcao.label} />
      </TableCell>

      {/* No cartão, o nome fica com o resto da linha do puxador (3,5rem); o que sobra vai abaixo. */}
      <TableCell
        className={cn(
          'whitespace-normal',
          EM_CARTOES.celula,
          'max-md:grow max-md:basis-[calc(100%-3.5rem)]',
        )}
      >
        <OpcaoBadge cortar opcao={{ ...opcao, ativo }} />
        <Surge gap={0} visivel={Boolean(atualizar.error)}>
          <FieldError
            className="pt-1"
            message={atualizar.error ? toApiError(atualizar.error).message : null}
          />
        </Surge>
      </TableCell>

      <TableCell className={cn('text-right text-xs tabular-nums', EM_CARTOES.celula)}>
        {opcao.usos.toLocaleString('pt-BR')}
        <span className={EM_CARTOES.rotulo}> {opcao.usos === 1 ? 'lead' : 'leads'}</span>
      </TableCell>

      <TableCell className={cn('text-center', EM_CARTOES.celula, EM_CARTOES.comRotulo)}>
        <span aria-hidden="true" className={EM_CARTOES.rotulo}>
          Ativa
        </span>
        <Switch
          aria-label={`Ativa: ${opcao.label}`}
          checked={ativo}
          className="align-middle"
          disabled={atualizar.isPending}
          id={`${idBase}-ativa`}
          onCheckedChange={(proximo) =>
            atualizar.mutate(
              { tipo, id: opcao.id, parcial: { ativo: proximo } },
              {
                onSuccess: () =>
                  onSalvo?.(proximo ? `"${opcao.label}" ativada.` : `"${opcao.label}" desativada.`),
              },
            )
          }
        />
      </TableCell>

      <TableCell
        className={cn('text-right whitespace-nowrap', EM_CARTOES.celula, 'max-md:ml-auto')}
      >
        <BotoesOrdem
          desabilitado={ordemOcupada}
          indice={indice}
          onMover={onMover}
          rotulo={opcao.label}
          total={total}
        />
        <BotaoIcone
          icone={Pencil}
          onClick={() => onEditar(opcao)}
          rotulo={`Editar ${opcao.label}`}
        />
        <MenuExcluir motivo={motivoExcluir} nome={opcao.label} onExcluir={() => onExcluir(opcao)} />
      </TableCell>
    </TableRow>
  );
}
