/**
 * @file Filtros que não dependem de `/fields`: responsável, valor, data de criação e, com
 * `crm.score`, a faixa de score (as faixas vêm da configuração).
 */
import { FieldError } from '@/components/field-error';
import { Surge } from '@/components/motion/surge';
import { SelectSimples } from '@/components/select-simples';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

import { ROTULO_SEM_RESPONSAVEL } from '../constants';
import { useFaixasScore } from '../hooks/use-score';
import { ORDEM_CICLOS, ROTULOS_CICLO, TEXTOS_FILTRO_CICLO } from '../lib/ciclo-textos';
import { RESPONSAVEL_NENHUM } from '../lib/filtro';
import { ListaDeOpcoes } from './valor-do-filtro';

const INPUT_CLASS = 'tabular-nums';
const OPCOES_CICLO = ORDEM_CICLOS.map((valor) => ({ valor, rotulo: ROTULOS_CICLO[valor] }));

function Faixa({ legenda, nome, de, ate, tipo, erros, onChange }) {
  const [chaveDe, chaveAte] = nome;
  const erro = erros[chaveDe] ?? erros[chaveAte];
  const erroId = `filtro-${chaveDe}-erro`;
  const comum = {
    'aria-describedby': erro ? erroId : undefined,
    'aria-invalid': erro ? true : undefined,
    className: INPUT_CLASS,
    inputMode: tipo === 'date' ? undefined : tipo === 'inteiro' ? 'numeric' : 'decimal',
    type: tipo === 'inteiro' ? 'text' : tipo,
  };

  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-medium">{legenda}</legend>
      <div className={tipo === 'date' ? 'grid gap-2' : 'grid grid-cols-2 gap-2'}>
        <Input
          {...comum}
          aria-label={`${legenda}: de`}
          onChange={(event) => onChange(chaveDe, event.target.value)}
          placeholder="de"
          value={de}
        />
        <Input
          {...comum}
          aria-label={`${legenda}: até`}
          onChange={(event) => onChange(chaveAte, event.target.value)}
          placeholder="até"
          value={ate}
        />
      </div>
      <Surge gap={1.5} visivel={Boolean(erro)}>
        <FieldError id={erroId} message={erro} />
      </Surge>
    </fieldset>
  );
}

/**
 * Filtros que não dependem de `/fields`: responsável, valor, data de criação
 * e, com `crm.score`, a faixa de score (as faixas vêm da configuração).
 *
 * @param {{
 *   fixos: import('../lib/filtro').FixosRascunho,
 *   usuarios: { id: string, nome: string }[],
 *   erros: Record<string, string>,
 *   comValor?: boolean,
 *   comCiclo?: boolean,
 *   comDataConversao?: boolean,
 *   onChange: (chave: keyof import('../lib/filtro').FixosRascunho, valor: string) => void,
 *   className?: string,
 * }} props
 */
export function FiltrosFixos({
  fixos,
  usuarios,
  erros,
  comValor,
  comCiclo = false,
  comDataConversao = true,
  onChange,
  className,
}) {
  const faixas = useFaixasScore();
  // "Sem responsável" (sem dono ou dono desativado) vale mesmo sem a lista de usuários.
  const opcoesResponsavel = [
    { valor: RESPONSAVEL_NENHUM, rotulo: ROTULO_SEM_RESPONSAVEL },
    ...usuarios.map((usuario) => ({ valor: usuario.id, rotulo: usuario.nome })),
  ];

  return (
    <div className={cn('grid gap-3 sm:grid-cols-3', className)}>
      <div className="grid content-start gap-1.5">
        <label className="text-sm font-medium" htmlFor="filtro-responsavel">
          Responsável
        </label>
        <SelectSimples
          id="filtro-responsavel"
          onChange={(valor) => onChange('usuarioResponsavelId', valor)}
          opcoes={opcoesResponsavel}
          vazio="Qualquer um"
          value={fixos.usuarioResponsavelId}
        />
      </div>
      {comValor && (
        <Faixa
          ate={fixos.valorMax}
          de={fixos.valorMin}
          erros={erros}
          legenda="Valor (R$)"
          nome={['valorMin', 'valorMax']}
          onChange={onChange}
          tipo="text"
        />
      )}
      <Faixa
        ate={fixos.criadoAte}
        de={fixos.criadoDe}
        erros={erros}
        legenda="Criado em"
        nome={['criadoDe', 'criadoAte']}
        onChange={onChange}
        tipo="date"
      />
      {comCiclo && (
        <fieldset className="flex flex-col content-start gap-1.5">
          <legend className="mb-1.5 text-sm font-medium">{TEXTOS_FILTRO_CICLO.cicloDeVida}</legend>
          <ListaDeOpcoes
            controle={{
              'aria-describedby': erros.cicloDeVida ? 'filtro-cicloDeVida-erro' : undefined,
              'aria-label': TEXTOS_FILTRO_CICLO.cicloDeVida,
              id: 'filtro-ciclo',
            }}
            onChange={(proximo) => onChange('cicloDeVida', proximo)}
            opcoes={OPCOES_CICLO}
            value={fixos.cicloDeVida ?? []}
          />
          <Surge gap={1.5} visivel={Boolean(erros.cicloDeVida)}>
            <FieldError id="filtro-cicloDeVida-erro" message={erros.cicloDeVida} />
          </Surge>
        </fieldset>
      )}
      {comCiclo && comDataConversao && (
        <>
          <Faixa
            ate={fixos.clienteDesdeAte ?? ''}
            de={fixos.clienteDesdeDe ?? ''}
            erros={erros}
            legenda={TEXTOS_FILTRO_CICLO.clienteDesde}
            nome={['clienteDesdeDe', 'clienteDesdeAte']}
            onChange={onChange}
            tipo="date"
          />
          <Faixa
            ate={fixos.ultimaCompraAte ?? ''}
            de={fixos.ultimaCompraDe ?? ''}
            erros={erros}
            legenda={TEXTOS_FILTRO_CICLO.ultimaCompra}
            nome={['ultimaCompraDe', 'ultimaCompraAte']}
            onChange={onChange}
            tipo="date"
          />
        </>
      )}
      {comCiclo && (
        <Faixa
          ate={fixos.oportunidadesAbertasMax ?? ''}
          de={fixos.oportunidadesAbertasMin ?? ''}
          erros={erros}
          legenda={TEXTOS_FILTRO_CICLO.oportunidadesAbertas}
          nome={['oportunidadesAbertasMin', 'oportunidadesAbertasMax']}
          onChange={onChange}
          tipo="inteiro"
        />
      )}
      {faixas && (
        <div className="flow-aparece grid content-start gap-1.5">
          <label className="mb-1.5 text-sm font-medium" htmlFor="filtro-faixa-score">
            Faixa de perfil
          </label>
          <SelectSimples
            id="filtro-faixa-score"
            onChange={(valor) => onChange('faixaScore', valor)}
            opcoes={faixas.map((faixa) => ({ valor: faixa.chave, rotulo: faixa.rotulo }))}
            vazio="Qualquer faixa"
            value={fixos.faixaScore}
          />
        </div>
      )}
    </div>
  );
}
