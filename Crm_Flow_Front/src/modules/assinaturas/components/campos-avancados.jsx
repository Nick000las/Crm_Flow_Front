/**
 * @file "Campos avançados" da regra "Nota fiscal" (M9.5), recolhidos: pares de nome e valor para o que a
 * lei criar antes de haver campo na tela.
 */
import { ChevronDown, Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { CampoDeSelect, CampoDeTexto } from '@/modules/financeiro/components/campos';

import {
  CAMPOS_AVANCADOS_MAX,
  NUMERO,
  SIM_OU_NAO,
  TEXTO,
  TIPOS_AVANCADOS,
} from '../lib/regra-da-nota';

const SIM_E_NAO = [
  { valor: 'sim', rotulo: 'Sim' },
  { valor: 'nao', rotulo: 'Não' },
];

function Campo({ campo, indice, erro, onMudar, onTirar }) {
  const id = `regra-nota-avancado-${indice}`;
  const valor = {
    erro: erro(`avancado.${indice}.valor`),
    id: `${id}-valor`,
    onChange: (novo) => onMudar({ valor: novo }),
    rotulo: 'Valor',
    value: campo.valor,
  };

  return (
    <li
      aria-label={`Campo ${indice + 1}`}
      className="grid items-start gap-2 border-t border-border pt-3 sm:grid-cols-[1fr_8rem_1fr_auto]"
    >
      <CampoDeTexto
        autoCapitalize="none"
        autoComplete="off"
        erro={erro(`avancado.${indice}.nome`)}
        id={`${id}-nome`}
        maxLength={60}
        onChange={(nome) => onMudar({ nome })}
        rotulo="Nome"
        spellCheck={false}
        value={campo.nome}
      />
      <CampoDeSelect
        id={`${id}-tipo`}
        onChange={(tipo) => onMudar({ tipo, valor: tipo === SIM_OU_NAO ? 'sim' : '' })}
        opcoes={TIPOS_AVANCADOS}
        rotulo="Tipo"
        value={campo.tipo}
      />
      {campo.tipo === SIM_OU_NAO ? (
        <CampoDeSelect {...valor} opcoes={SIM_E_NAO} />
      ) : (
        <CampoDeTexto
          {...valor}
          autoComplete="off"
          inputMode={campo.tipo === NUMERO ? 'decimal' : undefined}
          maxLength={100}
        />
      )}
      <Button
        aria-label={`Tirar o campo ${campo.nome || indice + 1}`}
        className="sm:mt-5"
        onClick={onTirar}
        size="icon"
        type="button"
        variant="ghost"
      >
        <Trash2 aria-hidden="true" />
      </Button>
    </li>
  );
}

/**
 * @param {{ campos: { nome: string, tipo: string, valor: string }[], aberto: boolean,
 *   onAbrir: (aberto: boolean) => void, erro: (chave: string) => string | null,
 *   onMudar: (campos: any[]) => void }} props
 */
export function CamposAvancados({ campos, aberto, onAbrir, erro, onMudar }) {
  const erroDaApi = erro('dados.camposAvancados');

  return (
    <div className="rounded-xl border border-border">
      <Button
        aria-controls="regra-nota-avancados"
        aria-expanded={aberto}
        className="w-full justify-between"
        onClick={() => onAbrir(!aberto)}
        type="button"
        variant="ghost"
      >
        Campos avançados{campos.length > 0 && ` (${campos.length})`}
        <ChevronDown aria-hidden="true" className={aberto ? 'rotate-180' : undefined} />
      </Button>
      <div className="grid gap-3 px-3 pb-3" hidden={!aberto} id="regra-nota-avancados">
        <p className="text-xs text-muted-foreground">
          Para o que a lei criar antes de haver campo aqui. O nome é o que o Asaas usa, só com
          letras. Preencha só se o contador pedir.
        </p>
        {campos.length > 0 && (
          <ul className="grid gap-3">
            {campos.map((campo, indice) => (
              // A linha não tem id; ela só muda de lugar quando uma anterior sai.
              <Campo
                campo={campo}
                erro={erro}
                indice={indice}
                key={indice}
                onMudar={(mudancas) =>
                  onMudar(campos.map((c, i) => (i === indice ? { ...c, ...mudancas } : c)))
                }
                onTirar={() => onMudar(campos.filter((_, i) => i !== indice))}
              />
            ))}
          </ul>
        )}
        {erroDaApi && <p className="text-sm text-destructive">{erroDaApi}</p>}
        {campos.length < CAMPOS_AVANCADOS_MAX && (
          <div>
            <Button
              onClick={() => onMudar([...campos, { nome: '', tipo: TEXTO, valor: '' }])}
              size="sm"
              type="button"
              variant="outline"
            >
              <Plus aria-hidden="true" />
              Adicionar campo
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
