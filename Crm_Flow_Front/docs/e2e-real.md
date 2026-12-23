# Testes de ponta a ponta com o back real

`e2e/` testa as telas com a API simulada. `e2e-real/` sobe o sistema inteiro (front, API, workers,
Postgres e Redis) e confere os fluxos que cruzam tudo.

```sh
pnpm test:e2e:real                 # tudo
pnpm test:e2e:real login           # um arquivo; o que vier depois vai ao Playwright
```

Precisa de Docker, `openssl`, o Chromium do Playwright (`pnpm exec playwright install chromium`, ou
`CHROMIUM_PATH`) e as dependências do back instaladas. O back é procurado em `../../Crm_Flow_Back`;
`E2E_BACK_DIR` aponta outra pasta.

## O que o comando faz

1. Sobe Postgres e Redis em contêineres sem volume, em portas livres.
2. Copia o back para uma pasta temporária **sem `.env`** e aplica as migrations. O ambiente do back é
   montado do zero: nenhuma credencial da máquina chega a ele.
3. Semeia três empresas fictícias (`infra/empresas.js`) e sobe a API e os workers `crm`,
   `atendimento` e `agenda`.
4. Gera o build do front com `/api` na mesma origem, como em produção, e roda o Playwright.
5. Derruba e apaga tudo o que subiu, também com Ctrl+C ou falha.

Os logs ficam em `test-results/e2e-real-logs/`; o trace da falha, em `test-results/e2e-real/`.

## Dublês

- **Meta:** `infra/meta-falsa.js` é um servidor HTTPS local, ligado por `WHATSAPP_GRAPH_URL`. O
  webhook é assinado com o segredo do teste, como a Meta faria.
- **IA:** sem provedor configurado; o bot não responde.
- **Rede:** `infra/bloqueio-de-rede.js` só deixa os processos Node do back falarem com esta máquina.
  Uma tentativa de sair faz a execução falhar e diz qual foi o destino.

Nada disso muda o código de produção.

## No CI

Job `e2e-real` de `quality.yml`. O repositório do back é outro: se for privado, crie o segredo
`CRM_FLOW_BACK_TOKEN` (só leitura de conteúdo). As variáveis `E2E_BACK_REPO` e `E2E_BACK_REF`
escolhem outro repositório ou branch; sem elas, vale a branch padrão.
