import { LOGO } from "./logo";

export interface Env {
  DATA: KVNamespace;
  ADMIN_PIN: string;
  TURNSTILE_SECRET: string;
  COOKIE_SECRET: string;
  TURNSTILE_SITE_KEY: string;
}

type ProtectionMode = "none" | "basic" | "v2";
type BotAction = "safe" | "redirect";

type Settings = {
  destination: string;
  enabled: boolean;
  protection: ProtectionMode;
  botAction: BotAction;
  botRedirect: string;
  updatedAt: string;
};

type Visit = {
  id: string;
  at: string;
  country: string;
  region: string;
  city: string;
  source: string;
  device: string;
  browser: string;
  status: string;
  ipTag: string;
};

const DEFAULTS: Settings = {
  destination: "https://acesso.minhasprevias.workers.dev/",
  enabled: true,
  protection: "basic",
  botAction: "redirect",
  botRedirect: "https://www.google.com/",
  updatedAt: new Date(0).toISOString(),
};

const MAX_EVENTS = 500;

const BOT_UA =
  /\b(bot|crawler|spider|scrapy|headless|phantomjs|selenium|puppeteer|playwright|curl\/|wget\/|python-requests|httpx\/|aiohttp|go-http|java\/|libwww|okhttp|axios\/|node-fetch|undici|facebookexternalhit|facebot|meta-externalagent|facebookcatalog|instagram|whatsapp|meta-webindexer|fb_iab|fban|fbav|bytespider|bytedance|tiktok|linkedinbot|twitterbot|slackbot|discordbot|telegrambot|pinterest|bingbot|googlebot|yandex|baiduspider|duckduckbot|applebot|semrush|ahrefs|mj12bot|dotbot|petalbot|gptbot|claudebot|anthropic|openai|ccbot)\b/i;

const META_UA =
  /facebookexternalhit|facebot|meta-externalagent|facebookcatalog|instagram|whatsapp|meta-webindexer|fb_iab|fban|fbav|meta-externalads|facebook/i;

const H: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Cache-Control": "no-store",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self' https://challenges.cloudflare.com 'unsafe-inline'; frame-src https://challenges.cloudflare.com; connect-src 'self' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
};

function res(b: BodyInit | null, s = 200, h: Record<string, string> = {}) {
  return new Response(b, { status: s, headers: { ...H, ...h } });
}

function json(v: unknown, s = 200) {
  return res(JSON.stringify(v), s, {
    "Content-Type": "application/json; charset=utf-8",
  });
}

function validUrl(v: unknown): v is string {
  if (typeof v !== "string" || v.length > 2048) return false;
  try {
    const u = new URL(v);
    return (
      ["http:", "https:"].includes(u.protocol) &&
      !["localhost", "127.0.0.1", "::1"].includes(u.hostname) &&
      !u.username &&
      !u.password
    );
  } catch {
    return false;
  }
}

async function hash(v: string) {
  const b = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(v)
  );
  return [...new Uint8Array(b)]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
}

