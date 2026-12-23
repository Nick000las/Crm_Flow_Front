/**
 * @file Entrada de `/kanban`: a galeria ou, com `?quadro=` na URL, o quadro. As duas carregam sob
 * demanda; abrir a galeria já adianta o quadro.
 */
import { useSearchParams } from 'react-router-dom';

import { Tela } from '@/components/tela';
import { TELAS } from '@/lib/telas';

export default function KanbanEntryPage() {
  const [searchParams] = useSearchParams();
  const boardId = searchParams.get('quadro');

  return boardId ? (
    <Tela boardId={boardId} de={TELAS.quadro} key={boardId} />
  ) : (
    <Tela de={TELAS.galeria} />
  );
}
