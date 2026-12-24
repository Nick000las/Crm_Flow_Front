/**
 * @file Edita o nome e o papel de alguém da equipe (U1).
 */
import { useState } from 'react';

import { FieldError } from '@/components/field-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormularioEmDialogo } from '@/modules/assinaturas/components/formulario-em-dialogo';
import { erroPorCampo } from '@/modules/assinaturas/lib/assinaturas';
import { SelectSimples } from '@/modules/crm/components/select-simples';

import { editarPessoa } from '../api/equipe.api';
import { useAcaoDaEquipe } from '../hooks/use-equipe';
import { lerEdicao, NOME_MAX, OPCOES_DE_PAPEL } from '../lib/equipe';

/**
 * @param {{ pessoa: import('../api/equipe.api').Pessoa, ehVoce: boolean, onClose: () => void,
 *   onFeito: (pessoa: any) => void }} props
 */
export function EditarPessoaDialog({ pessoa, ehVoce, onClose, onFeito }) {
  const [valores, setValores] = useState({ nome: pessoa.nome, role: pessoa.role });
  const [erros, setErros] = useState({});
  const gravacao = useAcaoDaEquipe((api, corpo) => editarPessoa(api, pessoa.id, corpo));
  const erro = erroPorCampo(erros, gravacao.error);
  const lido = lerEdicao(pessoa, valores);
  const semMudanca = Boolean(lido.corpo) && Object.keys(lido.corpo).length === 0;

  function mudar(mudanca) {
    setValores((atuais) => ({ ...atuais, ...mudanca }));
    setErros({});
    gravacao.reset();
  }

  return (
    <FormularioEmDialogo
      bloqueado={semMudanca}
      campos={['nome', 'role']}
      conferir={(corpo) =>
        ehVoce &&
        corpo.role && {
          titulo: 'Deixar de ser proprietário?',
          texto:
            'Você perde na hora o acesso a esta tela e a tudo o que é só do proprietário. Só outro proprietário pode desfazer.',
          confirmar: 'Mudar o meu papel',
        }
      }
      confirmando="Salvando…"
      confirmar="Salvar"
      descricao={`${pessoa.email}. O e-mail não muda.`}
      gravacao={gravacao}
      ler={() => lido}
      onClose={onClose}
      onErros={setErros}
      onFeito={onFeito}
      titulo="Editar pessoa"
    >
      <div className="grid gap-2">
        <Label htmlFor="equipe-nome">Nome</Label>
        <Input
          aria-describedby={erro('nome') ? 'equipe-nome-erro' : undefined}
          aria-invalid={Boolean(erro('nome'))}
          autoComplete="off"
          disabled={gravacao.isPending}
          id="equipe-nome"
          maxLength={NOME_MAX}
          onChange={(event) => mudar({ nome: event.target.value })}
          value={valores.nome}
        />
        <FieldError id="equipe-nome-erro" message={erro('nome')} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="equipe-papel">Papel</Label>
        <SelectSimples
          aria-describedby="equipe-papel-ajuda"
          disabled={gravacao.isPending}
          id="equipe-papel"
          onChange={(role) => mudar({ role })}
          opcoes={OPCOES_DE_PAPEL}
          value={valores.role}
        />
        <p className="text-xs text-muted-foreground" id="equipe-papel-ajuda">
          O proprietário gerencia a equipe e a conta da empresa. O papel novo vale na hora.
        </p>
        <FieldError message={erro('role')} />
      </div>
    </FormularioEmDialogo>
  );
}
