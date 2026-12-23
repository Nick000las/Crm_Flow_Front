import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  agendaDisponivel,
  agruparHorariosPorDia,
  estadoDaReserva,
  formatarDataHora,
  formatarHora,
  janelaDeBusca,
  novaChaveDeAgendamento,
  oportunidadesParaMover,
  podeAgendar,
  podeMudarReserva,
  recursosDoServico,
  rotuloDoDia,
  temSemanaSeguinte,
  textoDoConflito,
} from './agendamentos.js';

const COM_AGENDA = Object.freeze({
  role: 'OPERADOR',
  modulosAtivos: ['crm', 'agenda'],
  featuresAtivas: ['agenda.base'],
});
const AGORA = new Date('2030-03-10T12:00:00Z');

describe('agenda disponível', () => {
  it('exige o módulo contratado e a flag', () => {
    assert.equal(agendaDisponivel(COM_AGENDA), true);
    assert.equal(agendaDisponivel({ ...COM_AGENDA, modulosAtivos: ['crm'] }), false);
    assert.equal(agendaDisponivel({ ...COM_AGENDA, featuresAtivas: [] }), false);
    assert.equal(agendaDisponivel(null), false);
  });

  it('sem `modulosAtivos` na sessão a seção NÃO aparece (diferente do menu)', () => {
    assert.equal(agendaDisponivel({ role: 'DONO', featuresAtivas: ['agenda.base'] }), false);
  });

  it('agendam DONO, MASTER e OPERADOR com a agenda; outro papel só consulta', () => {
    for (const role of ['DONO', 'MASTER', 'OPERADOR']) {
      assert.equal(podeAgendar({ ...COM_AGENDA, role }), true);
    }

    assert.equal(podeAgendar({ ...COM_AGENDA, role: 'BOT' }), false);
    assert.equal(podeAgendar({ ...COM_AGENDA, modulosAtivos: [] }), false);
  });
});

describe('data e hora no fuso do tenant', () => {
  it('mostra a hora local do fuso, não a do navegador', () => {
    assert.equal(formatarHora('2030-03-11T15:30:00Z', 'America/Sao_Paulo'), '12:30');
    assert.equal(formatarHora('2030-03-11T15:30:00Z', 'Asia/Tokyo'), '00:30');
  });

  it('o dia vira o do fuso quando a virada de data cai entre os dois', () => {
    assert.match(formatarDataHora('2030-03-11T02:30:00Z', 'America/Sao_Paulo', AGORA), /10\/03/);
    assert.match(formatarDataHora('2030-03-11T02:30:00Z', 'Asia/Tokyo', AGORA), /11\/03/);
  });

  it('o ano só aparece quando não é o corrente; fuso inválido não quebra', () => {
    assert.doesNotMatch(formatarDataHora('2030-03-11T15:00:00Z', 'UTC', AGORA), /2030/);
    assert.match(formatarDataHora('2031-03-11T15:00:00Z', 'UTC', AGORA), /2031/);
    assert.match(formatarDataHora('2030-03-11T15:00:00Z', 'Nao/Existe', AGORA), /às 12:00/);
  });

  it('rótulo do dia a partir da data local', () => {
    assert.equal(rotuloDoDia('2030-03-11'), 'seg, 11/03');
  });
});

describe('estado da reserva', () => {
  const base = { fim: '2030-03-11T16:00:00Z', motivoCancelamento: null };

  it('confirmada e pendente à frente; realizada depois do fim', () => {
    assert.equal(estadoDaReserva({ ...base, estado: 'confirmada' }, AGORA).rotulo, 'Confirmado');

    assert.equal(
      estadoDaReserva({ ...base, estado: 'pendente_confirmacao' }, AGORA).variante,
      'warning',
    );

    assert.equal(
      estadoDaReserva({ ...base, estado: 'confirmada', fim: '2030-03-09T10:00:00Z' }, AGORA).rotulo,
      'Realizado',
    );
  });

  it('cancelada diz quem cancelou ou que expirou', () => {
    const cancelada = { ...base, estado: 'cancelada' };

    assert.equal(
      estadoDaReserva({ ...cancelada, motivoCancelamento: 'cliente' }, AGORA).rotulo,
      'Cancelado pelo cliente',
    );

    assert.equal(
      estadoDaReserva({ ...cancelada, motivoCancelamento: 'expirada' }, AGORA).rotulo,
      'Expirou sem confirmação',
    );

    assert.equal(estadoDaReserva(cancelada, AGORA).variante, 'destructive');
  });

  it('só dá para mudar a ativa que ainda não acabou', () => {
    assert.equal(podeMudarReserva({ ...base, estado: 'confirmada' }, AGORA), true);
    assert.equal(podeMudarReserva({ ...base, estado: 'cancelada' }, AGORA), false);

    assert.equal(
      podeMudarReserva({ estado: 'confirmada', fim: '2030-03-09T10:00:00Z' }, AGORA),
      false,
    );
  });
});

