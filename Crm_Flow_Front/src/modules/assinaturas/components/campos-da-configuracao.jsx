/**
 * @file Ciclo, plano e add-ons de uma assinatura (M9.2), comuns a contratar e trocar.
 */
import { FieldError } from '@/components/field-error';
import { CampoDeSelect, CampoDeTexto } from '@/modules/financeiro/components/campos';

import { rotuloDoCiclo } from '../lib/ciclo';
import { ajudaDoAddon, opcoesDePlano } from '../lib/contratacao';

/**
 * @param {{ valores: { planoId: string, ciclo: string, quantidades: Record<string, string> },
 *   planos: any[], linhas: any[], ciclos: string[], erro: (chave: string) => string | null,
 *   ajudaDoPlano: string, atual?: { id: string, versaoId: string, numero: number, nome: string },
 *   onMudar: (parcial: object) => void }} props `atual`: o plano da assinatura, na troca
 */
export function CamposDaConfiguracao({
  valores,
  planos,
  linhas,
  ciclos,
  erro,
  ajudaDoPlano,
  atual,
  onMudar,
}) {
  const { planoId, ciclo, quantidades } = valores;

  return (
    <>
      <CampoDeSelect
        erro={erro('ciclo')}
        id="assinatura-ciclo"
        onChange={(valor) => onMudar({ ciclo: valor })}
        opcoes={ciclos.map((valor) => ({ valor, rotulo: rotuloDoCiclo(valor) }))}
        rotulo="Ciclo"
        value={ciclo}
      />
      <CampoDeSelect
        ajuda={ajudaDoPlano}
        erro={erro('planoId')}
        id="assinatura-plano"
        onChange={(valor) => onMudar({ planoId: valor })}
        opcoes={opcoesDePlano(planos, ciclo, atual)}
        rotulo="Plano"
        value={planoId}
        {...(atual
          ? { vazio: `Manter ${atual.nome} (versão ${atual.numero})` }
          : { placeholder: 'Escolha o plano' })}
      />
      <fieldset className="grid gap-3">
        <legend className="mb-1 text-sm font-medium">Add-ons</legend>
        {linhas.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum add-on à venda.</p>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">
              Informe a quantidade. Em branco ou zero, o add-on fica de fora.
            </p>
            <div className="grid items-start gap-3 sm:grid-cols-2">
              {linhas.map((linha) => (
                <CampoDeTexto
                  ajuda={ajudaDoAddon(linha, ciclo)}
                  autoComplete="off"
                  erro={erro(`addons.${linha.id}`)}
                  id={`assinatura-addon-${linha.id}`}
                  inputMode="numeric"
                  key={linha.id}
                  onChange={(texto) =>
                    onMudar({ quantidades: { ...quantidades, [linha.id]: texto } })
                  }
                  placeholder="0"
                  rotulo={linha.nome}
                  value={quantidades[linha.id] ?? ''}
                />
              ))}
            </div>
          </>
        )}
        <FieldError id="assinatura-addons-erro" message={erro('addons')} />
      </fieldset>
    </>
  );
}
