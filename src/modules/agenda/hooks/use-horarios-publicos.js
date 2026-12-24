/**
 * @file Horários livres do link público, uma semana por vez, e a procura da primeira semana com vaga.
 */
import { useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';

import { listarHorariosPublicos } from '../api/agendamento-publico.api';
import {
  DIAS_POR_SEMANA_PUBLICA,
  SEMANAS_POR_PROCURA,
  SEMANAS_PUBLICAS,
  somarDiasPublico,
} from '../lib/agendamento-publico';

/** Semana já lida não é pedida de novo: o back aceita 40 leituras por minuto de cada aparelho. */
const VALIDADE_MS = 60_000;

/**
 * Abre na primeira semana com horário livre. A procura lê uma semana de cada vez, para na primeira que
 * serve e olha no máximo `SEMANAS_POR_PROCURA`; daí em diante, só quando a pessoa pede.
 *
 * @param {{ token: string, servicoId: string, hoje: string, versao: number }} props `versao` muda quando
 *   os horários lidos deixaram de valer
 */
export function useHorariosPublicos({ token, servicoId, hoje, versao }) {
  const queryClient = useQueryClient();
  // A semana que a pessoa abriu pelas setas; `null` = a que a procura achou.
  const [aberta, setAberta] = useState(null);
  const [procura, setProcura] = useState({ desde: 0, naFalta: 0 });
  const base = ['agendamento-publico', token, 'horarios', servicoId, versao];
  const diaDa = (semana) => somarDiasPublico(hoje, semana * DIAS_POR_SEMANA_PUBLICA);
  const consultaDa = (semana) => ({
    queryKey: [...base, diaDa(semana)],
    queryFn: ({ signal }) =>
      listarHorariosPublicos(
        token,
        { servicoId, de: diaDa(semana), dias: DIAS_POR_SEMANA_PUBLICA },
        { signal },
      ),
    staleTime: VALIDADE_MS,
  });

  const achada = useQuery({
    queryKey: [...base, 'procura', hoje, procura.desde],
    queryFn: async ({ signal }) => {
      const fim = Math.min(procura.desde + SEMANAS_POR_PROCURA, SEMANAS_PUBLICAS);

      for (let semana = procura.desde; semana < fim; semana += 1) {
        const { horarios } = await queryClient.fetchQuery(consultaDa(semana));

        signal.throwIfAborted();

        if (horarios.length > 0) {
          return { semana, proxima: null };
        }
      }

      return { semana: null, proxima: fim < SEMANAS_PUBLICAS ? fim : null };
    },
    enabled: aberta === null,
    staleTime: VALIDADE_MS,
    refetchOnWindowFocus: false,
  });

  const procurando = aberta === null && !achada.data;
  const semana = aberta ?? achada.data?.semana ?? procura.naFalta;
  const horarios = useQuery({
    ...consultaDa(semana),
    enabled: !procurando,
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
  });

  // Até onde já se sabe que não há vaga: a próxima procura continua dali.
  const continuarDe =
    aberta === null ? (achada.data?.proxima ?? null) : aberta + 1 < SEMANAS_PUBLICAS && aberta + 1;

  return {
    semana,
    de: diaDa(semana),
    ate: somarDiasPublico(diaDa(semana), DIAS_POR_SEMANA_PUBLICA - 1),
    procurando: procurando && !achada.error,
    /** A semana mostrada foi a procura que achou, adiante da que se via. */
    pulou: aberta === null && Boolean(achada.data?.semana) && semana > procura.naFalta,
    /** Nenhuma das semanas do link tem vaga daqui em diante. */
    acabou: aberta === null && achada.data?.semana === null && achada.data.proxima === null,
    horarios: horarios.data?.horarios,
    trocando: horarios.isPlaceholderData,
    erro: procurando ? achada.error : horarios.data ? null : horarios.error,
    tentarDeNovo: () => (procurando ? achada.refetch() : horarios.refetch()),
    irPara: setAberta,
    procurarAdiante:
      typeof continuarDe === 'number'
        ? () => {
            setProcura({ desde: continuarDe, naFalta: semana });
            setAberta(null);
          }
        : null,
  };
}
