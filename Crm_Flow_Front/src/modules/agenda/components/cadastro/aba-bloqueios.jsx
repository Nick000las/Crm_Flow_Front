/**
 * @file Aba "Bloqueios" do cadastro da agenda (S3-A01): férias, feriados e ausências, listados do
 * mais recente ao mais antigo (por padrão só os que ainda não terminaram), com criar e remover.
 */
import { useState } from 'react';
import { CalendarOff, Plus } from 'lucide-react';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent } from '@/components/loading-skeletons';
import { ListaSkeleton } from '@/components/loading-skeletons-telas';
import { ListaAnimada } from '@/components/motion/lista-animada';
import { ModalPresence } from '@/components/motion/modal-presence';
import { PresencaDeItens } from '@/components/motion/presenca';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { SelectSimples } from '@/modules/crm/components/select-simples';

import { LIMITES_DO_CADASTRO } from '../../constants';
import { useBloqueios, useExcluirBloqueio, useFusoDaAgenda } from '../../hooks/use-cadastro';
import { opcoesDeRecursos, periodoDoBloqueio, situacaoDoBloqueio } from '../../lib/cadastro';
import { TEXTOS_CADASTRO as T } from '../../lib/cadastro-textos';
import { hojeNoFuso } from '../../lib/calendario';
import { BloqueioDialog } from './bloqueio-dialog';
import { CabecalhoDaSecao, ErroDaSecao, LinhaDoCadastro } from './secao-do-cadastro';

const B = T.bloqueios;
const VARIANTE_DO_TIPO = { ferias: 'info', feriado: 'warning', pontual: 'secondary' };

/**
 * @param {{ recursos: object[], podeEditar: boolean, onAviso: (aviso: string) => void }} props
 */
