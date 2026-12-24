/**
 * @file Passo 2 da configuração guiada: o texto sobre a empresa é escrito aqui mesmo, sem sair do
 * passo. Salvar usa a barra única da tela e conclui o passo.
 */
import { useInstrucoes } from '../../hooks/use-instrucoes';
import { FormularioInstrucoes } from '../configuracoes/formulario-instrucoes';

/** @param {{ onSujoChange: (sujo: boolean) => void }} props */
export function PassoEmpresa({ onSujoChange }) {
  const { data } = useInstrucoes();

  // O erro de leitura já aparece no alto da página.
  return data?.limite ? (
    <FormularioInstrucoes embutido inicial={data} onSujoChange={onSujoChange} />
  ) : null;
}
