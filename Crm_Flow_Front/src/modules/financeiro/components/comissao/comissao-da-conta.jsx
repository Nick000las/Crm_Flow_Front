/**
 * @file Quem recebe comissão por esta conta a receber (M7.4): as pessoas e a parte de cada uma, o
 * custo a abater e o convênio. A conta a pagar de cada pessoa nasce sozinha quando o cliente paga.
 */
import { X } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { useClassificacoes, useProfissionais } from '../../hooks/use-financeiro';
import {
  dividirIgualmente,
  opcoesDoCadastro,
  PESSOAS_MAX,
  rotuloDoCusto,
  somaDasPartes,
  textoDoPercentual,
} from '../../lib/comissao';
import { CampoDeDinheiro, CampoDeSelect } from '../campos';

/**
 * @param {{
 *   prefixo: string,
 *   valores: { recebedores: { id: string, nome: string, parte: string }[], custo: string, convenioId: string, repeticao: string },
 *   onChange: (parcial: object) => void,
 *   erro: (chave: string) => string | null,
 *   lancamento?: any,
 *   travada?: boolean,
 * }} props `travada`: com baixa ativa, a comissão não muda (409)
 */
export function ComissaoDaConta({
  prefixo,
  valores,
  onChange,
  erro,
  lancamento = null,
  travada = false,
}) {
  const profissionaisQuery = useProfissionais();
  const classificacoesQuery = useClassificacoes();
  const { recebedores, custo, convenioId } = valores;
  const marcados = new Set(recebedores.map(({ id }) => id));
  const disponiveis = opcoesDoCadastro(profissionaisQuery.data).filter(
    ({ valor }) => !marcados.has(valor),
  );
  const nenhumCadastrado =
    profissionaisQuery.isSuccess && disponiveis.length === 0 && recebedores.length === 0;
  const convenios = opcoesDoCadastro(
    classificacoesQuery.data?.filter(({ tipo }) => tipo === 'convenio'),
    lancamento?.comissao?.convenio,
  );
  const varios = recebedores.length > 1;
  const soma = somaDasPartes(recebedores);
  const custoDaConta = rotuloDoCusto({
    editando: Boolean(lancamento),
    serie: lancamento?.serie,
    repeticao: valores.repeticao,
  });
  const erroDasPessoas = erro('comissao.profissionais') ?? erro('comissao');

  const trocar = (proximos) => onChange({ recebedores: proximos });

  function adicionar(id) {
    const opcao = disponiveis.find(({ valor }) => valor === id);

    if (opcao) {
      trocar([...recebedores, { id, nome: opcao.rotulo, parte: '' }]);
    }
  }

  return (
    <fieldset className="grid gap-3 rounded-lg border border-border p-3">
      <legend className="px-1 text-sm font-medium">Comissão (opcional)</legend>
      <p className="text-xs text-muted-foreground">
        {travada
          ? 'Tem baixa ativa: estorne as baixas para mudar quem recebe.'
          : 'Quando o cliente pagar, criamos a conta a pagar de cada pessoa, pela regra dela.'}
      </p>

      {recebedores.length > 0 && (
        <ul className="grid gap-2">
          {recebedores.map((pessoa) => (
            <li className="flex items-center gap-2" key={pessoa.id}>
              <span className="min-w-0 flex-1 truncate text-sm">{pessoa.nome}</span>
              {varios && (
                <>
                  <Input
                    aria-describedby={erroDasPessoas ? `${prefixo}-comissao-erro` : undefined}
                    aria-invalid={erroDasPessoas ? true : undefined}
                    aria-label={`Parte de ${pessoa.nome} (%)`}
                    autoComplete="off"
                    className="w-20 text-right"
                    disabled={travada}
                    inputMode="decimal"
                    onChange={(event) =>
                      trocar(
                        recebedores.map((item) =>
                          item.id === pessoa.id ? { ...item, parte: event.target.value } : item,
                        ),
                      )
                    }
                    value={pessoa.parte}
                  />
                  <span aria-hidden="true" className="text-sm text-muted-foreground">
                    %
                  </span>
                </>
              )}
              {!travada && (
                <Button
                  aria-label={`Tirar ${pessoa.nome} da comissão`}
                  onClick={() => trocar(recebedores.filter(({ id }) => id !== pessoa.id))}
                  size="icon-sm"
                  type="button"
                  variant="ghost"
                >
                  <X aria-hidden="true" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {varios && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="tabular-nums" role="status">
            Soma das partes: {textoDoPercentual(soma)}% de 100%
          </span>
          {!travada && (
            <Button
              onClick={() => trocar(dividirIgualmente(recebedores))}
              size="sm"
              type="button"
              variant="outline"
            >
              Dividir igualmente
            </Button>
          )}
        </div>
      )}
      <FieldError id={`${prefixo}-comissao-erro`} message={erroDasPessoas} />

      <ApiErrorAlert
        error={profissionaisQuery.error}
        title="Não foi possível carregar os profissionais"
      />
      {nenhumCadastrado && (
        <p className="text-xs text-muted-foreground">
          Nenhum profissional cadastrado. Cadastre em Comissões, aba Cadastros.
        </p>
      )}
      {!travada && disponiveis.length > 0 && recebedores.length < PESSOAS_MAX && (
        <CampoDeSelect
          id={`${prefixo}-comissao-pessoa`}
          onChange={adicionar}
          opcoes={disponiveis}
          placeholder="Escolha a pessoa"
          rotulo={recebedores.length === 0 ? 'Quem recebe' : 'Adicionar outra pessoa'}
          value=""
        />
      )}

      {recebedores.length > 0 && (
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <CampoDeDinheiro
            ajuda={custoDaConta.ajuda ?? 'Laboratório, material. Só conta se a regra abater.'}
            disabled={travada}
            erro={erro('comissao.custoCentavos')}
            id={`${prefixo}-comissao-custo`}
            onChange={(valor) => onChange({ custo: valor })}
            rotulo={custoDaConta.rotulo}
            value={custo}
          />
          {(convenios.length > 0 || convenioId) && (
            <CampoDeSelect
              disabled={travada}
              erro={erro('comissao.convenioId')}
              id={`${prefixo}-comissao-convenio`}
              onChange={(valor) => onChange({ convenioId: valor })}
              opcoes={convenios}
              rotulo="Convênio"
              value={convenioId}
              vazio="Nenhum"
            />
          )}
        </div>
      )}
    </fieldset>
  );
}