export function AbaBloqueios({ recursos, podeEditar, onAviso }) {
  const fuso = useFusoDaAgenda().data;
  const excluir = useExcluirBloqueio();
  // O corte "ainda não terminou" fica fixo na abertura da aba: a chave da consulta não muda a cada render.
  const [agora] = useState(() => new Date());
  const [recursoId, setRecursoId] = useState('');
  const [incluirPassados, setIncluirPassados] = useState(false);
  const [porPagina, setPorPagina] = useState(LIMITES_DO_CADASTRO.BLOQUEIOS_POR_PAGINA);
  const [criando, setCriando] = useState(false);
  const [remocao, setRemocao] = useState(null);
  const bloqueios = useBloqueios({
    recursoId: recursoId || undefined,
    de: incluirPassados ? undefined : agora.toISOString(),
    porPagina,
  });
  const itens = bloqueios.data?.itens ?? [];
  const total = bloqueios.data?.total ?? 0;
  const nomeDe = new Map(recursos.map((recurso) => [recurso.id, recurso.nome]));

  let conteudo;

  if (bloqueios.error && !bloqueios.data) {
    conteudo = (
      <ErroDaSecao
        erro={bloqueios.error}
        onTentar={() => void bloqueios.refetch()}
        titulo={B.erro}
      />
    );
  } else if (itens.length === 0) {
    conteudo = (
      <EmptyState
        action={
          podeEditar && (
            <Button onClick={() => setCriando(true)} type="button">
              <Plus aria-hidden="true" />
              {B.novo}
            </Button>
          )
        }
        description={B.vazioDescricao}
        icon={CalendarOff}
        title={B.vazioTitulo}
      />
    );
  } else {
    conteudo = (
      <div className="grid gap-2">
        <ListaAnimada
          className="relative grid gap-2"
          entrar={false}
          ordem={itens.map((item) => item.id)}
        >
          <PresencaDeItens>
            {itens.map((bloqueio) => {
              const situacao = situacaoDoBloqueio(bloqueio, agora);

              return (
                <LinhaDoCadastro
                  acoes={
                    podeEditar && (
                      <Button
                        onClick={() => setRemocao(bloqueio)}
                        size="sm"
                        type="button"
                        variant="destructive"
                      >
                        {B.remover}
                      </Button>
                    )
                  }
                  inativo={situacao === 'encerrado'}
                  id={bloqueio.id}
                  key={bloqueio.id}
                >
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <Badge variant={VARIANTE_DO_TIPO[bloqueio.tipo] ?? 'secondary'}>
                      {B.tipos[bloqueio.tipo] ?? bloqueio.tipo}
                    </Badge>
                    <span className="min-w-0 text-sm font-medium">
                      {periodoDoBloqueio(bloqueio, fuso)}
                    </span>
                    {situacao === 'encerrado' && <Badge variant="outline">{B.encerrado}</Badge>}
                    {situacao === 'em_andamento' && (
                      <Badge variant="success">{B.emAndamento}</Badge>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {bloqueio.recursoId ? (nomeDe.get(bloqueio.recursoId) ?? '—') : B.empresaToda}
                    {' · '}
                    {bloqueio.motivo || B.semMotivo}
                  </p>
                </LinhaDoCadastro>
              );
            })}
          </PresencaDeItens>
        </ListaAnimada>
        {total > itens.length && (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-xs text-muted-foreground">{B.mostrando(itens.length, total)}</p>
            {porPagina < LIMITES_DO_CADASTRO.POR_PAGINA && (
              <Button
                loading={bloqueios.isFetching}
                onClick={() => setPorPagina(LIMITES_DO_CADASTRO.POR_PAGINA)}
                size="sm"
                type="button"
                variant="outline"
              >
                {B.verMais}
              </Button>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <CabecalhoDaSecao
        acao={
          podeEditar &&
          (bloqueios.isPending || itens.length > 0) && (
            // Já no carregamento: chegando depois, empurraria a lista.
            <Button disabled={bloqueios.isPending} onClick={() => setCriando(true)} type="button">
              <Plus aria-hidden="true" />
              {B.novo}
            </Button>
          )
        }
        descricao={B.descricao}
        titulo={B.titulo}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="grid min-w-0 gap-1.5 sm:w-72">
          <Label htmlFor="bloqueios-filtro-recurso">{B.filtroRecurso}</Label>
          <SelectSimples
            id="bloqueios-filtro-recurso"
            onChange={setRecursoId}
            opcoes={opcoesDeRecursos(recursos)}
            value={recursoId}
            vazio={B.todosOsRecursos}
          />
        </div>
        <Label
          className="min-h-9 cursor-pointer gap-2.5 font-normal pointer-coarse:min-h-11"
          htmlFor="bloqueios-incluir-passados"
        >
          <Checkbox
            checked={incluirPassados}
            id="bloqueios-incluir-passados"
            onCheckedChange={setIncluirPassados}
          />
          {B.incluirPassados}
        </Label>
      </div>

      <AsyncContent loading={bloqueios.isPending} skeleton={<ListaSkeleton linhas={3} />}>
        {conteudo}
      </AsyncContent>

      <BloqueioDialog
        aberto={criando}
        fuso={fuso}
        hoje={hojeNoFuso(fuso)}
        onAbertoChange={setCriando}
        onConcluido={onAviso}
        recursoInicial={recursoId}
        recursos={recursos.filter((recurso) => recurso.ativo)}
      />

      <ModalPresence>
        {remocao && (
          <ConfirmationDialog
            confirmLabel={B.confirmarExcluir.rotulo}
            description={B.confirmarExcluir.descricao(
              `${B.tipos[remocao.tipo] ?? remocao.tipo} de ${periodoDoBloqueio(remocao, fuso)} (${
                remocao.recursoId ? (nomeDe.get(remocao.recursoId) ?? 'recurso') : B.empresaToda
              })`,
            )}
            onClose={() => setRemocao(null)}
            onConfirm={async () => {
              await excluir.mutateAsync(remocao.id);
              onAviso(B.sucessoRemovido);
            }}
            pendingLabel={B.confirmarExcluir.pendente}
            title={B.confirmarExcluir.titulo}
          />
        )}
      </ModalPresence>
    </div>
  );
}
