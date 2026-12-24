# Assinaturas: pendências

Conferido em 23/12/2026. O front do **M9.3b** (Pix Automático) está pronto. O front do **M9.3** (cobrança pelo Asaas) está pronto. O front do **M9.8** (migrar quem paga por fora) está pronto. O front do **M9.7** (métricas, no módulo e no painel do MASTER) está pronto. O front do **M9.6** (desfazer pagamento, reembolsar, dar desconto e adiar) está pronto, com os seis ajustes combinados com o back. Contrato: `docs/negocio/handoff-front-m9.md`, no back.

## Antes de publicar

- [ ] **Teste com a API real.** Até aqui, só API simulada. Testar: pagar, desfazer, reembolsar, dar desconto (parcial e de 100%), adiar, contratar e trocar com `previaHash`, empresa suspensa pela régua e pelo MASTER, o desfazer do MASTER, migrar (com e sem sugestão, dia 31) e desfazer a migração. No sandbox do Asaas: ligar e desligar um cliente, pagar com Pix, boleto e cartão, cartão automático, reembolso total e parcial, pagar duas vezes e devolver, e uma falha com "Tentar de novo". No Pix Automático: autorizar pelo QR Code, débito feito, recusado com nova tentativa e não realizado, cancelar no banco, desligar a oferta com débito marcado e o 409 `debito`.
- [ ] **Publicar o back primeiro**, com as migrações até a `0142`, e depois o front.
- [ ] **Não dar desconto antes de o front novo estar no ar:** o front anterior mostra o valor sem o desconto.

## A combinar com o back (M9.3 e M9.3b)

- [ ] **Próxima cobrança já enviada:** o link e a falha do envio antecipado não vêm em nenhuma rota. O aviso `assinaturas.asaas_falha` manda abrir a assinatura "para ver o motivo", e ele só aparece quando a cobrança nasce.
- [ ] **Débito da próxima cobrança:** `asaas.debito` só vem na lista de cobranças, e o débito é marcado antes de a próxima nascer. Até lá, a tela da assinatura não mostra o dia do débito nem explica o 409 `debito` da troca de plano.
- [ ] **Devolver a próxima, paga antes:** a mensagem do 409 em `proximaCobranca` manda devolver o pagamento, mas o contrato só prevê o botão na sobra.

## Outras

- [ ] **Testes de navegador:** 2 falhas antigas em `e2e/atendimento-fluxo-completo.spec.js`; a API simulada não conhece `/crm/export/permissao` e `/legal/pendencias`.

## Etapas ainda sem contrato para o front

- M9.5.
