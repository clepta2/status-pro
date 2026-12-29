// status-pro-api — status medido das APIs públicas do catálogo.
// Leitura pública sem chave. Escrita: 405. Sem nota, sem SLA, sem uptime
// inventado: só o que foi medido nesta checagem (latência, código HTTP e
// conteudo_ok: o corpo do /health é JSON com ok:true, campo aditivo que não
// muda o resumo up/down, que segue só pelo código HTTP). Badge SVG em
// /badge.svg mostra só o resumo da última medição; o histórico das
// medições fica registrado no Supabase (ver HISTORICO_TEXTO), sem SLA.
// /badge/{nome}.svg mostra o estado de uma API na mesma medição: no ar,
// degradado por latência acima do limiar ou fora. Nome desconhecido: 404.
// /api/status manda ETag derivado do corpo da medicao em cache: If-None-Match
// igual volta 304 sem corpo; medicao nova (?refresh=1) muda o corpo e o ETag.
// /api/status/{nome} (desde 1.9.0) manda ETag derivado do estado medido
// (nome, ok, HTTP, conteudo_ok, degradado, erro, via), sem measured_at nem
// latencia: a medicao segue feita na hora, sem cache, e o 304 diz que o
// estado nao mudou desde a copia do cliente, nao que a latencia repetiu.
// Desde 1.8.0 a propria status-pro entra na lista (41 no total): ela se mede
// por dentro (via self_internal), porque worker da mesma conta nao se chama
// por workers.dev; o /health dela e o corpo que este codigo monta e confere.
// Desde 1.10.0 a lista cobre as 49 APIs do catalogo do Espaco: entraram
// sons-pro e cores-pro (lukbras847, via https), criadas na divisao de
// som e cor da apresentacao-pro e que faltavam no cadastro (47 -> 49).
// O /health das duas (e o da apresentacao-pro) nao traz ok:true, e sim
// status:"operational": conteudo_ok delas fica false (divergente) pelo
// criterio declarado, sem mudar o resumo up/down, que segue pelo HTTP.
// Desde 1.13.0 a lista cobre as 49 APIs do catalogo: entrou paleta-pro
// (lukbras847, via binding SVC_PALETA), a fabrica de paletas publicada
// em 2026-12-28 ja com os tres cadastros no mesmo lote (worker,
// gateway e catalogo). O /health dela traz ok:true.
// Em 2026-12-26 a geradordepessoas-pro saiu da lista (49 -> 48): ela foi
// aposentada na juncao com a geradorfake-pro e o worker dela responde 410
// de proposito, apontando para a geradorfake-pro. Contar esse 410 como
// queda deixava o resumo em 48/49 para sempre, sem nenhuma API viva fora
// do ar. O binding SVC_GERADORPESSOAS segue nas settings, sem uso:
// nenhum servico da lista o referencia mais.
// Desde 1.14.0 a lista cobre as 50 APIs do catalogo: entrou curriculo-pro
// (conta da faculdade, via https), migrada na consolidacao de UI/UX de
// 2026-12-28 e que tinha ficado fora do cadastro no lote que corrigiu
// as URLs das migradas. O /health dela traz ok:true.
// Desde 1.15.0 a sons-pro e medida pelo host da conta da faculdade
// (jeferson58831, via https): ela migrou na consolidacao de UI/UX de
// 2026-12-28 e o cadastro seguia medindo a origem pelo binding
// SVC_SONS, que fica nas settings, sem uso. O /health da copia e
// igual ao da origem, ok:true incluido.
export const VERSION = "1.15.0";
const CATALOG_URL = "https://ponteshub.com.br/"; // link "voltar para o catálogo"
const CACHE_SECONDS = 60;
const TIMEOUT_MS = 5000;
const RATE_LIMIT = 60; // por IP, por minuto, por isolate
// Degradado por latência: campo aditivo derivado da latência já medida nesta
// checagem. Limiar declarado aqui e na resposta: respondeu no ar, mas o
// /health levou mais de 1000 ms. Não muda ok, resumo nem badge, e uma
// medição só não vira média nem SLA. API fora não é "degradada":
// degradado null, porque o resumo já diz que ela está fora.
export const DEGRADADO_LIMIAR_MS = 1000;
export function classificarLatencia(r) {
  if (!r.ok) return { degradado: null, degradado_motivo: "api_fora_pelo_criterio_http" };
  return r.latency_ms > DEGRADADO_LIMIAR_MS
    ? { degradado: true, degradado_motivo: "latencia_acima_do_limiar" }
    : { degradado: false, degradado_motivo: "latencia_dentro_do_limiar" };
}

// Hosts canônicos das APIs públicas do catálogo (auditoria de 2026-12-16).
// Só APIs públicas: nenhum site ou serviço interno entra nesta lista.
export const SERVICES = [
  ["antifraude-pro", "https://antifraude-pro-api.sharlayout.workers.dev/health"],
  ["bancos-pro", "https://bancos-pro-api.sharlayout.workers.dev/health"],
  ["boletovalidator-pro", "https://boletovalidator-pro-api.lukbras847.workers.dev/health"],
  ["ceps-pro", "https://ceps-pro-api.vicknovais03.workers.dev/health"],
  ["clientinspector-pro", "https://clientinspector-pro-api.clepta2.workers.dev/health"],
  ["cnpj-pro", "https://cnpj-pro-api.lukbras847.workers.dev/health"],
  ["cpfvalidator-pro", "https://cpfvalidator-pro-api.lukbras847.workers.dev/health"],
  ["ievalidator-pro", "https://ievalidator-pro-api.lukbras847.workers.dev/health"],
  ["passvalidator-pro", "https://passvalidator-pro-api.clepta3.workers.dev/health"],
  ["pixvalidator-pro", "https://pixvalidator-pro-api.pixvalidator.workers.dev/health"],
  ["validadormail-pro", "https://validadormail-pro-api.clepta3.workers.dev/health"],
  ["validadortel-pro", "https://validadortel-pro-api.diffstoregja2.workers.dev/health"],
  ["clima-pro", "https://clima-pro-api.lukbras847.workers.dev/health"],
  ["cotacoes-pro", "https://cotacoes-pro-api.ssharlatublin.workers.dev/health"],
  ["feriados-pro", "https://feriados-pro-api.lukbras847.workers.dev/health"],
  ["fichatecnica-pro", "https://fichatecnica-pro-api.lukbras847.workers.dev/health"],
  ["municipios-pro", "https://municipios-pro-api.lukbras847.workers.dev/health"],
  ["ncmfiscal-pro", "https://ncmfiscal-pro-api.diffstore264.workers.dev/health"],
  ["placas-pro", "https://placas-pro-api.clepta2.workers.dev/health"],
  ["rotas-pro", "https://rotas-pro-api.clepta2.workers.dev/health"],
  ["graficos-pro", "https://graficos-pro-api.jeferson58831.workers.dev/health"],
  ["icons-pro", "https://icons-pro-api.jeferson58831.workers.dev/health"],
  ["pdf-pro", "https://pdf-pro-api.ssharlatublin.workers.dev/health"],
  ["qrcode-pro", "https://qrcode-pro-api.jeferson58831.workers.dev/health"],
  ["tradninja-pro", "https://tradninja-pro-api.sharlanovais.workers.dev/health"],
  ["futebol-pro", "https://futebol-pro-api.clepta2.workers.dev/health"],
  ["geradorfake-pro", "https://geradorfake-pro-api.lukbras847.workers.dev/health"],
  ["compliance-pro", "https://compliance-pro-api.lukbras847.workers.dev/health"],
  ["cripto-ticker-pro", "https://cripto-ticker-pro-api.lukbras847.workers.dev/health"],
  ["fipe-pro", "https://fipe-pro-api.lukbras847.workers.dev/health"],
  ["geoip-pro", "https://geoip-pro-api.lukbras847.workers.dev/health"],
  ["ocr-pro", "https://ocr-pro-api.lukbras847.workers.dev/health"],
  ["rastreio-pro", "https://rastreio-pro-api.lukbras847.workers.dev/health"],
  ["sports-odds-pro", "https://sports-odds-pro-api.lukbras847.workers.dev/health"],
  ["imei-pro", "https://imei-pro-api.lukbras847.workers.dev/health"],
  ["etiqueta-pro", "https://etiqueta-pro-api.jeferson58831.workers.dev/health"],
  ["fiscal-pro", "https://fiscal-pro-api.diffstore264.workers.dev/health"],
  ["financeiro-pro", "https://financeiro-pro-api.diffstore264.workers.dev/health"],
  ["paises-pro", "https://paises-pro-api.diffstore264.workers.dev/health"],
  ["apresentacao-pro", "https://apresentacao-pro-api.jeferson58831.workers.dev/health"],
  ["sons-pro", "https://sons-pro-api.jeferson58831.workers.dev/health"],
  ["cores-pro", "https://cores-pro-api.jeferson58831.workers.dev/health"],
  ["paleta-pro", "https://paleta-pro-api.jeferson58831.workers.dev/health"],
  ["danfe-pro", "https://danfe-pro-api.lukbras847.workers.dev/health"],
  ["nfse-pro", "https://nfse-pro-api.ssharlatublin.workers.dev/health"],
  ["fatura-pro", "https://fatura-pro-api.ssharlatublin.workers.dev/health"],
  ["relatorios-pro", "https://relatorios-pro-api.ssharlatublin.workers.dev/health"],
  ["links-pro", "https://links-pro-api.lukbras847.workers.dev/health"],
  ["curriculo-pro", "https://curriculo-pro-api.jeferson58831.workers.dev/health"],
  ["status-pro", "https://status-pro-api.lukbras847.workers.dev/health"],
].map(([name, url]) => ({ name, url }));

const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const e = hits.get(ip);
  if (!e || now - e.start > 60000) { hits.set(ip, { start: now, n: 1 }); return false; }
  e.n++;
  if (hits.size > 5000) hits.clear();
  return e.n > RATE_LIMIT;
}

