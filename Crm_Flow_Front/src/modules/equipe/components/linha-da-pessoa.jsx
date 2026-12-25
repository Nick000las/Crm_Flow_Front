/**
 * @file Uma pessoa na lista da equipe (U1), com as ações que a situação dela permite.
 */
import { useRef } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TableCell, TableRow } from '@/components/ui/table';
import { rotuloDoRole } from '@/lib/roles';

import { descreverConvite, descreverSituacao } from '../lib/equipe';
import { descreverTransferencia, podeTerFicado } from '../lib/transferencia';
import { BotaoReenviar } from './botao-reenviar';
import { BotaoTransferir } from './botao-transferir';

const BOTOES = [
  { acao: 'editar', rotulo: 'Editar', variante: 'outline' },
  { acao: 'reativar', rotulo: 'Reativar', variante: 'outline' },
  { acao: 'cancelar', rotulo: 'Cancelar convite', complemento: ' de ', variante: 'ghost' },
  { acao: 'desativar', rotulo: 'Desativar', variante: 'ghost' },
];

function Quem({ pessoa, ehVoce }) {
  return (
    <>
      <p className="font-medium break-words">
        {pessoa.nome}
        {ehVoce && <span className="font-normal text-muted-foreground"> (você)</span>}
      </p>
      <p className="text-xs break-all text-muted-foreground">{pessoa.email}</p>
    </>
  );
}

function Situacao({ pessoa }) {
  const { rotulo, variante } = descreverSituacao(pessoa.situacao);
  const recado = descreverConvite(pessoa) ?? descreverTransferencia(pessoa.transferencia);

  return (
    <>
      <Badge variant={variante}>{rotulo}</Badge>
      {recado && (
        <p
          className={
            recado.falhou
              ? 'mt-1 text-xs font-medium text-destructive'
              : 'mt-1 text-xs text-muted-foreground'
          }
        >
          {recado.texto}
        </p>
      )}
      {pessoa.convite?.convidadoPor && (
        <p className="text-xs text-muted-foreground">
          Convite de {pessoa.convite.convidadoPor.nome}
        </p>
      )}
    </>
  );
}

function Acoes({ pessoa, linha, acoes, reativando, onAcao, onReenviado, onErro }) {
  return (
    <>
      {acoes.includes('reenviar') && (
        <BotaoReenviar
          id={pessoa.id}
          onErro={onErro}
          onFeito={() => onReenviado(pessoa)}
          quem={pessoa.nome}
        />
      )}
      {podeTerFicado(pessoa) && (
        <BotaoTransferir
          linha={linha}
          onTransferir={() => onAcao('transferir', pessoa)}
          pessoa={pessoa}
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
    </>
  );
}

/**
 * @param {{ pessoa: import('../api/equipe.api').Pessoa, ehVoce: boolean, acoes: string[],
 *   comAcoes: boolean, emCartao?: boolean, reativando: string | null,
 *   onAcao: (acao: string, pessoa: any) => void, onReenviado: (pessoa: any) => void,
 *   onErro: (erro: any) => void }} props `emCartao`: no celular, um item de lista no lugar da linha
 */
export function LinhaDaPessoa({ pessoa, ehVoce, comAcoes, emCartao = false, ...dasAcoes }) {
  const linha = useRef(null);

  if (emCartao) {
    return (
      <li
        className="grid min-w-0 gap-3 rounded-xl border border-border bg-card p-3 text-sm"
        ref={linha}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Quem ehVoce={ehVoce} pessoa={pessoa} />
          </div>
          <span className="shrink-0 text-muted-foreground">{rotuloDoRole(pessoa.role)}</span>
        </div>
        <div>
          <Situacao pessoa={pessoa} />
        </div>
        {comAcoes && (
          <div className="flex flex-wrap gap-2 empty:hidden">
            <Acoes linha={linha} pessoa={pessoa} {...dasAcoes} />
          </div>
        )}
      </li>
    );
  }

  return (
    <TableRow ref={linha}>
      <TableCell className="min-w-48 align-top whitespace-normal">
        <Quem ehVoce={ehVoce} pessoa={pessoa} />
      </TableCell>
      <TableCell className="align-top">{rotuloDoRole(pessoa.role)}</TableCell>
      <TableCell className="max-w-80 min-w-52 align-top whitespace-normal">
        <Situacao pessoa={pessoa} />
      </TableCell>
      {comAcoes && (
        <TableCell className="align-top">
          <div className="flex flex-wrap justify-end gap-2">
            <Acoes linha={linha} pessoa={pessoa} {...dasAcoes} />
          </div>
        </TableCell>
      )}
    </TableRow>
  );
}
