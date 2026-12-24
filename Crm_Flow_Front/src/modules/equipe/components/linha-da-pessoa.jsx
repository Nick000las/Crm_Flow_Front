/**
 * @file Uma pessoa na lista da equipe (U1), com as ações que a situação dela permite.
 */
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TableCell, TableRow } from '@/components/ui/table';
import { rotuloDoRole } from '@/lib/roles';

import { descreverConvite, descreverSituacao } from '../lib/equipe';
import { BotaoReenviar } from './botao-reenviar';

const BOTOES = [
  { acao: 'editar', rotulo: 'Editar', variante: 'outline' },
  { acao: 'reativar', rotulo: 'Reativar', variante: 'outline' },
  { acao: 'cancelar', rotulo: 'Cancelar convite', complemento: ' de ', variante: 'ghost' },
  { acao: 'desativar', rotulo: 'Desativar', variante: 'ghost' },
];

/**
 * @param {{ pessoa: import('../api/equipe.api').Pessoa, ehVoce: boolean, acoes: string[],
 *   comAcoes: boolean, reativando: string | null, onAcao: (acao: string, pessoa: any) => void,
 *   onReenviado: (pessoa: any) => void, onErro: (erro: any) => void }} props
 */
export function LinhaDaPessoa({
  pessoa,
  ehVoce,
  acoes,
  comAcoes,
  reativando,
  onAcao,
  onReenviado,
  onErro,
}) {
  const { rotulo, variante } = descreverSituacao(pessoa.situacao);
  const convite = descreverConvite(pessoa);

  return (
    <TableRow>
      <TableCell className="min-w-48 align-top whitespace-normal">
        <p className="font-medium break-words">
          {pessoa.nome}
          {ehVoce && <span className="font-normal text-muted-foreground"> (você)</span>}
        </p>
        <p className="text-xs break-all text-muted-foreground">{pessoa.email}</p>
      </TableCell>
      <TableCell className="align-top">{rotuloDoRole(pessoa.role)}</TableCell>
      <TableCell className="max-w-80 min-w-52 align-top whitespace-normal">
        <Badge variant={variante}>{rotulo}</Badge>
        {convite && (
          <p
            className={
              convite.falhou
                ? 'mt-1 text-xs font-medium text-destructive'
                : 'mt-1 text-xs text-muted-foreground'
            }
          >
            {convite.texto}
          </p>
        )}
        {pessoa.convite?.convidadoPor && (
          <p className="text-xs text-muted-foreground">
            Convite de {pessoa.convite.convidadoPor.nome}
          </p>
        )}
      </TableCell>
      {comAcoes && (
        <TableCell className="align-top">
          <div className="flex flex-wrap justify-end gap-2">
            {acoes.includes('reenviar') && (
              <BotaoReenviar
                id={pessoa.id}
                onErro={onErro}
                onFeito={() => onReenviado(pessoa)}
                quem={pessoa.nome}
              />
            )}
            {BOTOES.filter(({ acao }) => acoes.includes(acao)).map((botao) => (
              <Button
                disabled={botao.acao === 'reativar' && reativando !== null}
                key={botao.acao}
                loading={botao.acao === 'reativar' && reativando === pessoa.id}
                loadingText="Reativando…"
                onClick={() => onAcao(botao.acao, pessoa)}
                size="sm"
                type="button"
                variant={botao.variante}
              >
                {botao.rotulo}
                <span className="sr-only">
                  {botao.complemento ?? ' '}
                  {pessoa.nome}
                </span>
              </Button>
            ))}
          </div>
        </TableCell>
      )}
    </TableRow>
  );
}