async function sign(v: string, secret: string) {
  const k = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const b = await crypto.subtle.sign(
    "HMAC",
    k,
    new TextEncoder().encode(v)
  );
  return btoa(String.fromCharCode(...new Uint8Array(b)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function human(r: Request, e: Env) {
  const m = (r.headers.get("cookie") || "").match(
    /(?:^|;\s*)ls_human=([A-Za-z0-9._-]+)/
  );
  if (!m) return false;
  const [p, s] = m[1].split(".");
  if (!p || !s || s !== (await sign(p, e.COOKIE_SECRET || ""))) return false;
  try {
    return JSON.parse(atob(p.replace(/-/g, "+").replace(/_/g, "/"))).exp >
      Date.now();
  } catch {
    return false;
  }
}

async function cookie(e: Env) {
  const p = btoa(JSON.stringify({ exp: Date.now() + 1800000 }))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  return p + "." + (await sign(p, e.COOKIE_SECRET || ""));
}

async function getSettings(e: Env): Promise<Settings> {
  const x = await e.DATA.get("settings");
  if (!x) return DEFAULTS;
  try {
    const p = JSON.parse(x);
    return {
      destination:
        typeof p.destination === "string" ? p.destination : DEFAULTS.destination,
      enabled: p.enabled === true,
      protection: (["none", "basic", "v2"].includes(p.protection)
        ? p.protection
        : DEFAULTS.protection) as ProtectionMode,
      botAction: (p.botAction === "redirect" ? "redirect" : "safe") as BotAction,
      botRedirect:
        typeof p.botRedirect === "string" && validUrl(p.botRedirect)
          ? p.botRedirect
          : DEFAULTS.botRedirect,
      updatedAt: p.updatedAt || DEFAULTS.updatedAt,
    };
  } catch {
    return DEFAULTS;
  }
}

async function isAdmin(r: Request, e: Env) {
  const a = r.headers.get("x-admin-pin") || "";
  const b = e.ADMIN_PIN || "";
  if (!b || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

function scoreBot(r: Request): number {
  let score = 0;
  const ua = r.headers.get("user-agent") || "";
  if (!ua) score += 45;
  if (META_UA.test(ua)) score += 70; // Meta/Facebook/Instagram prioritário
  if (BOT_UA.test(ua)) score += 50;
  if (/Headless|PhantomJS|Selenium|Puppeteer|Playwright|Cypress|WebDriver/i.test(ua))
    score += 35;

  const accept = r.headers.get("accept") || "";
  if (!accept || accept === "*/*") score += 15;
  if (!r.headers.get("accept-language")) score += 15;
  if (!r.headers.get("accept-encoding")) score += 10;
  if (!r.headers.get("accept-language") && !r.headers.get("accept-encoding"))
    score += 10;

  // Headers de navegador real ausentes (client hints / fetch metadata)
  if (!r.headers.get("sec-fetch-site") && !r.headers.get("sec-ch-ua")) score += 12;
  if (!r.headers.get("sec-ch-ua-mobile") && !r.headers.get("sec-ch-ua-platform"))
    score += 8;
  const fetchMode = r.headers.get("sec-fetch-mode");
  if (fetchMode && fetchMode !== "navigate" && score > 0) score += 8;
  if (!r.headers.get("upgrade-insecure-requests") && score > 15) score += 5;

  // Referer / origem suspeita de crawlers Meta
  const ref = (r.headers.get("referer") || "").toLowerCase();
  if (/facebook\.com|instagram\.com|meta\.com|fb\.com|whatsapp\.com/.test(ref))
    score += 15;

  // Cloudflare bot score + verified bot
  const cf = (
    r as Request & {
      cf?: {
        botManagement?: { score?: number; verifiedBot?: boolean };
        asOrganization?: string;
        asn?: number;
      };
    }
  ).cf;
  if (cf?.botManagement) {
    if (cf.botManagement.verifiedBot) score += 60;
    if (cf.botManagement.score !== undefined) {
      if (cf.botManagement.score < 30) score += 45;
      else if (cf.botManagement.score < 50) score += 25;
      else if (cf.botManagement.score < 70) score += 10;
    }
  }

  // ASN / org comuns de datacenter / Meta / bots
  const org = (cf?.asOrganization || "").toLowerCase();
  if (
    /facebook|meta platforms|amazon|google|microsoft|digitalocean|ovh|hetzner|linode|vultr|cloudflare|oracle|alibaba/.test(
      org
    )
  )
    score += 20;

  return Math.min(100, score);
}

function isSuspicious(r: Request, mode: ProtectionMode): boolean {
  if (mode === "none") return false;
  const score = scoreBot(r);
  if (mode === "basic") return score >= 35;
  // v2: mais rigoroso contra Meta e crawlers
  return score >= 20;
}

async function logVisit(r: Request, e: Env, status = "verificado") {
  const cf =
    (r as Request & { cf?: { country?: string; region?: string; city?: string } })
      .cf || {};
  const ua = r.headers.get("user-agent") || "";
  const device = /mobile|android|iphone/i.test(ua)
    ? "Celular"
    : /ipad|tablet/i.test(ua)
      ? "Tablet"
      : "Desktop";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /Firefox\//.test(ua)
      ? "Firefox"
      : /Chrome\//.test(ua)
        ? "Chrome"
        : /Safari\//.test(ua)
          ? "Safari"
          : "Outro";
  let source = "Acesso direto";
  try {
    const ref = r.headers.get("referer");
    if (ref) source = new URL(ref).hostname;
  } catch {}
  const ip = r.headers.get("cf-connecting-ip") || "unknown";
  const day = new Date().toISOString().slice(0, 10);
  const v: Visit = {
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
    country: cf.country || "Desconhecido",
    region: cf.region || "—",
    city: cf.city || "—",
    source,
    device,
    browser,
    status,
    ipTag: (await hash(day + ":" + ip)).slice(0, 12),
  };
  const key = "visit:" + Date.now() + ":" + v.id;
  await e.DATA.put(key, JSON.stringify(v), { expirationTtl: 2592000 });
  const old = (await e.DATA.get("visit-index", "json")) as string[] | null;
  await e.DATA.put(
    "visit-index",
    JSON.stringify([key, ...(Array.isArray(old) ? old : [])].slice(0, MAX_EVENTS)),
    { expirationTtl: 2678400 }
  );
}

async function api(r: Request, e: Env) {
  if (r.method === "GET") {
    const s = await getSettings(e);
    return json({
      destination: s.destination,
      enabled: s.enabled,
      protection: s.protection,
      botAction: s.botAction,
      botRedirect: s.botRedirect,
      updatedAt: s.updatedAt,
    });
  }
  if (r.method !== "PUT") return json({ error: "Método não permitido" }, 405);
  if (!(await isAdmin(r, e))) return json({ error: "PIN inválido" }, 401);
  let b: any;
  try {
    b = await r.json();
  } catch {
    return json({ error: "JSON inválido" }, 400);
  }
  if (!validUrl(b.destination))
    return json({ error: "URL HTTP/HTTPS inválida" }, 400);
  if (b.botAction === "redirect" && !validUrl(b.botRedirect))
    return json({ error: "URL de redirecionamento de bots inválida" }, 400);
  const s: Settings = {
    destination: b.destination,
    enabled: b.enabled === true,
    protection: (["none", "basic", "v2"].includes(b.protection)
      ? b.protection
      : "basic") as ProtectionMode,
    botAction: b.botAction === "redirect" ? "redirect" : "safe",
    botRedirect:
      typeof b.botRedirect === "string" && validUrl(b.botRedirect)
        ? b.botRedirect
        : DEFAULTS.botRedirect,
    updatedAt: new Date().toISOString(),
  };
  await e.DATA.put("settings", JSON.stringify(s));
  return json({ ok: true, ...s });
}

async function visits(r: Request, e: Env) {
  if (!(await isAdmin(r, e))) return json({ error: "PIN inválido" }, 401);
  const idx = (await e.DATA.get("visit-index", "json")) as string[] | null;
  const all: Visit[] = [];
  for (const k of (Array.isArray(idx) ? idx : []).slice(0, MAX_EVENTS)) {
    const v = await e.DATA.get(k);
    if (v)
      try {
        all.push(JSON.parse(v));
      } catch {}
  }
  return json({ total: all.length, visits: all });
}

function failPage() {
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#1a0a14"><title>vipflix.com</title><style>
*{box-sizing:border-box;margin:0;padding:0}html,body{height:100%;background:#12040c;color:#fff;font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
body{display:grid;place-items:center;padding:24px;background:radial-gradient(ellipse at 50% 20%,#83184366,transparent 55%),#12040c}
.box{max-width:420px;width:100%;text-align:center}
h1{font-size:28px;font-weight:700;letter-spacing:-.02em;margin-bottom:12px;background:linear-gradient(135deg,#ff2d95,#f472b6);-webkit-background-clip:text;background-clip:text;color:transparent}
p{color:#c4b5c8;font-size:15px;margin-bottom:28px;line-height:1.55}
button{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:0 28px;border:0;border-radius:999px;background:linear-gradient(135deg,#ff2d95,#c026d3);color:#fff;font:700 15px inherit;cursor:pointer;box-shadow:0 0 24px #ff2d9566;transition:.2s}
button:active{transform:scale(.98)}
</style><body><div class="box"><h1>vipflix.com</h1><p>Não foi possível concluir a verificação.<br>Atualize a página e tente novamente.</p><button onclick="location.reload()">Atualizar página</button></div></body></html>`;
}

async function verify(r: Request, e: Env) {
  if (r.method !== "POST") return json({ error: "Método não permitido" }, 405);
  let token = "";
  const ct = (r.headers.get("content-type") || "").toLowerCase();
  if (ct.includes("application/json")) {
    try {
      const body = (await r.json()) as { token?: string };
      token = String(body.token || "");
    } catch {
      token = "";
    }
  } else {
    const f = await r.formData();
    token = String(f.get("cf-turnstile-response") || f.get("token") || "");
  }
  const wantJson =
    (r.headers.get("accept") || "").includes("application/json") ||
    r.headers.get("x-requested-with") === "XMLHttpRequest";
  if (!token || !e.TURNSTILE_SECRET) {
    if (wantJson) return json({ ok: false, error: "token" }, 403);
    return res(failPage(), 403, { "Content-Type": "text/html; charset=utf-8" });
  }
  const d = new FormData();
  d.append("secret", e.TURNSTILE_SECRET);
  d.append("response", token);
  const ip = r.headers.get("cf-connecting-ip");
  if (ip) d.append("remoteip", ip);
  const check = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    { method: "POST", body: d }
  );
  const result = (await check.json()) as { success?: boolean };
  if (!result.success) {
    if (wantJson) return json({ ok: false, error: "verify" }, 403);
    return res(failPage(), 403, { "Content-Type": "text/html; charset=utf-8" });
  }
  const s = await getSettings(e);
  if (!s.enabled || !validUrl(s.destination)) {
    if (wantJson) return json({ ok: false, error: "disabled" }, 503);
    return res(failPage(), 503, { "Content-Type": "text/html; charset=utf-8" });
  }
  await logVisit(r, e, "verificado");
  const ck =
    "ls_human=" +
    (await cookie(e)) +
    "; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=1800";
  if (wantJson) {
    return res(JSON.stringify({ ok: true, url: s.destination }), 200, {
      "Content-Type": "application/json",
      "Set-Cookie": ck,
    });
  }
  return res(null, 302, { Location: s.destination, "Set-Cookie": ck });
}

const BASE_CSS = `:root{color-scheme:dark;--bg:#070b14;--card:#0f1726;--card2:#0b1220;--line:#22314a;--tx:#eef3fb;--mut:#8a9bb5;--ac:#5eead4;--ac2:#38bdf8;--bad:#fb7185}*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}html{-webkit-text-size-adjust:100%}body{margin:0;min-height:100dvh;background:radial-gradient(900px 500px at 50% -10%,#12304a55,transparent),var(--bg);color:var(--tx);font:15px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}`;

function safePage() {
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Página</title><style>${BASE_CSS}body{display:grid;place-items:center;padding:24px;text-align:center}.box{max-width:360px}.ic{width:56px;height:56px;margin:0 auto 16px;border-radius:18px;background:var(--card);border:1px solid var(--line);display:grid;place-items:center;font-size:26px}h1{font-size:20px;margin:0 0 8px}p{color:var(--mut);margin:0}</style><main class="box"><div class="ic">⏳</div><h1>Conteúdo temporariamente indisponível</h1><p>Tente novamente mais tarde.</p></main></html>`;
}

function challenge(e: Env) {
  const key = (e.TURNSTILE_SITE_KEY || "").replace(/[&<>"']/g, "");
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#000000"><meta name="robots" content="noindex,nofollow"><title>vipflix.com</title><script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" async defer></script><style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%;background:#000;color:#fff;font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;-webkit-font-smoothing:antialiased}
body{min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:32px 24px}
.wrap{width:100%;max-width:560px;text-align:left}
h1{font-size:clamp(30px,7vw,40px);font-weight:700;color:#fff;letter-spacing:-.03em;margin:0 0 18px}
#title{font-size:clamp(20px,4.5vw,26px);font-weight:600;color:#fff;margin:0 0 14px;line-height:1.3}
#desc{color:#a1a1aa;font-size:15px;line-height:1.55;margin:0 0 28px}
.card{background:#1c1c1c;border:1px solid #3f3f46;border-radius:6px;padding:14px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:64px}
.left{display:flex;align-items:center;gap:12px;min-width:0}
.dots{display:grid;grid-template-columns:repeat(3,6px);gap:3px;width:24px;height:24px;flex-shrink:0}
.dots i{width:6px;height:6px;border-radius:50%;background:#22c55e;opacity:.25;animation:d 1s ease-in-out infinite}
.dots i:nth-child(2){animation-delay:.15s}.dots i:nth-child(3){animation-delay:.3s}
.dots i:nth-child(4){animation-delay:.1s}.dots i:nth-child(5){animation-delay:.25s}.dots i:nth-child(6){animation-delay:.4s}
.dots i:nth-child(7){animation-delay:.2s}.dots i:nth-child(8){animation-delay:.35s}.dots i:nth-child(9){animation-delay:.5s}
@keyframes d{0%,100%{opacity:.2}50%{opacity:1}}
.status{font-size:14px;color:#e4e4e7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cf{display:flex;align-items:center;gap:8px;flex-shrink:0}
.cf svg{display:block}
.cf small{display:block;font-size:10px;color:#a1a1aa;line-height:1.25;text-align:left}
#widget{margin-top:16px}
.err{color:#f87171;font-size:14px;margin-top:12px;display:none}
</style><body>
<div class="wrap">
  <h1>vipflix.com</h1>
  <div id="title">Executando verificação de segurança</div>
  <p id="desc">Este site utiliza um serviço de segurança para proteção contra bots maliciosos. Esta página é exibida enquanto o site verifica se você não é um bot.</p>
  <div class="card" id="card">
    <div class="left">
      <div class="dots" id="sp" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <span class="status" id="st">Verificando...</span>
    </div>
    <div class="cf">
      <svg width="28" height="28" viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M31.4 12.2c-.7-1.8-2.4-3-4.4-3H16.2c-2.5 0-4.6 1.9-4.9 4.4L9.2 32.4c-.2 1.6.9 3.1 2.5 3.4.2 0 .4.1.6.1h8.4c1.5 0 2.8-1 3.2-2.4l1.2-4.1h4.1c5.3 0 9.9-3.7 10.9-8.9.8-4.1-1.4-8.2-5.1-9.7l-.6-.3z" fill="#F6821F"/><path d="M35.1 20.3c-.2-.1-.4-.2-.6-.2h-9.1l-1.5 5.1c-.2.8-.9 1.3-1.7 1.3h-5.3l1.1-7.6.1-.5c.1-.4.5-.7.9-.7h9.9c.9 0 1.7.5 2 1.3l.2.6c.4 1.5-.4 3.1-1.9 3.5-.1 0-.1.1-.1.1l3.1.1c1.7.1 3.1 1.3 3.4 3 .2 1.1-.1 2.1-.8 2.9.9-2.2.5-4.7-1.1-6.5z" fill="#FBAD41"/></svg>
      <small>CLOUDFLARE<br>Privacidade · Ajuda</small>
    </div>
  </div>
  <div id="widget"></div>
  <p class="err" id="err">Não foi possível verificar. Atualize a página.</p>
</div>
<script>
(function(){
  var key=${JSON.stringify(key)};
  function go(token){
    document.getElementById('title').textContent='Verificação bem-sucedida. Esperando a resposta de vipflix.com.';
    document.getElementById('desc').textContent='Este site utiliza um serviço de segurança para proteção contra bots maliciosos. Esta página é exibida enquanto o site verifica se você não é um bot.';
    document.getElementById('st').textContent='Verificado. Redirecionando...';
    fetch('/verify',{
      method:'POST',
      headers:{'Content-Type':'application/json','Accept':'application/json','X-Requested-With':'XMLHttpRequest'},
      body:JSON.stringify({token:token}),
      credentials:'same-origin'
    }).then(function(r){return r.json().then(function(d){return {r:r,d:d}})}).then(function(x){
      if(x.d&&x.d.ok&&x.d.url){location.replace(x.d.url);return}
      document.getElementById('err').style.display='block';
      document.getElementById('st').textContent='Falha no redirecionamento';
    }).catch(function(){
      document.getElementById('err').style.display='block';
      document.getElementById('st').textContent='Erro de conexão';
    });
  }
  function fail(){
    document.getElementById('st').textContent='Falha. Atualize a página.';
    document.getElementById('err').style.display='block';
  }
  function boot(){
    if(!window.turnstile){setTimeout(boot,50);return}
    var id=turnstile.render('#widget',{
      sitekey:key,
      theme:'dark',
      size:'invisible',
      callback:go,
      'error-callback':fail,
      'expired-callback':fail,
      execution:'execute'
    });
    try{turnstile.execute(id)}catch(e){}
  }
  boot();
})();
</script></body></html>`;
}
function config() {
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#070b14"><title>Link Shield Pro</title><style>${BASE_CSS}
.wrap{max-width:720px;margin:auto;padding:16px 16px 110px}
header{display:flex;align-items:center;gap:12px;padding:8px 0 16px}
.logo{width:42px;height:42px;border-radius:13px;background:linear-gradient(135deg,var(--ac),var(--ac2));display:grid;place-items:center;font-size:20px;color:#04121c}
h1{font-size:18px;margin:0}h1+p{margin:0;color:var(--mut);font-size:12px}
h3{margin:0 0 4px;font-size:15px}
.card{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:18px;margin:12px 0}
.sub{color:var(--mut);font-size:13px;margin:0 0 12px}
.stats{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.stat{background:var(--card2);border:1px solid var(--line);border-radius:16px;padding:14px}
.stat span{font-size:12px;color:var(--mut)}
.num{font-size:26px;font-weight:800;color:var(--ac);line-height:1.2}
.num.off{color:var(--bad)}
label.f{display:block;font-size:12px;color:var(--mut);margin:12px 0 6px}
input[type=url],input[type=password]{width:100%;min-height:48px;padding:0 14px;background:var(--card2);border:1px solid var(--line);border-radius:14px;color:var(--tx);font:16px inherit;font-family:inherit;outline:0}
input:focus{border-color:var(--ac)}
button{font-family:inherit}
.btn{min-height:48px;padding:0 20px;border:0;border-radius:14px;background:linear-gradient(135deg,var(--ac),var(--ac2));color:#04121c;font-weight:700;font-size:15px;cursor:pointer}
.btn:active{transform:scale(.98)}
.btn.ghost{background:var(--card2);color:var(--tx);border:1px solid var(--line);min-height:40px;padding:0 14px;font-size:13px}
.btn.full{width:100%;margin-top:14px}
.sw{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:14px;padding:12px 14px;background:var(--card2);border:1px solid var(--line);border-radius:14px}
.sw input{appearance:none;width:50px;height:30px;border-radius:30px;background:#2a3a55;position:relative;cursor:pointer;transition:.2s;flex:none}
.sw input::after{content:"";position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;transition:.2s}
.sw input:checked{background:var(--ac)}.sw input:checked::after{left:23px}
.opt{display:block;padding:14px;margin:8px 0;border:1.5px solid var(--line);border-radius:16px;cursor:pointer;background:var(--card2);transition:.15s}
.opt strong{display:block;font-size:14px}.opt span{color:var(--mut);font-size:12.5px}
.opt.active{border-color:var(--ac);background:#0e2430}
.row{display:flex;justify-content:space-between;align-items:center;gap:10px}
.vis{list-style:none;margin:10px 0 0;padding:0}
.vis li{padding:12px 0;border-top:1px solid var(--line)}
.vis .t{display:flex;justify-content:space-between;gap:8px;font-size:13px;font-weight:600}
.vis .m{color:var(--mut);font-size:12px;margin-top:3px}
.tag{font-size:11px;padding:2px 9px;border-radius:20px;background:#12332f;color:var(--ac);white-space:nowrap}
.tag.b{background:#3a1822;color:var(--bad)}
.bar{position:fixed;left:0;right:0;bottom:0;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:#070b14ee;backdrop-filter:blur(10px);border-top:1px solid var(--line)}
.bar .btn{display:block;width:100%;max-width:688px;margin:auto}
.toast{position:fixed;left:50%;top:14px;transform:translate(-50%,-90px);background:var(--card);border:1px solid var(--line);padding:11px 18px;border-radius:14px;font-size:13px;transition:.25s;z-index:9;max-width:90vw}
.toast.show{transform:translate(-50%,0)}
#login{max-width:400px;margin:12vh auto 0}
[hidden]{display:none!important}
@media(min-width:700px){.stats{grid-template-columns:repeat(2,1fr)}}
</style><div class="toast" id="toast"></div><main class="wrap"><header><div class="logo">🛡</div><div><h1>Link Shield Pro</h1><p>Painel de proteção</p></div></header>
<section class="card" id="login"><h3>Acesso administrativo</h3><p class="sub">Digite seu PIN para entrar.</p><input id="pin" type="password" inputmode="numeric" autocomplete="current-password" placeholder="PIN"><button class="btn full" id="loginBtn">Entrar</button></section>
<div id="app" hidden>
<section class="stats"><div class="stat"><span>Visitas</span><div class="num" id="total">0</div></div><div class="stat"><span>Status</span><div class="num" id="state">—</div></div></section>
<section class="card"><h3>Destino</h3><p class="sub">Para onde os visitantes humanos vão.</p><label class="f" for="dest">Link de destino</label><input id="dest" type="url" inputmode="url" placeholder="https://destino.com"><label class="sw"><span><strong>Ativar redirecionamento</strong></span><input id="enabled" type="checkbox"></label></section>
<section class="card"><h3>Nível de proteção</h3><p class="sub">Escolha como filtrar os acessos.</p>
<div class="opt" data-p="none"><strong>Sem proteção</strong><span>Encaminha todo acesso ao destino.</span></div>
<div class="opt" data-p="basic"><strong>Cloaker + AntiClone</strong><span>Bloqueia bots óbvios e User-Agents suspeitos.</span></div>
<div class="opt" data-p="v2"><strong>Cloaker V2</strong><span>Análise avançada (UA, headers, score Cloudflare).</span></div></section>
<section class="card"><h3>Robôs e acessos suspeitos</h3><p class="sub">O que fazer com quem for bloqueado.</p>
<div class="opt" data-a="safe"><strong>Página segura</strong><span>Exibe uma página neutra.</span></div>
<div class="opt" data-a="redirect"><strong>Redirecionar</strong><span>Envia para o link seguro abaixo.</span></div>
<label class="f" for="botRedirect">Link seguro</label><input id="botRedirect" type="url" inputmode="url" placeholder="https://www.google.com"></section>
<section class="card"><div class="row"><h3>Visitantes</h3><button class="btn ghost" id="refresh">Atualizar</button></div><p class="sub">IP bruto não é guardado. Retenção de ~30 dias.</p><ul class="vis" id="rows"></ul></section>
</div></main><div class="bar" id="bar" hidden><button class="btn" id="save">Salvar alterações</button></div><script>
let pin='',prot='v2',bact='safe';
const $=x=>document.getElementById(x),headers=()=>({'Content-Type':'application/json','x-admin-pin':pin});
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let tt;function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),2600)}
function setActive(sel,val){document.querySelectorAll(sel).forEach(el=>{el.classList.toggle('active',el.dataset.p===val||el.dataset.a===val)})}
document.querySelectorAll('[data-p]').forEach(el=>el.onclick=()=>{prot=el.dataset.p;setActive('[data-p]',prot)});
document.querySelectorAll('[data-a]').forEach(el=>el.onclick=()=>{bact=el.dataset.a;setActive('[data-a]',bact)});
function st(on){const s=$('state');s.textContent=on?'ATIVO':'OFF';s.classList.toggle('off',!on)}
async function load(){
  const [a,b]=await Promise.all([fetch('/api/config'),fetch('/api/visits',{headers:headers()})]);
  if(!a.ok||!b.ok)throw Error('PIN inválido ou erro');
  const s=await a.json(),v=await b.json();
  $('dest').value=s.destination;$('enabled').checked=s.enabled;
  $('botRedirect').value=s.botRedirect||'';
  prot=s.protection||'v2';bact=s.botAction||'safe';
  setActive('[data-p]',prot);setActive('[data-a]',bact);
  st(s.enabled);$('total').textContent=v.total;
  $('rows').innerHTML=v.visits.map(x=>'<li><div class="t"><span>'+esc([x.city,x.region,x.country].join(', '))+'</span><span class="tag'+(x.status==='bloqueado'?' b':'')+'">'+esc(x.status)+'</span></div><div class="m">'+esc(new Date(x.at).toLocaleString('pt-BR'))+' · '+esc(x.device)+' · '+esc(x.browser)+' · '+esc(x.source)+' · '+esc(x.ipTag)+'</div></li>').join('')||'<li class="m">Nenhuma visita ainda.</li>';
}
async function enter(){pin=$('pin').value;try{await load();$('login').hidden=true;$('app').hidden=false;$('bar').hidden=false}catch(e){toast(e.message)}}
$('loginBtn').onclick=enter;$('pin').onkeydown=e=>{if(e.key==='Enter')enter()};
$('refresh').onclick=()=>load().then(()=>toast('Atualizado')).catch(e=>toast(e.message));
$('save').onclick=async()=>{
  try{const r=await fetch('/api/config',{method:'PUT',headers:headers(),body:JSON.stringify({destination:$('dest').value,enabled:$('enabled').checked,protection:prot,botAction:bact,botRedirect:$('botRedirect').value})});
  const d=await r.json();toast(r.ok?'Salvo ✓':d.error);if(r.ok)st(d.enabled)}catch(e){toast('Erro de conexão')}
};
</script></html>`;
}

export default {
  async fetch(r: Request, e: Env) {
    const u = new URL(r.url);
    if (u.pathname === "/config")
      return res(config(), 200, {
        "Content-Type": "text/html; charset=utf-8",
      });
    if (u.pathname === "/api/config") return api(r, e);
    if (u.pathname === "/api/visits")
      return r.method === "GET"
        ? visits(r, e)
        : json({ error: "Método não permitido" }, 405);
    if (u.pathname === "/verify") return verify(r, e);
    if (u.pathname !== "/") return res("Not found", 404);
    if (r.method !== "GET" && r.method !== "HEAD")
      return res("Method not allowed", 405, { Allow: "GET, HEAD" });

    const s = await getSettings(e);
    if (!s.enabled)
      return res("Redirecionamento indisponível. Configure /config", 503);

    // Sem proteção: redireciona todos
    if (s.protection === "none") {
      await logVisit(r, e, "direto");
      return res(null, 302, { Location: s.destination });
    }

    // Detecta suspeito
    if (isSuspicious(r, s.protection)) {
      await logVisit(r, e, "bloqueado");
      if (s.botAction === "redirect" && validUrl(s.botRedirect)) {
        return res(null, 302, { Location: s.botRedirect });
      }
      return res(safePage(), 200, {
        "Content-Type": "text/html; charset=utf-8",
      });
    }

    // Já humano (cookie)
    if (await human(r, e)) {
      await logVisit(r, e, "verificado");
      return res(null, 302, { Location: s.destination });
    }

    // Desafio Turnstile
    return res(challenge(e), 200, {
      "Content-Type": "text/html; charset=utf-8",
    });
  },
};
