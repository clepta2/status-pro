# status-pro

API de status das APIs próprias em Cloudflare Workers.
Mede ao vivo o `/health` de cada API monitorada (cadastro embutido, cerca de
50 serviços) e devolve o estado agregado e por serviço, com cache de 60s,
ETag e badges SVG. Sem nota, sem SLA e sem uptime prometido: é a medição do
momento.

Base: `https://status-pro-api.lukbras847.workers.dev`

## Rotas

- `GET /health` — saúde desta API
- `GET /api/status` — medição de todas as monitoradas
- `GET /api/status/{name}` — medição de uma API pelo nome
- `GET /badge.svg` — badge SVG agregado
- `GET /badge/{name}.svg` — badge SVG de uma API
- `GET /fontes` — fontes e como a medição é feita
- `GET /openapi.json` — OpenAPI

## Uso

Leitura pública, sem chave. Escrita e exclusão respondem 405.
Cota declarada no `/health`: 60 requisições por minuto por IP, contagem
aproximada por isolate; acima disso, 429 com `Retry-After` de 60 segundos.
Há também binding de rate limit de 300/60s nas settings do worker.

## Código

`worker.js` é o código vivo do worker `status-pro-api` (conta lukbras847),
gravado em 2026-12-28 a partir da versão `4873a235` (deployment `cda4f987`)
publicada na Cloudflare.
