---
name: agenda
description: Agenda no frontend (grade, lista, reservas, cadastro de equipe e salas, lista de espera e agendamento público). Usar em src/modules/agenda/.
---

# Agenda

## Regras

- Proteja as rotas com `PortaoDaAgenda`: exige o módulo `agenda` e a flag `agenda.base`.
- Mostre datas no fuso da empresa que a API devolve; elas trafegam em UTC.
- Posicione a grade com `src/modules/agenda/lib/grade.js` e calcule datas com `src/modules/agenda/lib/calendario.js`; não traga biblioteca de calendário.
- Mande `chaveDeIdempotencia` ao reservar.
- Transforme recusa 409 em texto só em `src/modules/agenda/lib/recusas.js` e releia o quadro.
- Arrastar e "Remarcar" chamam a mesma função.
- MASTER só consulta nesta tela.
- Se mover o negócio ao agendar falhar, mantenha o agendamento e avise.
- Os primeiros passos do cadastro (`lib/passos-do-cadastro.js`) só somem com quem atende, serviço e expediente prontos.
- Sem serviço ativo, use `SemServicos`; opção única de serviço ou de quem atende já vem escolhida (`escolhaOuUnica`).
- No link público, só `use-horarios-publicos.js` lê horários: o back aceita 40 leituras por minuto de cada aparelho.
- Fale "Quem atende" no uso e "Equipe e salas" no cadastro.

## Exemplar

- Página: `src/modules/agenda/pages/agenda-page.jsx`
- Reserva: `src/modules/agenda/components/agendar-dialog.jsx`

## Armadilhas

- `LinhaDoCadastro` já é um `ItemPresente`: a lista que a usa precisa de `PresencaDeItens`.
- `/agendar/` é página pública, em árvore separada: veja [plataforma](../plataforma/SKILL.md).
- O Google Agenda é ligado por usuário em Minha conta; o OPERADOR só vincula o próprio profissional.

## Validar

- `node --test "src/modules/agenda/**/*.test.js"` e `pnpm test:e2e agenda agendamento-publico`.
- Teste com o navegador em fuso diferente do da empresa.