function headers(extra = {}) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, If-None-Match",
    "Access-Control-Expose-Headers": "ETag",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "X-Frame-Options": "DENY",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "Permissions-Policy": "geolocation=(), camera=(), microphone=()",
    ...extra,
  };
}
const json = (obj, status = 200, extra = {}) =>
  new Response(JSON.stringify(obj, null, 2), {
    status, headers: headers({ "Content-Type": "application/json; charset=utf-8",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cache-Control": "no-store", ...extra }),
  });

// Workers da mesma conta não se chamam por workers.dev (404 da Cloudflare):
// os 26 serviços da lukbras847 vão por service binding, medição real do
// mesmo jeito. Até 2026-12-24 o mapa cobria só 5 e os outros 21 da conta
// apareciam "fora" com 404 em toda medição, sem estarem fora.
const BINDINGS = { "fichatecnica-pro": "SVC_FICHATECNICA", "boletovalidator-pro": "SVC_BOLETO", "cnpj-pro": "SVC_CNPJ", "ievalidator-pro": "SVC_IE",
  "imei-pro": "SVC_IMEI",
  "cpfvalidator-pro": "SVC_CPF", "clima-pro": "SVC_CLIMA", "feriados-pro": "SVC_FERIADOS",
  "municipios-pro": "SVC_MUNICIPIOS",
  "geradorfake-pro": "SVC_GERADORFAKE", "compliance-pro": "SVC_COMPLIANCE",
  "cripto-ticker-pro": "SVC_CRIPTO", "fipe-pro": "SVC_FIPE", "geoip-pro": "SVC_GEOIP",
  "ocr-pro": "SVC_OCR", "rastreio-pro": "SVC_RASTREIO", "sports-odds-pro": "SVC_SPORTS_ODDS",
  "danfe-pro": "SVC_DANFE", "links-pro": "SVC_LINKS" };
// Marcador de conteúdo: as APIs monitoradas respondem JSON com ok:true no
// /health (conferido uma a uma em 2026-12-18; apresentacao-pro é a exceção
// conhecida: devolve 200 com status operational e sem ok:true, então o
// marcador dela é conteudo_ok false, sem mudar o resumo). Health 200 com página de erro,
// JSON sem ok ou ok:false não é o corpo esperado: conteudo_ok false. Sem
// resposta ou corpo grande demais para conferir: conteudo_ok null (incerto),
// nunca chute. O campo é aditivo: ok e o resumo up/down seguem só pelo HTTP.
export const CONTEUDO_ESPERADO = "JSON com ok:true no corpo do /health";
const CONTEUDO_MAX_BYTES = 65536;
export function conferirConteudo(texto) {
  let corpo;
  try { corpo = JSON.parse(texto); } catch {
    return { conteudo_ok: false, conteudo_motivo: "corpo_nao_json" };
  }
  if (!corpo || typeof corpo !== "object" || Array.isArray(corpo))
    return { conteudo_ok: false, conteudo_motivo: "json_sem_objeto" };
  if (corpo.ok === true)
    return { conteudo_ok: true, conteudo_motivo: "ok_true_no_json" };
  if (corpo.ok === false)
    return { conteudo_ok: false, conteudo_motivo: "ok_false_no_json" };
  return { conteudo_ok: false, conteudo_motivo: "json_sem_campo_ok" };
}
export async function checkOne(svc, fetchFn = fetch, env = {}) {
  const t0 = Date.now();
  if (svc.name === "status-pro") {
    // Medicao de si mesma, sem fetch: worker da mesma conta nao se chama por
    // workers.dev (404 da Cloudflare, mesma razao dos service bindings) e um
    // fetch para si mesma seria chamada externa de qualquer forma. A prova
    // aqui e o proprio codigo do /health executando: monta o mesmo corpo
    // ok:true que a rota /health devolve e confere com conferirConteudo.
    // via "self_internal" deixa o caminho explicito na resposta.
    const conteudo = conferirConteudo(JSON.stringify({ ok: true, service: "status-pro-api", version: VERSION }));
    const medida = { name: svc.name, url: svc.url, ok: true, http_status: 200,
      latency_ms: Date.now() - t0, via: "self_internal", error: null,
      conteudo_esperado: CONTEUDO_ESPERADO, ...conteudo };
    return { ...medida, ...classificarLatencia(medida) };
  }
  const binding = env[BINDINGS[svc.name]];
  const via = binding ? "service_binding" : "https";
  try {
    const doFetch = binding ? binding.fetch.bind(binding) : fetchFn;
    const r = await doFetch(svc.url, {
      method: "GET",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "User-Agent": "status-pro-api/1.3 (+monitor proprio)",
        "Accept": "application/json" },
      redirect: "follow",
    });
    // Lê o corpo com teto para conferir o marcador; não expõe o conteúdo.
    let conteudo = { conteudo_ok: null, conteudo_motivo: "corpo_nao_lido" };
    try {
      const buf = await r.arrayBuffer();
      conteudo = buf.byteLength > CONTEUDO_MAX_BYTES
        ? { conteudo_ok: null, conteudo_motivo: "corpo_grande_demais_para_conferir" }
        : conferirConteudo(new TextDecoder().decode(buf));
    } catch { conteudo = { conteudo_ok: null, conteudo_motivo: "corpo_nao_lido" }; }
    const medida = { name: svc.name, url: svc.url, ok: r.status >= 200 && r.status < 400,
      http_status: r.status, latency_ms: Date.now() - t0, via, error: null,
      conteudo_esperado: CONTEUDO_ESPERADO, ...conteudo };
    return { ...medida, ...classificarLatencia(medida) };
  } catch (e) {
    const medida = { name: svc.name, url: svc.url, ok: false, http_status: null,
      latency_ms: Date.now() - t0, via,
      error: e && e.name === "TimeoutError" ? "timeout_5s" : "fetch_failed",
      conteudo_esperado: CONTEUDO_ESPERADO,
      conteudo_ok: null, conteudo_motivo: "sem_resposta_para_conferir" };
    return { ...medida, ...classificarLatencia(medida) };
  }
}

// Evidência separada de conclusão: o que foi medido, o que foi derivado da
// medição, o que não se sabe e a limitação. Inferência fica vazia de propósito:
// esta API não chuta causa de queda.
const LIMITACOES = [
  "Medição pontual: vale para o instante medido (cache de 60s). As medições ficam registradas no histórico, mas histórico registrado não é uptime calculado, nota nem SLA.",
  "Timeout de 5s por checagem: API que demora mais que isso aparece como fora nesta medição.",
  "conteudo_ok confere só o marcador do /health (JSON com ok:true); não testa rota de negócio de nenhuma API e não muda o resumo up/down, que segue pelo código HTTP.",
  `degradado compara a latência desta medição com o limiar declarado de ${DEGRADADO_LIMIAR_MS} ms; uma medição lenta não prova lentidão contínua, não é média nem SLA e não muda o resumo nem o badge.`,
];
export function buildStatusPayload(results, measuredAt) {
  const up = results.filter((r) => r.ok).length;
  const down = results.filter((r) => !r.ok);
  const conteudo = {
    esperado: CONTEUDO_ESPERADO,
    ok: results.filter((r) => r.conteudo_ok === true).length,
    divergente: results.filter((r) => r.conteudo_ok === false).length,
    incerto: results.filter((r) => r.conteudo_ok === null).length,
    nao_muda_resumo: "up/down seguem só pelo critério HTTP 200-399; conteudo_ok é campo aditivo por API",
  };
  const degradadas = results.filter((r) => r.degradado === true);
  const latencia = {
    limiar_ms: DEGRADADO_LIMIAR_MS,
    degradadas: degradadas.length,
    nomes: degradadas.map((r) => r.name),
    criterio: `degradado:true quando a API respondeu no ar (HTTP 200-399) e a latência desta medição passou de ${DEGRADADO_LIMIAR_MS} ms; false dentro do limiar; null quando a API está fora pelo critério HTTP`,
    nao_muda_resumo: "up/down e badge seguem só pelo critério HTTP 200-399; degradado é campo aditivo por API",
  };
  const nomesFora = down.map((r) => r.name).join(", ");
  return {
    service: "status-pro-api",
    version: VERSION,
    measured_at: measuredAt,
    cache_seconds: CACHE_SECONDS,
    mensagem: down.length === 0
      ? `Todas as ${results.length} APIs responderam na medição. Próximo passo: nenhum; para medir de novo, chame /api/status?refresh=1.`
      : `${up} de ${results.length} APIs responderam na medição; fora: ${nomesFora}. Próximo passo: tente de novo em instantes ou veja uma só em /api/status/{nome}.`,
    detalhe: {
      criterio_no_ar: "HTTP 200-399 na chamada GET /health de cada API",
      criterio_conteudo: "conteudo_ok por API: corpo do /health é JSON com ok:true (true), corpo diferente disso (false) ou sem corpo para conferir (null, com conteudo_motivo). Não muda o resumo up/down.",
      criterio_degradado: latencia.criterio + ". Não muda o resumo up/down nem o badge.",
      conteudo,
      latencia,
      timeout_ms: TIMEOUT_MS,
      cache_segundos: CACHE_SECONDS,
      nota: "Latência e código HTTP medidos nesta checagem. " + HISTORICO_TEXTO,
    },
    evidencia: {
      observado: [`Medição feita em ${measuredAt}: chamada GET /health em ${results.length} APIs públicas, com código HTTP e latência de cada uma em services.`],
      derivado: [`Resumo derivado da medição: ${up} no ar e ${down.length} fora pelo critério HTTP 200-399.`,
        `Conteúdo do /health: ${conteudo.ok} com ok:true no JSON, ${conteudo.divergente} divergente e ${conteudo.incerto} incerto; isso não muda o resumo.`,
        `Latência desta medição: ${degradadas.length} degradada(s) acima do limiar de ${DEGRADADO_LIMIAR_MS} ms${degradadas.length ? ` (${latencia.nomes.join(", ")})` : ""}; isso não muda o resumo.`],
      inferencia: [],
      desconhecido: down.length
        ? [`A causa de estar fora (${nomesFora}) não foi medida.`]
        : ["A causa de uma queda futura não é conhecida; esta checagem não mede causa."],
      limitacoes: LIMITACOES,
    },
    note: "Latência e código HTTP medidos nesta checagem. " + HISTORICO_TEXTO,
    summary: { total: results.length, up, down: down.length },
    services: results,
  };
}
export function descreverUm(r, measuredAt) {
  return {
    mensagem: r.ok
      ? `${r.name} respondeu agora (HTTP ${r.http_status}, ${r.latency_ms} ms). Próximo passo: nenhum.`
      : `${r.name} não respondeu bem agora${r.http_status ? ` (HTTP ${r.http_status})` : ""}. Próximo passo: tente de novo em instantes; a causa não foi medida.`,
    detalhe: { criterio_no_ar: "HTTP 200-399 na chamada GET /health",
      criterio_conteudo: "conteudo_ok: corpo do /health é JSON com ok:true; não muda o estado pelo HTTP",
      conteudo_ok: r.conteudo_ok, conteudo_esperado: r.conteudo_esperado,
      conteudo_motivo: r.conteudo_motivo,
      criterio_degradado: `degradado:true quando no ar (HTTP 200-399) e latência desta medição acima de ${DEGRADADO_LIMIAR_MS} ms; false dentro do limiar; null quando fora pelo critério HTTP. Não muda o estado pelo HTTP.`,
      degradado: r.degradado, degradado_motivo: r.degradado_motivo,
      degradado_limiar_ms: DEGRADADO_LIMIAR_MS,
      timeout_ms: TIMEOUT_MS, via: r.via },
    evidencia: {
      observado: [`Medição feita em ${measuredAt}: GET ${r.url} devolveu ${r.http_status ?? "sem resposta"} em ${r.latency_ms} ms${r.error ? ` (erro: ${r.error})` : ""}; conteudo_ok=${r.conteudo_ok} (${r.conteudo_motivo}); degradado=${r.degradado} (${r.degradado_motivo}, limiar ${DEGRADADO_LIMIAR_MS} ms).`],
      derivado: [`Pelo critério HTTP 200-399, ${r.name} está ${r.ok ? "no ar" : "fora"} nesta medição.`],
      inferencia: [],
      desconhecido: r.ok ? ["Se vai continuar no ar depois desta medição, não se sabe."]
        : [`A causa de ${r.name} estar fora não foi medida.`],
      limitacoes: LIMITACOES,
    },
  };
}
function erroJson(error, status, mensagem, proximoPasso, desconhecido, extra = {}, headersExtra = {}) {
  return json({
    error, mensagem, proximoPasso,
    detalhe: { codigo: error, http: status, ...extra },
    evidencia: {
      observado: ["A consulta foi recebida e recusada pelo motivo em mensagem; nada foi alterado."],
      derivado: [], inferencia: [], desconhecido, limitacoes: LIMITACOES,
    },
    ...extra,
  }, status, headersExtra);
}


// --- Historico no Supabase (migracao maputo3 -> lukbras847, desenho de
// 2026-12-24): o STATUS_KV da conta de origem guardava so o cache da ultima
// medicao (chave status:v8, TTL 60s) e sai do desenho. O cache passa a ser a
// linha mais recente de status_medicoes e cada medicao nova grava historico:
// uma linha em status_medicoes (payload inteiro) e uma por API em
// status_servicos, nas tabelas do projeto naobzjvkupgpyjbmyhex.
// Leitura: GET no PostgREST com a publishable key (var SUPABASE_PUBLISHABLE_KEY;
// a RLS das tabelas so permite SELECT para anon/authenticated).
// Gravacao: POST no PostgREST com a secret key, que chega como secret do
// Worker (SUPABASE_SECRET_KEY) e nunca aparece em codigo, pagina ou resposta.
// Sem as vars/secret, ou com o Supabase fora do ar, a API segue medindo e
// respondendo com o memo em memoria do isolate: so nao le cache gravado nem
// grava aquela medicao. Erro de gravacao nao derruba a resposta da medicao,
// mas nao some mais: cada POST confere r.ok, tenta de novo uma vez e a
// falha final sai em console.error com a hora da medicao (correcao de
// 2026-12-24; antes o erro era engolido e medicoes ficavam sem as linhas
// por API no historico, sem rastro nenhum).
// Retencao desenhada (limpeza em lote proprio, ainda nao automatizada):
// payload completo por 7 dias em status_medicoes, 90 dias em status_servicos.
const SUPABASE_URL_PADRAO = "https://naobzjvkupgpyjbmyhex.supabase.co";
const HISTORICO_TEXTO = "Medicoes registradas no historico (Supabase, tabelas status_medicoes e status_servicos; retencao desenhada: payload completo por 7 dias e uma linha por API por 90 dias, limpeza em lote proprio). Historico registrado nao e uptime calculado: sem nota nem SLA.";
function supabaseBase(env) {
  return String((env && env.SUPABASE_URL) || SUPABASE_URL_PADRAO).replace(/\/+$/, "");
}
async function lerCacheSupabase(env) {
  const key = env && env.SUPABASE_PUBLISHABLE_KEY;
  if (!key) return null;
  try {
    const r = await fetch(supabaseBase(env) + "/rest/v1/status_medicoes?select=payload,measured_at&order=measured_at.desc&limit=1", {
      headers: { apikey: key, Authorization: "Bearer " + key, Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!r.ok) return null;
    const rows = await r.json().catch(() => null);
    const row = Array.isArray(rows) && rows[0];
    if (!row || !row.payload || !row.measured_at) return null;
    if (Date.now() - Date.parse(row.measured_at) >= CACHE_SECONDS * 1000) return null;
    return row.payload;
  } catch { return null; }
}
// Um POST no PostgREST com conferencia de r.ok e uma segunda tentativa.
// fetch nao lanca erro em resposta HTTP de erro: sem conferir r.ok, um
// 4xx/5xx do PostgREST some sem rastro (foi assim que medicoes ficaram em
// status_medicoes sem as linhas de status_servicos em 2026-12-24). Falha
// nas duas tentativas lanca erro com a etapa e o status, para o chamador
// registrar. No retry de status_servicos, Prefer de ignore-duplicates: se
// a primeira tentativa gravou mas a resposta se perdeu, a PK
// (measured_at, name) nao duplica nem derruba a gravacao.
async function postSupabase(base, h, tabela, corpo, retryPrefer) {
  let ultimoErro = null;
  for (let tentativa = 1; tentativa <= 2; tentativa++) {
    const headers = tentativa === 2 && retryPrefer ? { ...h, Prefer: retryPrefer } : h;
    try {
      const r = await fetch(base + "/rest/v1/" + tabela, {
        method: "POST", headers, body: JSON.stringify(corpo),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (r.ok) return;
      ultimoErro = new Error("post_" + tabela + "_http_" + r.status);
    } catch (e) {
      ultimoErro = e;
    }
  }
  throw ultimoErro || new Error("post_" + tabela + "_falhou");
}
async function gravarHistoricoSupabase(env, payload) {
  const key = env && env.SUPABASE_SECRET_KEY;
  if (!key) return;
  const base = supabaseBase(env);
  const h = { apikey: key, Authorization: "Bearer " + key,
    "Content-Type": "application/json", Prefer: "return=minimal" };
  const medicao = { measured_at: payload.measured_at, total: payload.summary.total,
    up: payload.summary.up, down: payload.summary.down, payload };
  await postSupabase(base, h, "status_medicoes", medicao, null);
  const linhas = (payload.services || []).map((r) => ({
    measured_at: payload.measured_at, name: r.name, ok: r.ok,
    http_status: r.http_status ?? null, latency_ms: r.latency_ms ?? null,
    conteudo_ok: r.conteudo_ok ?? null, degradado: r.degradado ?? null,
    via: r.via ?? null, error: r.error ?? null }));
  if (linhas.length) await postSupabase(base, h, "status_servicos", linhas,
    "return=minimal,resolution=ignore-duplicates");
}

let memo = null; // {at, payload}
export async function getStatus(refresh = false, env = {}, ctx = null) {
  if (memo && Date.now() - memo.at < (refresh ? 15000 : CACHE_SECONDS * 1000))
    return { payload: memo.payload, cache: "HIT" };
  if (!refresh) {
    const hit = await lerCacheSupabase(env);
    if (hit) { memo = { at: Date.parse(hit.measured_at) || Date.now(), payload: hit }; return { payload: hit, cache: "HIT" }; }
  }
  const results = await Promise.all(SERVICES.map((s) => checkOne(s, fetch, env)));
  const payload = buildStatusPayload(results, new Date().toISOString());
  memo = { at: Date.now(), payload };
  {
    const store = gravarHistoricoSupabase(env, payload).catch((e) => {
      // Gravacao nao derruba a resposta da medicao, mas a falha nao some:
      // fica no log do worker com a hora da medicao e a etapa que falhou.
      console.error(JSON.stringify({ evento: "gravacao_historico_falhou",
        measured_at: payload.measured_at, erro: String((e && e.message) || e) }));
    });
    if (ctx && ctx.waitUntil) ctx.waitUntil(store); else await store;
  }
  return { payload, cache: "MISS" };
}

const PAGE = "<!DOCTYPE html>\n<html lang=\"pt-BR\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>Status Pro • Status medido das APIs do catálogo</title>\n<meta name=\"description\" content=\"Mede na hora o /health de cada API pública do catálogo e mostra estado, código HTTP e latência. Histórico das medições registrado, sem SLA e sem uptime inventado. Sem chave obrigatória.\">\n<link rel=\"icon\" type=\"image/svg+xml\" href=\"https://ponteshub.com.br/brand/favicon.svg\">\n<link rel=\"apple-touch-icon\" href=\"https://ponteshub.com.br/brand/apple-touch-icon.png\">\n<link rel=\"stylesheet\" href=\"https://ponteshub.com.br/styles.css?v=4.0.0\">\n<style>\n.content-wrap{max-width:1180px}\n.hero{background:linear-gradient(135deg,var(--forest-950),var(--forest-850));border-radius:var(--radius-xl);padding:30px 32px;color:#fff;box-shadow:var(--shadow-lg);margin-bottom:18px}\n.hero h1{margin:0 0 10px;color:#fff;font-family:Manrope,sans-serif;font-size:32px;line-height:1.15;letter-spacing:-.03em}\n.hero p{margin:0;max-width:760px;color:#cfe0d8;font-size:14.5px;line-height:1.65}\n.pills{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}\n.pill{padding:5px 12px;border-radius:var(--radius-full);background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);color:var(--mint-light);font-size:11px;font-weight:700}\n.aviso{margin-top:16px;padding:12px 14px;border-radius:var(--radius-md);background:rgba(245,158,11,.14);border:1px solid rgba(245,158,11,.4);color:#fde68a;font-size:13px;line-height:1.55}\n.grid2{display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:start}\n.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:18px 0}\n.card{background:var(--paper);border:1px solid var(--line);border-radius:var(--radius-lg);padding:22px;box-shadow:var(--shadow-sm)}\n.card h2{margin:0 0 6px;font-size:19px;letter-spacing:-.02em;color:var(--ink)}\n.card h3{margin:0 0 6px;font-size:15px;color:var(--ink)}\n.card p,.card li{color:var(--muted);font-size:13.5px;line-height:1.6}\n.kicker{font-size:10px;font-weight:800;letter-spacing:1.2px;color:var(--emerald);text-transform:uppercase}\nlabel{display:block;font-weight:700;font-size:13px;margin:14px 0 5px;color:var(--ink-secondary)}\ninput{width:100%;box-sizing:border-box;padding:12px 14px;border-radius:var(--radius-md);border:1px solid var(--line-hover);background:var(--paper);color:var(--ink);font-size:17px;font-weight:700}\ninput:focus{outline:2px solid var(--mint);outline-offset:2px}\n.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}\n.chip{padding:6px 13px;border-radius:var(--radius-full);border:1px solid var(--line-hover);background:var(--paper-elevated);color:var(--ink-secondary);font-weight:700;font-size:12.5px;cursor:pointer}\n.chip:hover{border-color:var(--mint);color:var(--ink)}\n.btn{margin-top:16px;padding:12px 22px;border:0;border-radius:var(--radius-full);background:var(--mint);color:var(--forest-950);font-weight:800;font-size:15px;cursor:pointer;box-shadow:0 4px 14px var(--mint-glow)}\n.btn.alt{background:var(--forest-900);color:#fff;box-shadow:var(--shadow-sm)}\n.results{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}\n.result{background:var(--paper-elevated);border:1px solid var(--line-light);border-radius:var(--radius-md);padding:13px 15px;min-width:0}\n.result span{display:block;font-size:10.5px;font-weight:800;letter-spacing:.8px;text-transform:uppercase;color:var(--subtle)}\n.result strong{display:block;margin-top:3px;font-size:19px;color:var(--ink);letter-spacing:-.02em;overflow-wrap:anywhere}\n.result small{display:block;margin-top:2px;color:var(--muted);font-size:12px;overflow-wrap:anywhere}\n.lista{display:grid;gap:8px;margin-top:14px}\n.item{display:flex;gap:10px;align-items:center;width:100%;box-sizing:border-box;text-align:left;padding:10px 13px;border:1px solid var(--line-light);border-radius:var(--radius-md);background:var(--paper-elevated);color:var(--ink);cursor:pointer;font-size:13.5px}\n.item:hover{border-color:var(--mint)}\n.item b{font-size:14px}\n.item small{color:var(--muted);margin-left:auto;text-align:right;overflow-wrap:anywhere}\n.terminal{margin-top:18px;background:var(--forest-950);border-radius:var(--radius-lg);overflow:hidden;box-shadow:var(--shadow-md)}\n.term-top{display:flex;align-items:center;gap:8px;padding:11px 16px;background:var(--forest-900);color:#cfe0d8;font-size:12px}\n.dot{width:10px;height:10px;border-radius:50%;flex:none}\n.tabs{margin-left:auto;display:flex;gap:6px}\n.tab{padding:5px 13px;border-radius:var(--radius-full);border:1px solid rgba(255,255,255,.16);background:transparent;color:#cfe0d8;font-weight:700;font-size:12px;cursor:pointer}\n.tab.on{background:var(--mint);color:var(--forest-950);border-color:var(--mint)}\n.terminal pre{margin:0;padding:16px;color:var(--mint-light);font-family:\"JetBrains Mono\",ui-monospace,Consolas,monospace;font-size:12.5px;line-height:1.65;overflow:auto;white-space:pre-wrap;word-break:break-word;max-height:340px}\n.term-foot{display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:12px 16px;background:var(--forest-900);color:#cfe0d8;font-size:12.5px}\n.term-foot .btn{margin:0;padding:9px 18px;font-size:13.5px}\n.method{font-weight:800;color:var(--mint)}\n.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:14px}\n.step{background:var(--paper-elevated);border:1px solid var(--line-light);border-radius:var(--radius-md);padding:16px}\n.step b{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--mint);color:var(--forest-950);margin-bottom:10px}\n.tblwrap{overflow-x:auto}\ntable{width:100%;border-collapse:collapse;font-size:13px}\ntd{padding:9px 8px;border-bottom:1px solid var(--line-light);color:var(--muted);vertical-align:top}\ncode{font-family:\"JetBrains Mono\",ui-monospace,Consolas,monospace;font-size:12.5px;color:var(--ink-secondary);overflow-wrap:anywhere}\nfooter{padding:20px 36px 30px;border-top:1px solid var(--line);color:var(--subtle);font-size:12.5px;text-align:center}\n@media(max-width:900px){.grid2,.grid3,.steps{grid-template-columns:1fr}.hero{padding:24px 20px}.hero h1{font-size:26px}.content-wrap{padding:20px 16px 44px}.topbar{padding:0 16px}}\n@media(max-width:820px){.app-shell{grid-template-columns:minmax(0,1fr)}.sidebar{position:static;height:auto}.results{grid-template-columns:1fr 1fr}}\n@media(max-width:480px){.results{grid-template-columns:1fr}}\nselect{width:100%;box-sizing:border-box;padding:12px 14px;border-radius:var(--radius-md);border:1px solid var(--line-hover);background:var(--paper);color:var(--ink);font-size:17px;font-weight:700}\nselect:focus{outline:2px solid var(--mint);outline-offset:2px}\n.veredito{margin-top:14px;padding:14px 16px;border-radius:var(--radius-md);font-size:14px;line-height:1.55}\n.veredito.ok{background:rgba(16,185,129,.12);border:1px solid rgba(16,185,129,.45);color:var(--ink)}\n.veredito.erro{background:rgba(245,158,11,.14);border:1px solid rgba(245,158,11,.45);color:var(--ink)}\n.ponte-seta{font-size:17px;line-height:1}\n.tblwrap table{table-layout:fixed}\n.tblwrap td:first-child{overflow-wrap:anywhere}\n</style>\n<style>\n#btn-topo{position:fixed;right:18px;bottom:18px;z-index:50;width:44px;height:44px;border:0;border-radius:50%;background:var(--mint);color:var(--forest-950);font-size:20px;font-weight:800;cursor:pointer;box-shadow:var(--shadow-md);display:none}\n#btn-topo.on{display:block}\n.result strong.desc{font-size:15px;line-height:1.45}\n\n<style>\n.estado-ok{color:#137333;font-weight:800}\n.estado-fora{color:#b3261e;font-weight:800}\n.tbl-status td{white-space:nowrap}\n.tbl-status td:first-child{white-space:normal;overflow-wrap:anywhere}\n</style>\n</head>\n<body>\n<div class=\"app-shell\">\n<aside class=\"sidebar\" aria-label=\"Navegação principal\">\n<a class=\"brand\" href=\"https://ponteshub.com.br/#catalogo\" aria-label=\"Ponte API, catálogo\">\n<span class=\"brand-mark\"><img src=\"https://ponteshub.com.br/brand/ponte-mark.svg\" alt=\"\" width=\"26\" height=\"26\"></span>\n<span><strong>ponte</strong><small>API MARKET</small></span>\n</a>\n<nav class=\"primary-nav\">\n<div class=\"nav-section-label\">Funcionalidades</div>\n<a class=\"nav-link\" href=\"#teste\">Medir agora</a>\n<a class=\"nav-link\" href=\"#como\">Como funciona</a>\n<a class=\"nav-link\" href=\"#rotas\">Rotas da API</a>\n<div class=\"nav-section-label\">Projeto</div>\n<a class=\"nav-link\" href=\"https://ponteshub.com.br/#catalogo\">← Voltar ao catálogo</a>\n<a class=\"nav-link\" href=\"https://ponteshub.com.br/#catalogo\">Catálogo</a>\n<a class=\"nav-link\" href=\"https://status-pro-api.lukbras847.workers.dev/health\">Health</a>\n<a class=\"nav-link\" href=\"https://ponteshub.com.br/status\">Status</a>\n<a class=\"nav-link\" href=\"https://status-pro-api.lukbras847.workers.dev/fontes\">Fontes</a>\n</nav>\n<div class=\"sidebar-bottom\">\n<a class=\"status-row\" href=\"https://status-pro-api.lukbras847.workers.dev/health\"><span class=\"status-dot\"></span><span id=\"side-status\">Status medido ao abrir</span></a>\n<div>Medição na hora, só leitura</div>\n<div>feito pela Diff Store</div>\n</div>\n</aside>\n<div class=\"main-area\">\n<header class=\"topbar\">\n<div class=\"breadcrumb\"><span>Workspace</span><span>›</span><strong>Status Pro</strong></div>\n<div class=\"topbar-actions\"><span class=\"environment\"><span class=\"status-dot\"></span>sem chave obrigatória</span></div>\n</header>\n<main class=\"content-wrap\">\n<section class=\"hero\">\n<span class=\"hero-tag\"><span class=\"hero-dot\"></span>STATUS MEDIDO · SÓ LEITURA</span>\n<h1 style=\"color:#fff\">Status Pro • status medido das APIs do catálogo</h1>\n<p>Chama o <code style=\"color:#cfe0d8\">/health</code> de cada API pública do catálogo e mostra o que voltou: estado, código HTTP e latência daquela chamada. A medição vale para o instante em que foi feita e fica em cache por 60 segundos.</p>\n<div class=\"pills\"><span class=\"pill\">48 APIs monitoradas</span><span class=\"pill\">60/min por IP</span><span class=\"pill\">Sem chave</span><span class=\"pill\">Cache de 60s</span></div>\n<div class=\"aviso\"><strong>Histórico registrado, sem SLA.</strong> Cada medição fica registrada no histórico (payload completo por 7 dias e uma linha por API por 90 dias, retenção desenhada; limpeza em lote próprio). Registrar medição não é calcular uptime: não tem uptime de 30 dias, nota nem promessa de disponibilidade para mostrar. API que demora mais de 5 segundos para responder aparece como fora nesta medição.</div>\n</section>\n\n<div class=\"grid2\" id=\"teste\">\n<section class=\"card\">\n<div class=\"kicker\">Teste aqui</div>\n<h2>Medir as APIs agora</h2>\n<p>Ao abrir, esta página já chama a rota real <code>/api/status</code>. O botão pede a medição de novo; o resultado em cache de 60 segundos pode voltar igual. Para forçar uma medição nova, o chip usa <code>?refresh=1</code>, no máximo uma a cada 15 segundos.</p>\n<div class=\"chips\">\n<button class=\"chip\" type=\"button\" data-ex=\"todas\">Todas as APIs</button>\n<button class=\"chip\" type=\"button\" data-ex=\"uma\">Uma API: antifraude-pro</button>\n<button class=\"chip\" type=\"button\" data-ex=\"refresh\">Forçar medição nova</button>\n<button class=\"chip\" type=\"button\" data-ex=\"invalida\">Nome desconhecido (inválido)</button>\n</div>\n<button class=\"btn\" id=\"btn-medir\" type=\"button\">Medir agora</button>\n<div class=\"veredito ok\" id=\"veredito\" aria-live=\"polite\">Medindo…</div>\n</section>\n\n<section class=\"card\">\n<div class=\"kicker\">Resultado</div>\n<h2>O que a API devolveu</h2>\n<p>Os cards vêm da resposta real de <code>/api/status</code>, sem número fixo na página.</p>\n<div class=\"results\" aria-live=\"polite\">\n<div class=\"result\"><span>Total monitoradas</span><strong id=\"r-total\">—</strong><small>APIs na lista desta medição</small></div>\n<div class=\"result\"><span>No ar</span><strong id=\"r-up\">—</strong><small>HTTP 200 a 399 no /health</small></div>\n<div class=\"result\"><span>Fora</span><strong id=\"r-down\">—</strong><small>erro, timeout de 5s ou HTTP fora da faixa</small></div>\n<div class=\"result\"><span>Cache</span><strong id=\"r-cache\">—</strong><small>segundos até medir de novo</small></div>\n<div class=\"result\" style=\"grid-column:1/-1\"><span>Hora da checagem</span><strong class=\"desc\" id=\"r-hora\">—</strong><small>campo measured_at da resposta</small></div>\n<div class=\"result\" style=\"grid-column:1/-1\"><span>Mensagem</span><strong class=\"desc\" id=\"r-msg\">—</strong><small>mensagem que a API devolveu</small></div>\n</div>\n</section>\n</div>\n\n<section class=\"card\" style=\"margin-top:18px\">\n<div class=\"kicker\">Medição</div>\n<h2>API por API</h2>\n<p>Estado, código HTTP, latência e conteúdo do corpo de cada chamada feita nesta medição. Latência é o tempo da chamada ao <code>/health</code>, não uma média.</p>\n<div class=\"tblwrap\"><table class=\"tbl-status\">\n<thead><tr><td><strong>API</strong></td><td><strong>Estado</strong></td><td><strong>HTTP</strong></td><td><strong>Latência</strong></td><td><strong>Conteúdo</strong></td><td><strong>Degradado</strong></td></tr></thead>\n<tbody id=\"linhas\"><tr><td colspan=\"6\">Medindo…</td></tr></tbody>\n</table></div>\n</section>\n\n<section class=\"terminal\" aria-label=\"Exemplo de chamada\">\n<div class=\"term-top\">\n<span class=\"dot\" style=\"background:var(--coral)\"></span><span class=\"dot\" style=\"background:var(--amber)\"></span><span class=\"dot\" style=\"background:var(--emerald)\"></span>\n<span>Chamada real à API</span>\n<span class=\"tabs\"><button class=\"tab on\" type=\"button\" data-lang=\"curl\">cURL</button><button class=\"tab\" type=\"button\" data-lang=\"js\">JavaScript</button></span>\n</div>\n<pre id=\"snippet\"></pre>\n<div class=\"term-foot\">\n<span class=\"method\">GET</span><code style=\"color:#cfe0d8\" id=\"exec-rota\">/api/status</code>\n<button class=\"btn\" id=\"btn-executar\" type=\"button\">Executar</button>\n<span id=\"exec-status\">ainda não executado nesta página</span>\n</div>\n<pre id=\"exec-out\" hidden></pre>\n</section>\n\n<div class=\"grid3\">\n<section class=\"card\"><div class=\"kicker\">Critério</div><h3>No ar é HTTP 200 a 399, conteúdo à parte</h3><p>Cada API recebe um GET no <code>/health</code> dela, com timeout de 5 segundos. Voltou entre 200 e 399, conta como no ar nesta medição. Além disso, cada API traz <code>conteudo_ok</code>: o corpo do <code>/health</code> é JSON com <code>ok:true</code>, ou não é, ou não deu para conferir. Health 200 com corpo errado aparece no campo, sem mudar o resumo. Cada API traz também <code>degradado</code>: respondeu no ar, mas a latência desta medição passou do limiar declarado de 1000 ms. Dentro do limiar é <code>false</code>; API fora é <code>null</code>, porque o resumo já diz que ela está fora. Uma medição lenta não vira média nem SLA, e o badge não muda por causa disso. Erro de rede, timeout ou código fora da faixa conta como fora, com o erro no campo <code>error</code>.</p></section>\n<section class=\"card\"><div class=\"kicker\">Cache</div><h3>60 segundos, refresh com trava</h3><p>O resultado fica em cache por 60 segundos. <code>/api/status?refresh=1</code> força medição nova, no máximo uma a cada 15 segundos. Chamar sem parar não mede mais rápido, só devolve o cache.</p></section>\n<section class=\"card\"><div class=\"kicker\">Uma API só</div><h3>Status pelo nome</h3><p><code>GET /api/status/antifraude-pro</code> mede uma API pelo nome da lista e devolve estado, HTTP e latência dela. Nome fora da lista volta 404 com os nomes conhecidos no campo <code>known</code>.</p></section>\n</div>\n\n<section class=\"card\" id=\"como\">\n<div class=\"kicker\">Como funciona</div>\n<h2>Da chamada ao resultado</h2>\n<div class=\"steps\">\n<div class=\"step\"><b>1</b><h3>Você chama a rota</h3><p>GET em <code>/api/status</code> para todas, ou <code>/api/status/{nome}</code> para uma. Sem chave e sem corpo.</p></div>\n<div class=\"step\"><b>2</b><h3>O worker mede cada /health</h3><p>As chamadas saem em paralelo, com timeout de 5 segundos por API. O tempo de cada chamada vira a latência mostrada.</p></div>\n<div class=\"step\"><b>3</b><h3>O resumo volta em JSON</h3><p>Total, no ar e fora, a hora da medição e a lista com estado, HTTP e latência de cada API. O resultado fica em cache por 60 segundos.</p></div>\n</div>\n<div class=\"grid2\" style=\"margin-top:18px\">\n<div><h3>Como usar</h3>\n<p>Sem chave. Veja o estado de todas em <code>GET /api/status</code> ou de uma só em <code>GET /api/status/{nome}</code>; o badge do resumo fica em <code>GET /badge.svg</code>. Cota de 60 requisições por minuto por IP. Estado desta API em <code>GET /health</code>.</p><ul>\n<li>Mede o <code>/health</code> das 48 APIs públicas do catálogo e devolve estado, código HTTP, latência e <code>conteudo_ok</code> de cada uma.</li>\n<li>Resume total, no ar e fora pelo critério HTTP 200 a 399, com a hora da medição.</li>\n<li>Mede uma API pelo nome em <code>/api/status/{nome}</code>; nome desconhecido volta 404 com a lista de nomes.</li>\n<li>Guarda o resultado em cache por 60 segundos; <code>?refresh=1</code> força medição nova no máximo uma vez a cada 15 segundos.</li>\n<li>Responde sem chave. DELETE, PUT e PATCH respondem 405.</li>\n</ul></div>\n<div><h3>Como não usar</h3><ul>\n<li>Não transforma o histórico em uptime: as medições ficam registradas, mas esta API não calcula uptime de ontem, não mostra gráfico de 30 dias, sem SLA e sem nota.</li>\n<li>Não diz a causa de uma queda. Mostra o código HTTP ou o erro da chamada, e só.</li>\n<li>Não testa o miolo de cada API. Só o <code>/health</code> dela respondeu, e se o corpo dele é JSON com <code>ok:true</code>.</li>\n<li>Não avisa ninguém quando algo cai. Quem quiser aviso precisa chamar a rota e olhar o resultado.</li>\n<li>API que demora mais de 5 segundos aparece como fora nesta medição, mesmo se responder depois.</li>\n</ul></div>\n</div>\n</section>\n\n<section class=\"card\" id=\"rotas\" style=\"margin-top:18px\">\n<div class=\"kicker\">Documentação</div>\n<h2>Rotas</h2>\n<div class=\"tblwrap\"><table>\n<tr><td><code>GET /</code></td><td>Esta página. A raiz devolve HTML para qualquer cliente; o JSON fica nas rotas abaixo.</td></tr>\n<tr><td><code>GET /api/status</code></td><td>Medição de todas as APIs: resumo com total, no ar e fora, hora da checagem, cache de 60s, ETag com 304 sem corpo quando a medição não mudou, e a lista com estado, HTTP, latência, <code>conteudo_ok</code> e <code>degradado</code> (limiar de 1000 ms declarado em <code>detalhe.latencia</code>) de cada uma. <code>?refresh=1</code> força medição nova, no máximo uma a cada 15s.</td></tr>\n<tr><td><code>GET /api/status/antifraude-pro</code></td><td>Medição de uma API pelo nome, feita na hora e sem cache. Manda ETag do estado medido (sem a hora nem a latência da medição): <code>If-None-Match</code> igual volta 304 sem corpo enquanto o estado não muda. Nome fora da lista volta 404 com os nomes conhecidos, sem ETag.</td></tr>\n<tr><td><code>GET /badge.svg</code></td><td>Badge SVG com o resumo da última medição, por exemplo 48/48 no ar, para README e catálogo: <img src=\"https://status-pro-api.lukbras847.workers.dev/badge.svg\" alt=\"Badge com o resumo medido das APIs\" height=\"20\" style=\"vertical-align:middle\">. Lê a mesma medição em cache de 60s do <code>/api/status</code>; o histórico das medições fica registrado à parte, sem SLA; a hora da medição vai no título do SVG.</td></tr>\n<tr><td><code>GET /badge/antifraude-pro.svg</code></td><td>Badge SVG de uma API pelo nome, na mesma medição do resumo: no ar em verde, degradado por latência acima de 1000 ms em âmbar ou fora em vermelho. Nome fora da lista volta 404 com os nomes conhecidos. Sem SLA.</td></tr>\n<tr><td><code>GET /health</code></td><td>Saúde desta API: versão, quantas monitora e o cache, sem medir as outras e sem cache.</td></tr>\n<tr><td><code>GET /openapi.json</code></td><td>Descrição OpenAPI 3.0.3 das rotas /api/status, /api/status/{name}, /badge.svg, /badge/{name}.svg e /health.</td></tr>\n</table></div>\n<p>Cota: 60 requisições por minuto por IP, sem chave, contada por isolate e aproximada. Passou disso, a resposta é 429 com Retry-After de 60 segundos. O cache de 60 segundos da medição segura o custo de medir as 48 APIs a cada chamada.</p>\n<p>Status ao vivo: <a href=\"https://status-pro-api.lukbras847.workers.dev/health\">/health</a> · <span id=\"st\">medindo…</span></p>\n</section>\n</main>\n<footer>Medição na hora do /health de cada API, registrada no histórico, sem SLA · feito pela Diff Store</footer>\n</div>\n</div>\n<button id=\"btn-topo\" type=\"button\" aria-label=\"Voltar ao topo\" title=\"Voltar ao topo\">↑</button>\n<script>\nfunction $(id){return document.getElementById(id)}\nfunction txt(el,v){el.textContent=(v===undefined||v===null||v===\"\")?\"—\":String(v)}\nvar lang='curl', rotaAtual='/api/status';\nfunction snippet(){\n  var base='https://status-pro-api.lukbras847.workers.dev';\n  $('exec-rota').textContent=rotaAtual;\n  $('snippet').textContent = lang==='curl'\n    ? 'curl -s \"'+base+rotaAtual+'\"'\n    : 'const r = await fetch(\"'+base+rotaAtual+'\");\\nconst d = await r.json();\\nconsole.log(r.status, d.summary, d.measured_at);';\n}\nfunction linha(s){\n  var tr=document.createElement('tr');\n  var nome=document.createElement('td'); nome.textContent=s.name;\n  var estado=document.createElement('td');\n  estado.textContent=s.ok?'no ar':'fora';\n  estado.className=s.ok?'estado-ok':'estado-fora';\n  var http=document.createElement('td'); http.textContent=(s.http_status===null||s.http_status===undefined)?'—':s.http_status;\n  var lat=document.createElement('td'); lat.textContent=s.latency_ms+' ms';\n  var cont=document.createElement('td');\n  cont.textContent=s.conteudo_ok===true?'ok:true':(s.conteudo_ok===false?'divergente':'incerto');\n  cont.title=s.conteudo_motivo||'';\n  var deg=document.createElement('td'); deg.textContent=s.degradado===true?'sim, acima de 1000 ms':(s.degradado===false?'não':'—'); deg.title=s.degradado_motivo||'';\n  tr.appendChild(nome); tr.appendChild(estado); tr.appendChild(http); tr.appendChild(lat); tr.appendChild(cont); tr.appendChild(deg);\n  return tr;\n}\nasync function medir(rota){\n  rotaAtual=rota||'/api/status'; snippet();\n  var t0=performance.now();\n  var r=await fetch(rotaAtual,{headers:{'Accept':'application/json'}});\n  var ms=Math.round(performance.now()-t0);\n  var d=null; try{ d=await r.json(); }catch(e){}\n  var v=$('veredito'), out=$('exec-out');\n  $('exec-status').textContent='HTTP '+r.status+' em '+ms+' ms';\n  out.hidden=false;\n  out.textContent=JSON.stringify(d||{status:r.status},null,2).slice(0,4000);\n  if(r.ok && d && d.summary){\n    txt($('r-total'),d.summary.total);\n    txt($('r-up'),d.summary.up);\n    txt($('r-down'),d.summary.down);\n    txt($('r-cache'),d.cache_seconds+'s');\n    txt($('r-hora'),d.measured_at);\n    txt($('r-msg'),d.mensagem);\n    var tb=$('linhas'); tb.textContent='';\n    (d.services||[]).forEach(function(s){tb.appendChild(linha(s));});\n    v.className='veredito '+(d.summary.down===0?'ok':'erro');\n    v.textContent=d.mensagem||(d.summary.up+' de '+d.summary.total+' respondendo.');\n  } else if(r.ok && d && d.name){\n    txt($('r-total'),1);\n    txt($('r-up'),d.ok?1:0);\n    txt($('r-down'),d.ok?0:1);\n    txt($('r-cache'),'sem cache nesta rota');\n    txt($('r-hora'),d.measured_at);\n    txt($('r-msg'),d.mensagem);\n    var tb2=$('linhas'); tb2.textContent=''; tb2.appendChild(linha(d));\n    v.className='veredito '+(d.ok?'ok':'erro');\n    v.textContent=d.mensagem||'Medição feita.';\n  } else {\n    txt($('r-msg'),d?(d.mensagem||d.error):'pedido recusado');\n    v.className='veredito erro';\n    v.textContent='Não mediu: '+((d&&(d.mensagem||d.error))||'pedido recusado.');\n  }\n}\n$('btn-medir').addEventListener('click',function(){medir('/api/status');});\n$('btn-executar').addEventListener('click',function(){medir(rotaAtual);});\nvar exemplos={todas:'/api/status',uma:'/api/status/antifraude-pro',refresh:'/api/status?refresh=1',invalida:'/api/status/nao-existe-xyz'};\ndocument.querySelectorAll('[data-ex]').forEach(function(b){\n  b.addEventListener('click',function(){medir(exemplos[b.dataset.ex]);});\n});\ndocument.querySelectorAll('.tab').forEach(function(b){\n  b.addEventListener('click',function(){\n    document.querySelectorAll('.tab').forEach(function(x){x.classList.remove('on')});\n    b.classList.add('on'); lang=b.dataset.lang; snippet();\n  });\n});\nvar topo=$('btn-topo');\nwindow.addEventListener('scroll',function(){topo.classList.toggle('on',window.scrollY>600);});\ntopo.addEventListener('click',function(){window.scrollTo({top:0,behavior:'smooth'});});\nsnippet();\nmedir('/api/status');\nfetch('https://status-pro-api.lukbras847.workers.dev/health',{headers:{'Accept':'application/json'}}).then(function(r){return r.json()}).then(function(d){\n  var s=(d.ok?'no ar':'fora do ar')+' · versão '+(d.version||d.versao||'');\n  $('st').textContent=s; $('side-status').textContent=s;\n}).catch(function(){$('st').textContent='health não respondeu agora';});\n</script>\n<style>#btnAjuda{position:fixed;right:18px;bottom:72px;z-index:50;width:44px;height:44px;border:0;border-radius:50%;background:#a3e635;color:#0e1c19;font-size:20px;font-weight:800;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.45);display:grid;place-items:center;padding:0}.help-panel{display:none;position:fixed;right:18px;bottom:126px;z-index:50;width:min(340px,calc(100vw - 36px));background:#142421;border:1px solid #35544c;border-radius:16px;padding:18px;box-shadow:0 12px 32px rgba(0,0,0,.5);color:#cfe3d8;font-family:sans-serif;text-align:left}.help-panel h2{margin:0 0 8px;font-size:17px;color:#fff}.help-panel p,.help-panel li{line-height:1.55;font-size:14px}.help-panel ul{padding-left:18px;margin:8px 0}.help-panel a{color:#a3e635}</style><div class='help-panel' id='helpPanel' role='dialog' aria-label='Ajuda'><h2>Ajuda</h2><p>Esta página é pública: não precisa de login nem de chave.</p><ul><li>Mede o estado das 48 APIs do catálogo e mostra HTTP e latência de cada uma.</li><li>A medição fica em cache por 60 segundos, então pode voltar igual logo depois de uma mudança. Estado medido não é garantia de que a API responde para todo mundo.</li><li>Cota de 60 chamadas por minuto por IP. Exclusão na rota pública retorna 405.</li></ul><p><a href='/health'>Status da API</a> · <a href='https://ponteshub.com.br/'>Catálogo Ponte</a></p></div><button id='btnAjuda' type='button' aria-label='Ajuda' title='Ajuda'>?</button><script>const _p=document.getElementById('helpPanel');document.getElementById('btnAjuda').onclick=()=>{_p.style.display=_p.style.display==='block'?'none':'block'};</script>\n</body>\n</html>\n";

// Badge SVG do resumo atual, para README e catálogo. Lê a mesma medição em
// cache de 60s do /api/status: o badge le so a ultima medicao; o historico
// das medicoes e gravado no Supabase por getStatus, sem uptime nem SLA. O número é o summary medido; a hora vai no <title> do SVG.
function escXml(t) {
  return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
export function montarBadge(payload) {
  const { total, up, down } = payload.summary;
  const rotulo = "APIs";
  const valor = down === 0 ? `${up}/${total} no ar` : `${up}/${total} no ar \u00b7 ${down} fora`;
  const cor = down === 0 ? "#1a7f37" : up === 0 ? "#b91c1c" : "#b45309";
  const titulo = `Resumo medido em ${payload.measured_at}: ${up} de ${total} APIs no ar pelo crit\u00e9rio HTTP 200-399 no /health. Vale a \u00faltima medi\u00e7\u00e3o, com cache de 60s; sem SLA.`;
  const wRotulo = Math.ceil(rotulo.length * 7) + 12;
  const wValor = Math.ceil(valor.length * 6.8) + 12;
  const w = wRotulo + wValor;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="20" role="img" aria-label="${escXml(rotulo + ": " + valor)}">`
    + `<title>${escXml(titulo)}</title>`
    + `<rect width="${wRotulo}" height="20" fill="#333"/>`
    + `<rect x="${wRotulo}" width="${wValor}" height="20" fill="${cor}"/>`
    + `<g fill="#fff" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11">`
    + `<text x="${wRotulo / 2}" y="14" text-anchor="middle">${escXml(rotulo)}</text>`
    + `<text x="${wRotulo + wValor / 2}" y="14" text-anchor="middle">${escXml(valor)}</text>`
    + `</g></svg>`;
  let h = 5381;
  for (let i = 0; i < svg.length; i++) h = ((h * 33) ^ svg.charCodeAt(i)) >>> 0;
  return { svg, etag: `"badge-${h.toString(16)}"` };
}

export function montarBadgeApi(svc, payload) {
  const estado = !svc.ok ? "fora" : svc.degradado === true ? "degradado" : "no ar";
  const valor = estado;
  const cor = estado === "no ar" ? "#1a7f37" : estado === "degradado" ? "#b45309" : "#b91c1c";
  const rotulo = svc.name;
  const titulo = `${svc.name} medido em ${payload.measured_at}: ${estado} pelo criterio HTTP 200-399 no /health (HTTP ${svc.http_status ?? "sem resposta"}, ${svc.latency_ms} ms; degradado quando no ar e a latencia passa de ${DEGRADADO_LIMIAR_MS} ms). Vale a ultima medicao, com cache de 60s; sem SLA.`;
  const wRotulo = Math.ceil(rotulo.length * 6.8) + 12;
  const wValor = Math.ceil(valor.length * 6.8) + 12;
  const w = wRotulo + wValor;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="20" role="img" aria-label="${escXml(rotulo + ": " + valor)}">`
    + `<title>${escXml(titulo)}</title>`
    + `<rect width="${wRotulo}" height="20" fill="#333"/>`
    + `<rect x="${wRotulo}" width="${wValor}" height="20" fill="${cor}"/>`
    + `<g fill="#fff" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11">`
    + `<text x="${wRotulo / 2}" y="14" text-anchor="middle">${escXml(rotulo)}</text>`
    + `<text x="${wRotulo + wValor / 2}" y="14" text-anchor="middle">${escXml(valor)}</text>`
    + `</g></svg>`;
  let h = 5381;
  for (let i = 0; i < svg.length; i++) h = ((h * 33) ^ svg.charCodeAt(i)) >>> 0;
  return { svg, etag: `"badgeapi-${h.toString(16)}"`, estado };
}

export function etagStatus(payload) {
  const corpo = JSON.stringify(payload, null, 2);
  let h1 = 5381, h2 = 2166136261;
  for (let i = 0; i < corpo.length; i++) {
    const c = corpo.charCodeAt(i);
    h1 = ((h1 * 33) ^ c) >>> 0;
    h2 = Math.imul(h2 ^ c, 16777619) >>> 0;
  }
  return `"status-${h1.toString(16)}-${h2.toString(16)}"`;
}

// ETag da rota por nome: a medicao e feita na hora, sem cache, e o corpo traz
// measured_at e latency_ms, que mudam a cada chamada. Derivar do corpo inteiro
// faria o 304 quase nunca acontecer. O ETag sai so dos campos de estado da
// medicao; mudou o estado (caiu, voltou, conteudo divergiu, degradou), muda o
// ETag. measured_at e latency_ms ficam fora de proposito e declarados.
export function etagStatusUm(r) {
  const estado = JSON.stringify({ name: r.name, ok: r.ok,
    http_status: r.http_status, error: r.error, via: r.via,
    conteudo_ok: r.conteudo_ok, conteudo_motivo: r.conteudo_motivo,
    degradado: r.degradado, degradado_motivo: r.degradado_motivo });
  let h1 = 5381, h2 = 2166136261;
  for (let i = 0; i < estado.length; i++) {
    const c = estado.charCodeAt(i);
    h1 = ((h1 * 33) ^ c) >>> 0;
    h2 = Math.imul(h2 ^ c, 16777619) >>> 0;
  }
  return `"statusnome-${h1.toString(16)}-${h2.toString(16)}"`;
}


// --- frente A 2026-12-18 16:01: schema do 200 no /openapi.json (id113) ---
// Schemas derivados das respostas reais de /health, /api/status e
// /api/status/{name}; badges sao string SVG. So a spec muda.
const OA_EVIDENCIA = { type: "object", properties: {
  observado: { type: "array", items: { type: "string" } },
  derivado: { type: "array", items: { type: "string" } },
  inferencia: { type: "array", items: { type: "string" } },
  desconhecido: { type: "array", items: { type: "string" } },
  limitacoes: { type: "array", items: { type: "string" } } },
  required: ["observado", "derivado", "inferencia", "desconhecido", "limitacoes"], additionalProperties: true };
const OA_SERVICO = { type: "object", properties: {
  name: { type: "string" }, url: { type: "string" }, ok: { type: "boolean" },
  http_status: { type: ["integer", "null"] }, latency_ms: { type: "integer" },
  via: { type: "string" }, error: { type: ["string", "null"] },
  conteudo_esperado: { type: "string" }, conteudo_ok: { type: ["boolean", "null"] },
  conteudo_motivo: { type: "string" }, degradado: { type: ["boolean", "null"] },
  degradado_motivo: { type: "string" } },
  required: ["name", "url", "ok", "http_status", "latency_ms", "via", "error", "conteudo_esperado", "conteudo_ok", "conteudo_motivo", "degradado", "degradado_motivo"], additionalProperties: true };
const OA_STATUS = { type: "object", properties: {
  service: { type: "string" }, version: { type: "string" },
  measured_at: { type: "string", format: "date-time" }, cache_seconds: { type: "integer" },
  mensagem: { type: "string" }, detalhe: { type: "object", additionalProperties: true },
  evidencia: OA_EVIDENCIA, note: { type: "string" },
  summary: { type: "object", properties: { total: { type: "integer" }, up: { type: "integer" }, down: { type: "integer" } }, required: ["total", "up", "down"], additionalProperties: true },
  services: { type: "array", items: OA_SERVICO } },
  required: ["service", "version", "measured_at", "cache_seconds", "mensagem", "detalhe", "evidencia", "note", "summary", "services"], additionalProperties: true };
const OA_NOME = { type: "object", properties: {
  measured_at: { type: "string", format: "date-time" }, name: { type: "string" }, url: { type: "string" },
  ok: { type: "boolean" }, http_status: { type: ["integer", "null"] }, latency_ms: { type: "integer" },
  via: { type: "string" }, error: { type: ["string", "null"] },
  conteudo_esperado: { type: "string" }, conteudo_ok: { type: ["boolean", "null"] }, conteudo_motivo: { type: "string" },
  degradado: { type: ["boolean", "null"] }, degradado_motivo: { type: "string" },
  mensagem: { type: "string" }, detalhe: { type: "object", additionalProperties: true }, evidencia: OA_EVIDENCIA },
  required: ["measured_at", "name", "url", "ok", "http_status", "latency_ms", "via", "error", "conteudo_esperado", "conteudo_ok", "conteudo_motivo", "degradado", "degradado_motivo", "mensagem", "detalhe", "evidencia"], additionalProperties: true };
const OA_HEALTH = { type: "object", properties: {
  ok: { type: "boolean" }, service: { type: "string" }, version: { type: "string" },
  monitored: { type: "integer" }, cache_seconds: { type: "integer" }, docs: { type: "string" },
  time: { type: "string", format: "date-time" }, mensagem: { type: "string" },
  detalhe: { type: "object", properties: { monitoradas: { type: "integer" }, cache_segundos: { type: "integer" } }, required: ["monitoradas", "cache_segundos"], additionalProperties: true },
  evidencia: OA_EVIDENCIA },
  required: ["ok", "service", "version", "monitored", "cache_seconds", "docs", "time", "mensagem", "detalhe", "evidencia"], additionalProperties: true };
const OA_SVG = { type: "string", description: "Badge em SVG" };


// --- frente A 2026-12-19 01:31: spec de erro (fila 173) ---
// Schemas Erro e Evidencia em components, a partir das amostras reais de
// 404 (not_found) e 405 (method_not_allowed) coletadas em 2026-12-19 01:16.
// So a spec muda: sem migracao 3.0.3 para 3.1.0, sem servers, sem operationId.
const OA_ERRO = { type: "object", properties: {
  error: { type: "string" }, mensagem: { type: "string" }, proximoPasso: { type: "string" },
  detalhe: { type: "object", properties: {
    codigo: { type: "string" }, http: { type: "integer" },
    routes: { type: "array", items: { type: "string" } },
    allowed: { type: "array", items: { type: "string" } },
    known: { type: "array", items: { type: "string" } } },
    required: ["codigo", "http"], additionalProperties: true },
  evidencia: { $ref: "#/components/schemas/Evidencia" },
  routes: { type: "array", items: { type: "string" } },
  allowed: { type: "array", items: { type: "string" } },
  known: { type: "array", items: { type: "string" } } },
  required: ["error", "mensagem", "proximoPasso", "detalhe", "evidencia"], additionalProperties: true };
const OA_ERRO_CONTENT = { "application/json": { schema: { $ref: "#/components/schemas/Erro" } } };
const OA_404 = { description: "Nao encontrado: rota inexistente ou nome desconhecido", content: OA_ERRO_CONTENT };
const OA_405 = { description: "Metodo nao permitido: esta API e so de leitura", headers: { Allow: { description: "Metodos aceitos", schema: { type: "string", example: "GET, HEAD, OPTIONS" } } }, content: OA_ERRO_CONTENT };
const OA_429 = { description: "Cota excedida: 60 requisicoes por minuto por IP (contagem por isolate, aproximada); corpo {error: rate_limited, mensagem, proximoPasso, detalhe, evidencia} e cabecalho Retry-After: 60. Barreira da plataforma (binding, 300/min por IP) devolve {ok: false, code: RATE_LIMITED, erro, error} tambem com Retry-After: 60", headers: { "Retry-After": { description: "Segundos ate tentar de novo", schema: { type: "string", example: "60" } } }, content: OA_ERRO_CONTENT };

const __STATUS_OPENAPI_ETAG = 'W/"status-openapi-685ea037894191e5"';
const OPENAPI = {
  openapi: "3.0.3",
  info: { title: "status-pro-api", version: VERSION,
    description: "Status medido das APIs públicas do catálogo. Leitura pública sem chave, só leitura. Respostas trazem mensagem simples, detalhe técnico e evidencia (observado, derivado, inferencia, desconhecido, limitacoes); erros trazem mensagem e proximoPasso." },
  paths: {
    "/api/status": { get: { operationId: "status", summary: "Status de todas (cache 60s; ?refresh=1 força nova medição, no máximo 1 a cada 15s; ETag derivado do corpo da medição, If-None-Match igual volta 304 sem corpo). Cada API traz conteudo_ok (corpo do /health é JSON com ok:true) e degradado (no ar com latência desta medição acima do limiar declarado de 1000 ms; null se fora), sem mudar o resumo up/down nem o badge",
      responses: { 200: { description: "Medição", content: { "application/json": { schema: OA_STATUS } } }, 304: { description: "Não mudou (ETag)" }, 404: OA_404, 405: OA_405 , 429: OA_429 } } },
    "/api/status/{name}": { get: { operationId: "statusDetalhe", summary: "Status de uma API pelo nome, medido na hora sem cache, com conteudo_ok do corpo do /health e degradado por latência (limiar de 1000 ms declarado na resposta). ETag derivado do estado medido (sem measured_at nem latência): If-None-Match igual, * ou W/ volta 304 sem corpo; estado mudou, volta 200",
      parameters: [{ name: "name", in: "path", required: true, schema: { type: "string" } }],
      responses: { 200: { description: "Medição", content: { "application/json": { schema: OA_NOME } } }, 304: { description: "Estado não mudou (ETag)" }, 404: { description: "Nome desconhecido, sem ETag", content: OA_ERRO_CONTENT }, 405: OA_405 , 429: OA_429 } } },
    "/badge.svg": { get: { operationId: "badge", summary: "Badge SVG com o resumo da última medição (ex.: 48/48 no ar), mesma medição em cache de 60s do /api/status (histórico das medições registrado à parte no Supabase), sem SLA",
      responses: { 200: { description: "SVG", content: { "image/svg+xml": { schema: OA_SVG } } }, 304: { description: "Não mudou (ETag)" }, 404: OA_404, 405: OA_405 , 429: OA_429 } } },
    "/badge/{name}.svg": { get: { operationId: "badgeDetalhe", summary: "Badge SVG de uma API pelo nome, na mesma medição em cache de 60s do /api/status: no ar (verde), degradado por latência acima de 1000 ms (âmbar) ou fora (vermelho), sem SLA",
      parameters: [{ name: "name", in: "path", required: true, schema: { type: "string" } }],
      responses: { 200: { description: "SVG", content: { "image/svg+xml": { schema: OA_SVG } } }, 304: { description: "Não mudou (ETag)" }, 404: { description: "Nome desconhecido", content: OA_ERRO_CONTENT }, 405: OA_405 , 429: OA_429 } } },
    "/health": { get: { operationId: "health", summary: "Saúde desta API", responses: { 200: { description: "OK", content: { "application/json": { schema: OA_HEALTH } } }, 404: OA_404, 405: OA_405 , 429: OA_429 } } },
    "/fontes": { get: { operationId: "fontes", summary: "Página de fontes desta API: de onde vem o que ela responde (cadastro embutido das 48 APIs monitoradas e medição ao vivo do /health de cada uma, com a própria status-pro medida por dentro)", responses: { 200: { description: "HTML", content: { "text/html": { schema: { type: "string" } } } }, 404: OA_404, 405: OA_405 , 429: OA_429 } } },
  },
  components: { schemas: { Erro: OA_ERRO, Evidencia: OA_EVIDENCIA } },
};

const __sectxtOriginal = {
  async fetch(request, env = {}, ctx = null) {
    { // Antiabuso (2026-12-20, __ozAntiabusoBinding_20261220): binding RATE_LIMITER da plataforma, 300/min por IP.
      try {
        if (env && env.RATE_LIMITER && typeof env.RATE_LIMITER.limit === "function") {
          const __rl = await env.RATE_LIMITER.limit({ key: request.headers.get("cf-connecting-ip") || "anon" });
          if (!__rl.success) return new Response(JSON.stringify({ ok: false, code: "RATE_LIMITED", erro: "Limite de requisições atingido. Tente de novo em instantes.", error: "Limite de requisições atingido. Tente de novo em instantes." }), { status: 429, headers: { "Content-Type": "application/json; charset=utf-8", "Retry-After": "60", "X-RateLimit-Limit": "300", "X-RateLimit-Remaining": "0", "X-RateLimit-Scope": "binding" } });
        }
      } catch (e) { /* binding indisponivel: segue o fluxo normal da API */ }
    }

    const url = new URL(request.url);
    if (request.method === "OPTIONS")
      return new Response(null, { status: 204, headers: headers() });
    if (request.method !== "GET" && request.method !== "HEAD")
      return erroJson("method_not_allowed", 405,
        "Esta API é só de leitura; nada foi alterado.",
        "Use GET, por exemplo GET /api/status.",
        ["Nada sobre o estado das APIs foi medido nesta consulta."],
        { allowed: ["GET", "HEAD", "OPTIONS"] }, { Allow: "GET, HEAD, OPTIONS" });
    const ip = request.headers.get("cf-connecting-ip") || "unknown";
    if (rateLimited(ip))
      return erroJson("rate_limited", 429,
        "Muitas consultas seguidas; espere um pouco.",
        "Aguarde 60 segundos e tente de novo.",
        ["Nada sobre o estado das APIs foi medido nesta consulta."],
        { limit: `${RATE_LIMIT}/min por IP` }, { "Retry-After": "60" });

    if (url.pathname === "/" )
      return new Response(request.method === "HEAD" ? null : PAGE, {
        headers: headers({ "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-cache",
          "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline' https://ponteshub.com.br; script-src 'unsafe-inline'; img-src 'self' https://ponteshub.com.br blob:; connect-src 'self'; font-src https://ponteshub.com.br data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" }) });
    if (url.pathname === "/health")
      return json({ ok: true, service: "status-pro-api", version: VERSION,
        monitored: SERVICES.length, cache_seconds: CACHE_SECONDS, docs: "/openapi.json", fontes: "/fontes", rotas: ["GET /api/status", "GET /api/status/{name}", "GET /badge.svg", "GET /badge/{name}.svg", "GET /health", "GET /fontes"], cota: { limitePorMinutoPorIp: 60, semChave: true, escopo: "ip, contada por isolate e aproximada", excedeu: "429 com Retry-After de 60 segundos" }, time: new Date().toISOString(),
        mensagem: "Esta API de status está no ar. Próximo passo: veja a medição em /api/status.",
        detalhe: { monitoradas: SERVICES.length, cache_segundos: CACHE_SECONDS, historico: HISTORICO_TEXTO },
        evidencia: {
          observado: ["Esta API respondeu à consulta de saúde agora."],
          derivado: ["O serviço de status está no ar neste instante."],
          inferencia: [],
          desconhecido: ["O estado das APIs monitoradas não foi medido nesta rota."],
          limitacoes: ["Saúde desta API não prova que as monitoradas estão no ar; para isso, /api/status."],
        } });
    if (url.pathname === "/openapi.json") {
      const __inmSpec = request.headers.get("if-none-match") || "";
      const __normSpec = (v) => v.trim().replace(/^W\//, "");
      if (__inmSpec.split(",").some((v) => __normSpec(v) === "*" || __normSpec(v) === __normSpec(__STATUS_OPENAPI_ETAG)))
        return new Response(null, { status: 304, headers: headers({ "Content-Type": "application/json; charset=utf-8",
          "Content-Security-Policy": "default-src 'none'; sandbox",
          "Cache-Control": "public, max-age=300", ETag: __STATUS_OPENAPI_ETAG }) });
      return json(OPENAPI, 200, { "Cache-Control": "public, max-age=300", ETag: __STATUS_OPENAPI_ETAG });
    }
    if (url.pathname === "/badge.svg") {
      const { payload, cache } = await getStatus(false, env, ctx);
      const { svg, etag } = montarBadge(payload);
      const badgeHeaders = headers({ "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": `public, max-age=${CACHE_SECONDS}`, ETag: etag, "X-Cache": cache,
        "Content-Security-Policy": "default-src 'none'; sandbox" });
      const inm = request.headers.get("if-none-match") || "";
      if (inm.split(",").map((t) => t.trim()).some((t) => t === etag || t === "*"))
        return new Response(null, { status: 304, headers: badgeHeaders });
      return new Response(request.method === "HEAD" ? null : svg, { headers: badgeHeaders });
    }
    const mb = url.pathname.match(/^\/badge\/([a-z0-9-]+)\.svg$/);
    if (mb) {
      if (!SERVICES.some((s) => s.name === mb[1]))
        return erroJson("not_found", 404,
          `Não conheço uma API chamada "${mb[1]}" nesta lista.`,
          "Confira os nomes em known ou veja todas em /api/status.",
          [`Se "${mb[1]}" existe fora desta lista de APIs públicas, esta API não sabe.`],
          { known: SERVICES.map((s) => s.name) });
      const { payload, cache } = await getStatus(false, env, ctx);
      const svc = payload.services.find((r) => r.name === mb[1]);
      if (!svc) return erroJson("not_found", 404,
        `Não conheço uma API chamada "${mb[1]}" nesta lista.`,
        "Confira os nomes em known ou veja todas em /api/status.",
        [`Se "${mb[1]}" existe fora desta lista de APIs públicas, esta API não sabe.`],
        { known: SERVICES.map((s) => s.name) });
      const { svg, etag } = montarBadgeApi(svc, payload);
      const badgeHeaders = headers({ "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": `public, max-age=${CACHE_SECONDS}`, ETag: etag, "X-Cache": cache,
        "Content-Security-Policy": "default-src 'none'; sandbox" });
      const inm = request.headers.get("if-none-match") || "";
      if (inm.split(",").map((t) => t.trim()).some((t) => t === etag || t === "*"))
        return new Response(null, { status: 304, headers: badgeHeaders });
      return new Response(request.method === "HEAD" ? null : svg, { headers: badgeHeaders });
    }
    if (url.pathname === "/api/status") {
      const { payload, cache } = await getStatus(url.searchParams.get("refresh") === "1", env, ctx);
      const etag = etagStatus(payload);
      const statusHeaders = headers({ "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": `public, max-age=${CACHE_SECONDS}`, ETag: etag, "X-Cache": cache,
        "Content-Security-Policy": "default-src 'none'; sandbox" });
      const inm = request.headers.get("if-none-match") || "";
      if (inm.split(",").map((t) => t.trim()).some((t) => t === etag || t === "*" || t === `W/${etag}`))
        return new Response(null, { status: 304, headers: statusHeaders });
      return new Response(request.method === "HEAD" ? null : JSON.stringify(payload, null, 2),
        { headers: statusHeaders });
    }
    const m = url.pathname.match(/^\/api\/status\/([a-z0-9-]+)$/);
    if (m) {
      const svc = SERVICES.find((s) => s.name === m[1]);
      if (!svc) return erroJson("not_found", 404,
        `Não conheço uma API chamada "${m[1]}" nesta lista.`,
        "Confira os nomes em known ou veja todas em /api/status.",
        [`Se "${m[1]}" existe fora desta lista de APIs públicas, esta API não sabe.`],
        { known: SERVICES.map((s) => s.name) });
      const r = await checkOne(svc, fetch, env);
      const measuredAt = new Date().toISOString();
      const payloadUm = { measured_at: measuredAt, ...r, ...descreverUm(r, measuredAt) };
      const etagUm = etagStatusUm(r);
      const umHeaders = headers({ "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-cache", ETag: etagUm,
        "Content-Security-Policy": "default-src 'none'; sandbox" });
      const inmUm = request.headers.get("if-none-match") || "";
      if (inmUm.split(",").map((t) => t.trim()).some((t) => t === etagUm || t === "*" || t === `W/${etagUm}`))
        return new Response(null, { status: 304, headers: umHeaders });
      return new Response(JSON.stringify(payloadUm, null, 2), { headers: umHeaders });
    }
    return erroJson("not_found", 404,
      "Este endereço não existe nesta API.",
      "Use uma das rotas em routes, por exemplo /api/status.",
      ["Nada sobre o estado das APIs foi medido nesta consulta."],
      { routes: ["/", "/health", "/api/status", "/api/status/{name}", "/badge.svg", "/badge/{name}.svg", "/openapi.json"] });
  },
};

// security.txt (RFC 9116) — bloco inserido pelo lote securitytxt de 2026-12-21.
// Só responde GET/HEAD em /.well-known/security.txt; todo o resto passa para o handler original.
const __sectxtCorpo = "# Para relatar uma falha de segurança nesta API, escreva para o contato abaixo.\nContact: mailto:security@ozpro.com.br\nExpires: 2027-12-21T06:32:15.000Z\nPreferred-Languages: pt-BR, en\nCanonical: https://status-pro-api.lukbras847.workers.dev/.well-known/security.txt\n";
async function __sectxtFetch(request, env, ctx) {
  try {
    if ((request.method === "GET" || request.method === "HEAD") && new URL(request.url).pathname === "/.well-known/security.txt") {
      return new Response(request.method === "HEAD" ? null : __sectxtCorpo, {
        status: 200,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=86400", "permissions-policy": "geolocation=(), camera=(), microphone=()" },
      });
    }
  } catch (e) { /* qualquer erro aqui cai para o handler original */ }
  return __sectxtOriginal.fetch(request, env, ctx);
}
// /fontes — bloco inserido pelo lote /fontes+Status de 2026-12-22 (criacao 13:31).
// So responde GET/HEAD em /fontes com a pagina de fontes; todo o resto,
// inclusive DELETE (405 da cadeia original), passa para o handler existente.
const __fontesOriginal = { ...__sectxtOriginal, fetch: __sectxtFetch };
const __FONTES_HTML = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Fontes • Status Pro</title><meta name="description" content="De onde vem o que a Status Pro responde: cadastro embutido das 48 APIs monitoradas e a medicao ao vivo do /health de cada uma. Sem servico externo de status; historico das medicoes registrado no Supabase, sem SLA.">
<style>
*{box-sizing:border-box}
:root{--forest-950:#0a1312;--forest-900:#0e1c19;--paper:#12201c;--paper2:#16261f;--mint:#a3e635;--mint-light:#d9f99d;--ink:#f3f6f4;--muted:#a7b8b1;--line:rgba(255,255,255,.08);--radius:14px}
body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:var(--forest-950);color:var(--ink);line-height:1.55}
a{color:var(--mint-light)}
main{max-width:820px;margin:0 auto;padding:28px 24px 48px}
.bar{display:flex;gap:16px;align-items:center;margin-bottom:8px;font-size:14px;font-weight:600}
h1{margin:8px 0 4px;font-size:30px;letter-spacing:-.02em}h2{margin:0 0 8px;font-size:19px}
.card{background:linear-gradient(180deg,var(--paper2),var(--paper));border:1px solid var(--line);border-radius:var(--radius);padding:18px;margin:14px 0}
p,li{color:var(--muted)} strong{color:var(--ink)}
code{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:.92em}
footer{padding:20px 4px;color:var(--muted);font-size:12.5px}
</style></head><body><main>
<div class="bar"><img src="https://ponteshub.com.br/brand/ponte-mark.svg" alt="Ponte API" width="28" height="28"><a href="https://status-pro-api.lukbras847.workers.dev/">← Ponte API</a><a href="https://ponteshub.com.br/#catalogo">← Voltar ao catálogo</a></div>
<h1>Fontes • Status Pro</h1>
<p>Esta página reúne de onde vem cada parte do que a Status Pro responde. Ela não usa serviço externo de status: mede ela mesma o <code>/health</code> das APIs do catálogo.</p>
<div class="card"><h2>Cadastro das 48 APIs monitoradas — lista embutida no worker</h2>
<p><strong>Fonte:</strong> a lista de APIs medidas é um cadastro estático embutido no próprio worker: nome e endereço do <code>/health</code> de cada uma das 48 APIs públicas do catálogo, nos hosts <code>workers.dev</code> das contas do PontesHub. É esse cadastro que o <code>/health</code> conta em <code>monitored: 48</code>.</p>
<p><strong>Termo:</strong> a lista só muda quando o worker é publicado de novo. API nova no catálogo não entra sozinha, e API fora da lista não é medida nem aparece como fora do ar.</p></div>
<div class="card"><h2>Medição — GET ao vivo no /health de cada API cadastrada</h2>
<p><strong>Fonte:</strong> a cada medição, o worker chama o <code>/health</code> de cada API do cadastro, em paralelo, com timeout de 5 segundos. Estado, código HTTP e latência de cada linha vêm dessa chamada: no ar é HTTP 200 a 399, <code>conteudo_ok</code> confere se o corpo é JSON com <code>ok:true</code>, e <code>degradado</code> marca latência acima de 1000 ms. O resultado fica em cache por 60 segundos; <code>?refresh=1</code> força medição nova no máximo uma vez a cada 15 segundos.</p>
<p><strong>Termo:</strong> a medição vale para o instante em que foi feita, do ponto de vista deste worker. Não é média, não é série histórica e não prova que a API responde igual para todo mundo.</p></div>
<div class="card"><h2>A própria Status Pro — medida por dentro</h2>
<p><strong>Fonte:</strong> a Status Pro também está no cadastro, mas não se chama pela rede: worker da mesma conta não se chama por <code>workers.dev</code>. Ela se mede por dentro (<code>via: self_internal</code>), conferindo o corpo do próprio <code>/health</code> que este código monta.</p>
<p><strong>Termo:</strong> o estado dela na lista é o dessa conferência interna, não o de uma chamada HTTP externa.</p></div>
<div class="card"><h2>Histórico das medições — Supabase</h2>
<p><strong>Fonte:</strong> cada medição nova é gravada pelo próprio worker em duas tabelas do Supabase (projeto <code>naobzjvkupgpyjbmyhex</code>): <code>status_medicoes</code>, com o payload completo da medição, e <code>status_servicos</code>, com uma linha por API por medição. A leitura pública dessas tabelas é só de leitura (RLS só de SELECT); a gravação é só do worker, com a chave secreta guardada como secret dele.</p>
<p><strong>Termo:</strong> retenção desenhada de 7 dias para o payload completo e de 90 dias para as linhas por API, com limpeza em lote próprio. Histórico registrado não é uptime calculado: esta API não transforma as medições em percentual de disponibilidade, gráfico nem SLA.</p></div>
<div class="card"><h2>O que não é fonte desta API</h2>
<p>Nenhum serviço de uptime ou status de terceiro é consultado, e nenhum dado é baixado ou carregado de fora. O histórico das medições é gravado por esta API no Supabase (ver o cartão do histórico acima), mas ela não calcula uptime de 30 dias, não mostra gráfico, sem SLA e sem nota. E ela não testa o miolo das outras APIs — só o <code>/health</code> de cada uma respondeu, ou não.</p></div>
<div class="card"><h2>Página, especificação e textos — implementação própria</h2>
<p><strong>Fonte:</strong> a página principal, esta página, a especificação em <code>/openapi.json</code> e os textos de aviso são código e texto embutidos no próprio worker, servidos por ele mesmo. Os textos da tela usam a pilha de fontes do sistema de quem abre; nenhum arquivo de fonte é carregado de fora.</p>
<p><strong>Termo:</strong> estado medido não é garantia de disponibilidade. Quem precisa de aviso de queda tem de chamar a rota e olhar o resultado: esta API não avisa ninguém.</p></div>
<footer>Status Pro — página de fontes. Voltar para a <a href="https://status-pro-api.lukbras847.workers.dev/">página principal</a>.</footer>
</main></body></html>
`;
async function __fontesFetch(request, env, ctx) {
  try {
    if ((request.method === "GET" || request.method === "HEAD") && new URL(request.url).pathname === "/fontes") {
      return new Response(request.method === "HEAD" ? null : __FONTES_HTML, {
        status: 200,
        headers: { "content-type": "text/html; charset=utf-8", "permissions-policy": "geolocation=(), camera=(), microphone=()" },
      });
    }
  } catch (e) { /* qualquer erro aqui cai para o handler original */ }
  const __ppRes = await __fontesOriginal.fetch(request, env, ctx);
  const __ppH = new Headers(__ppRes.headers);
  __ppH.set("Permissions-Policy", "geolocation=(), camera=(), microphone=()");
  if (__ppRes.status === 204 || __ppRes.status === 304 || request.method === "HEAD") return new Response(null, { status: __ppRes.status, statusText: __ppRes.statusText, headers: __ppH });
  return new Response(__ppRes.body, { status: __ppRes.status, statusText: __ppRes.statusText, headers: __ppH });
}
export default { ...__fontesOriginal, fetch: __fontesFetch };