describe('horários livres', () => {
  it('agrupa por dia local, na ordem recebida', () => {
    const dias = agruparHorariosPorDia([
      { inicio: '2030-03-11T12:00:00Z', fim: '2030-03-11T12:30:00Z', data: '2030-03-11' },
      { inicio: '2030-03-11T13:00:00Z', fim: '2030-03-11T13:30:00Z', data: '2030-03-11' },
      { inicio: '2030-03-12T12:00:00Z', fim: '2030-03-12T12:30:00Z', data: '2030-03-12' },
    ]);

    assert.deepEqual(
      dias.map((dia) => [dia.data, dia.horarios.length]),
      [
        ['2030-03-11', 2],
        ['2030-03-12', 1],
      ],
    );

    assert.deepEqual(agruparHorariosPorDia([]), []);
  });

  it('a janela são 7 dias por semana, sem começar no passado', () => {
    const primeira = janelaDeBusca(0, AGORA);
    const segunda = janelaDeBusca(1, AGORA);

    assert.equal(primeira.de, '2030-03-10T12:00:00.000Z');
    assert.equal(primeira.ate, '2030-03-17T12:00:00.000Z');
    assert.equal(segunda.de, primeira.ate);
    assert.equal(temSemanaSeguinte(0), true);
    assert.equal(temSemanaSeguinte(7), false);
  });
});

describe('recursos do serviço', () => {
  const recursos = [
    { id: 'a', nome: 'Ana', ativo: true },
    { id: 'b', nome: 'Bia', ativo: false },
    { id: 'c', nome: 'Caio', ativo: true },
  ];

  it('só os ativos que atendem o serviço', () => {
    assert.deepEqual(
      recursosDoServico(recursos, { recursoIds: ['a', 'b'] }).map((item) => item.id),
      ['a'],
    );

    assert.deepEqual(recursosDoServico(recursos, null), []);
  });
});

describe('conflito de horário', () => {
  it('ocupado tem frase própria; outros motivos, a genérica; fora de 409, nada', () => {
    assert.match(textoDoConflito({ status: 409, details: { motivo: 'ocupado' } }), /ocupado/);
    assert.match(textoDoConflito({ status: 409, details: { motivo: 'bloqueado' } }), /disponível/);
    assert.equal(textoDoConflito({ status: 409, details: {} }), null);
    assert.equal(textoDoConflito({ status: 400 }), null);
    assert.equal(textoDoConflito(null), null);
  });

  it('a chave de idempotência muda a cada chamada', () => {
    assert.notEqual(novaChaveDeAgendamento(), novaChaveDeAgendamento());
  });
});

describe('mover a oportunidade ao agendar', () => {
  const funil = {
    id: 'p1',
    nome: 'Vendas',
    status: [
      { key: 'novo', label: 'Novo', category: 'aberto', ativo: true },
      { key: 'agendado', label: 'Agendado', category: 'aberto', ativo: true },
      { key: 'velho', label: 'Velho', category: 'aberto', ativo: false },
      { key: 'ganho', label: 'Ganho', category: 'ganho', ativo: true },
      { key: 'perdido', label: 'Perdido', category: 'perdido', ativo: true },
    ],
  };
  const aberta = {
    id: 'o1',
    pipelineId: 'p1',
    titulo: 'Plano',
    status: 'novo',
    categoria: 'aberto',
  };

  it('oferece só etapas ABERTAS e ativas, sem a atual; Ganho e Perdido ficam fora', () => {
    const [item] = oportunidadesParaMover([aberta], [funil]);

    assert.deepEqual(item.etapas, [{ valor: 'agendado', rotulo: 'Agendado' }]);
    assert.equal(item.rotulo, 'Vendas · Plano');
  });

  it('não oferece oportunidade ganha, arquivada ou sem etapa visível', () => {
    assert.deepEqual(
      oportunidadesParaMover(
        [
          { ...aberta, categoria: 'ganho' },
          { ...aberta, arquivadaEm: '2030-01-01T00:00:00Z' },
          { ...aberta, status: undefined },
        ],
        [funil],
      ),
      [],
    );
  });
});
