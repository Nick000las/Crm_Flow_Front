/**
 * @file Lista de cidades atendidas da regra geográfica (S2-AJ05): cada cidade é um nome limpo,
 * validado na hora (letras, até 4 palavras, sem repetir). A lista é do rascunho da seção; quem
 * grava é a seção. Teclado completo: o campo, o botão de adicionar e cada "remover" são nativos.
 */
import { useId, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';

import { FieldError } from '@/components/field-error';
import { ListaQueAbre, VazioOuLista } from '@/components/motion/lista-que-abre';
import { Presenca } from '@/components/motion/presenca';
import { ItemRecolhivel } from '@/components/motion/recolhivel';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { LIMITES_DAS_POLITICAS, normalizarCidade, validarCidade } from '../../lib/politicas';
import { TEXTOS_POLITICAS as T } from '../../lib/politicas-textos';

/**
 * @param {{
 *   cidades: string[],
 *   onChange: (cidades: string[]) => void,
 *   desabilitado?: boolean,
 * }} props
 */
export function PoliticasCidades({ cidades, onChange, desabilitado = false }) {
  const prefixo = useId();
  const idCampo = `${prefixo}-nova`;
  const idAjuda = `${prefixo}-ajuda`;
  const idErro = `${prefixo}-erro`;
  const idLista = `${prefixo}-lista`;
  const campoRef = useRef(null);
  const [nova, setNova] = useState('');
  const [erro, setErro] = useState(null);

  function adicionar(event) {
    event.preventDefault();

    if (normalizarCidade(nova) === '') {
      return;
    }

    const mensagem = validarCidade(nova, cidades, LIMITES_DAS_POLITICAS);

    if (mensagem) {
      setErro(mensagem);
      campoRef.current?.focus();

      return;
    }

    onChange([...cidades, normalizarCidade(nova)]);
    setNova('');
    setErro(null);
    campoRef.current?.focus();
  }

  function remover(cidade) {
    onChange(cidades.filter((item) => item !== cidade));
    campoRef.current?.focus();
  }

  const digitouSemAdicionar = normalizarCidade(nova) !== '' && erro === null;

  return (
    <div className="grid gap-3">
      <Form className="grid gap-1.5" noValidate onSubmit={adicionar}>
        <Label htmlFor={idCampo}>{T.cidadeCampo}</Label>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            aria-describedby={[idAjuda, erro && idErro].filter(Boolean).join(' ')}
            aria-invalid={erro ? true : undefined}
            className="min-w-0 flex-1"
            disabled={desabilitado}
            id={idCampo}
            onChange={(event) => {
              setNova(event.target.value);
              setErro(null);
            }}
            ref={campoRef}
            value={nova}
          />
          <Button disabled={desabilitado} type="submit" variant="outline">
            <Plus aria-hidden="true" data-icon="inline-start" />
            {T.adicionarCidade}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground" id={idAjuda}>
          {T.cidadeAjuda(LIMITES_DAS_POLITICAS.caracteresMin, LIMITES_DAS_POLITICAS.caracteresMax)}
        </p>
        <FieldError id={idErro} message={erro} />
        <Presenca deslocar={false} visivel={digitouSemAdicionar}>
          <p className="text-xs text-muted-foreground" role="status">
            {T.cidadeNaoAdicionada}
          </p>
        </Presenca>
      </Form>

      <div className="grid gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="eyebrow" id={idLista}>
            {T.listaDeCidades}
          </h4>
          <p className="text-xs text-muted-foreground tabular-nums">
            {T.contadorDeCidades(cidades.length, LIMITES_DAS_POLITICAS.cidades)}
          </p>
        </div>
        <VazioOuLista
          vazio={cidades.length === 0}
          aviso={<p className="text-sm text-muted-foreground">{T.cidadesVazias}</p>}
        >
          <ListaQueAbre
            aria-labelledby={idLista}
            className="divide-y divide-border rounded-lg border border-border"
            ordem={cidades}
          >
            {cidades.map((cidade) => (
              <ItemRecolhivel as="li" data-item-animado={cidade} key={cidade}>
                <div className="flex items-center justify-between gap-3 py-1 pr-1 pl-3">
                  <span className="min-w-0 text-sm break-words">{cidade}</span>
                  <Button
                    aria-label={T.removerCidade(cidade)}
                    disabled={desabilitado}
                    onClick={() => remover(cidade)}
                    size="icon-sm"
                    type="button"
                    variant="ghost"
                  >
                    <X aria-hidden="true" />
                  </Button>
                </div>
              </ItemRecolhivel>
            ))}
          </ListaQueAbre>
        </VazioOuLista>
      </div>
    </div>
  );
}
