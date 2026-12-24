/**
 * @file A pessoa do agendamento (S2-B03): busca uma pessoa que já existe no CRM (lista navegável
 * por setas, com `aria-activedescendant`) ou cadastra uma nova pelo mesmo `POST /crm/leads` do
 * cadastro de Leads, com as regras de duplicidade dele. Só nome, telefone e e-mail aqui; o
 * cadastro completo abre no CRM.
 */
import { useId, useState } from 'react';
import { Search, UserPlus } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Recolhivel } from '@/components/motion/recolhivel';
import { TextoCortado } from '@/components/texto-cortado';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useDebouncedCallback } from '@/hooks/use-debounced-callback';
import { cn } from '@/lib/utils';
import { CampoForm } from '@/modules/crm/components/campo-form';
import { useCriarLead } from '@/modules/crm/hooks/use-lead-mutations';
import { ROTAS_CRM } from '@/modules/crm/rotas';

import { useBuscaDePessoas } from '../hooks/use-quadro';
import { TEXTOS_AGENDA as T } from '../lib/agenda-textos';
import { payloadDaPessoa, proximoIndiceDaLista, rotuloDaPessoa, SEM_ATIVO } from '../lib/pessoa';

const N = T.novoDialogo;
const ESPERA_MS = 300;

/** O formulário curto de cadastro. @param {{ onCriada: (pessoa: { id: string, nome: string }) => void, onVoltar: () => void }} props */
function CadastroRapido({ onCriada, onVoltar }) {
  const criar = useCriarLead();
  const [valores, setValores] = useState({ nome: '', telefone: '', email: '' });
  const [tentou, setTentou] = useState(false);
  const faltaNome = tentou && !valores.nome.trim();

  async function salvar(evento) {
    evento.preventDefault();
    setTentou(true);

    if (!valores.nome.trim()) {
      return;
    }

    try {
      const criada = await criar.mutateAsync(payloadDaPessoa(valores));

      onCriada({ id: criada.id, nome: criada.nome ?? valores.nome.trim() });
    } catch {
      // O alerta abaixo mostra o motivo (duplicidade, campo obrigatório do tenant...).
    }
  }

  const trocar = (campo) => (evento) =>
    setValores((atual) => ({ ...atual, [campo]: evento.target.value }));

  return (
    <div
      aria-label={N.cadastrar}
      className="grid gap-3 rounded-lg border border-border p-3"
      onKeyDown={(evento) => {
        // Enter num campo cadastra a pessoa, sem enviar o formulário do agendamento (que a contém).
        if (evento.key === 'Enter' && !evento.nativeEvent.isComposing) {
          void salvar(evento);
        }
      }}
      role="group"
    >
      <p className="text-xs text-muted-foreground">{N.cadastrarAjuda}</p>
      <CampoForm
        erro={faltaNome ? N.pessoaObrigatoria : null}
        id="agenda-pessoa-nome"
        label={N.nome}
        obrigatorio
      >
        {(controle) => (
          <Input {...controle} autoComplete="off" onChange={trocar('nome')} value={valores.nome} />
        )}
      </CampoForm>
      <div className="grid items-start gap-3 sm:grid-cols-2">
        <CampoForm id="agenda-pessoa-telefone" label={N.telefone}>
          {(controle) => (
            <Input
              {...controle}
              autoComplete="off"
              inputMode="tel"
              onChange={trocar('telefone')}
              value={valores.telefone}
            />
          )}
        </CampoForm>
        <CampoForm id="agenda-pessoa-email" label={N.email}>
          {(controle) => (
            <Input
              {...controle}
              autoComplete="off"
              inputMode="email"
              onChange={trocar('email')}
              value={valores.email}
            />
          )}
        </CampoForm>
      </div>
      {criar.error && <ApiErrorAlert error={criar.error} title={N.erroPessoa} />}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <a
          className="text-xs text-primary underline-offset-4 hover:underline"
          href={ROTAS_CRM.NOVO_LEAD}
          rel="noreferrer"
          target="_blank"
        >
          {N.cadastroCompleto}
        </a>
        <div className="flex gap-2">
          <Button onClick={onVoltar} size="sm" type="button" variant="outline">
            {N.cancelarCadastro}
          </Button>
          <Button
            loading={criar.isPending}
            loadingText={N.salvandoPessoa}
            onClick={salvar}
            size="sm"
            type="button"
          >
            {N.salvarPessoa}
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * @param {{
 *   pessoa: { id: string, nome: string } | null,
 *   onChange: (pessoa: { id: string, nome: string } | null) => void,
 * }} props
 */
export function EscolherPessoa({ pessoa, onChange }) {
  const idBase = useId();
  const idDaLista = `${idBase}-pessoas`;
  const [texto, setTexto] = useState('');
  const [busca, setBusca] = useState('');
  const [ativo, setAtivo] = useState(SEM_ATIVO);
  const [cadastrando, setCadastrando] = useState(false);
  const consulta = useBuscaDePessoas(busca);
  const itens = consulta.data?.itens ?? [];
  const indiceAtivo = ativo < itens.length ? ativo : SEM_ATIVO;
  const buscarComAtraso = useDebouncedCallback((valor) => {
    setBusca(valor.trim());
    setAtivo(SEM_ATIVO);
  }, ESPERA_MS);
  const buscaValida = texto.trim().length >= 2;

  function escolher(lead) {
    onChange({ id: lead.id, nome: rotuloDaPessoa(lead) });
  }

  function aoTeclar(evento) {
    if (evento.nativeEvent.isComposing) {
      return;
    }

    if (evento.key === 'Enter') {
      // Enter na busca não envia o formulário do agendamento.
      evento.preventDefault();

      if (indiceAtivo !== SEM_ATIVO) {
        escolher(itens[indiceAtivo]);
      }

      return;
    }

    const proximo = proximoIndiceDaLista({
      atual: indiceAtivo,
      total: itens.length,
      tecla: evento.key,
    });

    if (proximo !== null) {
      evento.preventDefault();
      setAtivo(proximo);
    }
  }

  let situacao = N.buscarAjuda;

  if (buscaValida && consulta.isFetching) {
    situacao = N.buscando;
  } else if (buscaValida && consulta.data && itens.length === 0) {
    situacao = N.nenhuma;
  } else if (buscaValida) {
    situacao = '';
  }

  // Cada etapa abre enquanto a anterior fecha, para o diálogo não mudar de altura de uma vez.
  return (
    <div className="min-w-0">
      <Recolhivel aberto={Boolean(pessoa)}>
        {pessoa && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
            <p className="text-sm">
              <span className="text-muted-foreground">{N.escolhida}: </span>
              <span className="font-medium" data-pessoa-escolhida="">
                {pessoa.nome}
              </span>
            </p>
            <Button onClick={() => onChange(null)} size="xs" type="button" variant="outline">
              {N.trocarPessoa}
            </Button>
          </div>
        )}
      </Recolhivel>
      <Recolhivel aberto={!pessoa && cadastrando}>
        <CadastroRapido
          onCriada={(criada) => {
            setCadastrando(false);
            onChange(criada);
          }}
          onVoltar={() => setCadastrando(false)}
        />
      </Recolhivel>
      <Recolhivel aberto={!pessoa && !cadastrando}>
        {' '}
        <div className="flex flex-col gap-2">
          <Input
            aria-activedescendant={
              indiceAtivo === SEM_ATIVO ? undefined : `${idBase}-opcao-${indiceAtivo}`
            }
            aria-autocomplete="list"
            aria-controls={idDaLista}
            aria-expanded={itens.length > 0}
            aria-label={N.buscarPessoa}
            autoComplete="off"
            onChange={(evento) => {
              setTexto(evento.target.value);
              buscarComAtraso(evento.target.value);
            }}
            onKeyDown={aoTeclar}
            placeholder={N.buscarPessoa}
            role="combobox"
            size="sm"
            startIcon={Search}
            type="search"
            value={texto}
          />
          <p aria-live="polite" className="text-xs text-muted-foreground" role="status">
            {situacao}
            {situacao === N.nenhuma && ` ${N.nenhumaAjuda}`}
          </p>
          {consulta.error && <ApiErrorAlert error={consulta.error} title={N.erroBusca} />}
          <Recolhivel aberto={itens.length > 0} className="-mt-2">
            <div className="pt-2">
              <ul
                aria-label={N.encontradas}
                className="grid max-h-48 gap-1 overflow-y-auto rounded-lg border border-border p-1"
                id={idDaLista}
                role="listbox"
              >
                {itens.map((lead, indice) => (
                  <li
                    aria-selected={indice === indiceAtivo}
                    className={cn(
                      'min-w-0 flex cursor-pointer flex-col gap-0.5 rounded-md px-3 py-1.5 text-sm hover:bg-accent',
                      indice === indiceAtivo && 'bg-accent text-accent-foreground',
                    )}
                    id={`${idBase}-opcao-${indice}`}
                    key={lead.id}
                    onClick={() => escolher(lead)}
                    onMouseDown={(evento) => evento.preventDefault()}
                    role="option"
                  >
                    <TextoCortado className="truncate font-medium">
                      {rotuloDaPessoa(lead)}
                    </TextoCortado>
                    <TextoCortado className="truncate text-xs text-muted-foreground">
                      {[lead.telefone, lead.email].filter(Boolean).join(' · ')}
                    </TextoCortado>
                  </li>
                ))}
              </ul>
            </div>
          </Recolhivel>
          <Button
            className="w-fit"
            onClick={() => setCadastrando(true)}
            size="xs"
            type="button"
            variant="outline"
          >
            <UserPlus aria-hidden="true" />
            {N.cadastrar}
          </Button>
        </div>
      </Recolhivel>
    </div>
  );
}
