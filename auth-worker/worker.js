/* Voxelify worker (Cloudflare Workers, the free plan is enough): sign-in with Discord and Yandex, relay for calls, notifications.
   Secrets live only in the Worker settings, never in the repository. Every part works on its own: leave out what you do not need.
     SITE            https://wisper-2010.github.io/Voxelify/
     FB_PROJECT      v0xelify
     FB_EMAIL, FB_KEY              client_email and private_key of the Firebase service account (sign-in, notifications)
     DISCORD_ID, DISCORD_SECRET, YANDEX_ID, YANDEX_SECRET
     TURN_ID, TURN_TOKEN           Cloudflare Realtime TURN key (relay for calls)
     VAPID_PUBLIC, VAPID_PRIVATE   made by tools/vapid.js (notifications)
     GIPHY_KEY or TENOR_KEY        GIF search in chats (developers.giphy.com or Google Cloud → Tenor API)
   Redirect address to enter in Discord and in Yandex:  https://<worker address>/back
   Private rooms (voice, chat, screen for 2–3 people) need nothing extra: the Durable Object ROOMS is in wrangler.jsonc.
   For a relay when a direct connection is impossible: TURN_ID + TURN_TOKEN (Cloudflare) or TURN_URLS + TURN_SECRET (your coturn). */
import { RoomDO, roomsRoute } from './rooms-do.js';
export { RoomDO };
const P = {
  discord: { auth: 'https://discord.com/oauth2/authorize', token: 'https://discord.com/api/oauth2/token', scope: 'identify', me: 'https://discord.com/api/users/@me', scheme: 'Bearer',
    user: u => ({ id: u.id, name: u.global_name || u.username, pic: u.avatar ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=160` : '' }) },
  yandex: { auth: 'https://oauth.yandex.ru/authorize', token: 'https://oauth.yandex.ru/token', scope: 'login:info login:avatar', me: 'https://login.yandex.ru/info?format=json', scheme: 'OAuth',
    user: u => ({ id: u.id, name: u.display_name || u.login, pic: u.is_avatar_empty ? '' : `https://avatars.yandex.net/get-yapic/${u.default_avatar_id}/islands-200` }) }
};
const b64 = b => btoa(typeof b === 'string' ? unescape(encodeURIComponent(b)) : String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const now = () => Math.floor(Date.now() / 1000), enc = s => new TextEncoder().encode(s);
async function rs256(env, payload) {
  const pem = env.FB_KEY.replace(/\\n/g, '\n').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const key = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(pem), c => c.charCodeAt(0)), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const body = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64(JSON.stringify(payload));
  return body + '.' + b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc(body)));
}
const customToken = (env, uid, claims) => rs256(env, { iss: env.FB_EMAIL, sub: env.FB_EMAIL, aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit', iat: now(), exp: now() + 600, uid, claims });
/* who is asking: the Firebase ID token is checked against Google's public keys */
let JWK = null, JWKT = 0;
async function who(req, env) {
  const t = (req.headers.get('authorization') || '').replace(/^Bearer /, ''), p = t.split('.');
  if (p.length !== 3) return '';
  try {
    const h = JSON.parse(new TextDecoder().decode(un64(p[0]))), c = JSON.parse(new TextDecoder().decode(un64(p[1])));
    if (h.alg !== 'RS256' || c.aud !== env.FB_PROJECT || c.iss !== 'https://securetoken.google.com/' + env.FB_PROJECT || c.exp < now() || c.iat > now() + 60 || !c.sub) return '';
    if (!JWK || Date.now() - JWKT > 3600000) { JWK = (await (await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')).json()).keys; JWKT = Date.now(); }
    const k = JWK.find(x => x.kid === h.kid);
    if (!k) return '';
    const key = await crypto.subtle.importKey('jwk', k, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, un64(p[2]), enc(p[0] + '.' + p[1]));
    const pr = c.firebase && c.firebase.sign_in_provider;
    return ok && (c.email_verified || pr === 'github.com' || pr === 'custom') ? c.sub : '';
  } catch (e) { return ''; }
}
/* reading the database with the service account */
let AT = '', ATT = 0;
async function access(env) {
  if (AT && Date.now() < ATT) return AT;
  const a = await rs256(env, { iss: env.FB_EMAIL, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: now(), exp: now() + 3600 });
  const j = await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: a }) })).json();
  AT = j.access_token || ''; ATT = Date.now() + 3000000; return AT;
}
async function doc(env, path) {
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${env.FB_PROJECT}/databases/(default)/documents/${path}`, { headers: { authorization: 'Bearer ' + await access(env) } });
  return r.ok ? (await r.json()).fields || {} : null;
}
const PUSH = /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)\//;
async function vapid(env, endpoint) {
  const pub = un64(env.VAPID_PUBLIC), key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: b64(pub.slice(1, 33)), y: b64(pub.slice(33, 65)), d: env.VAPID_PRIVATE, ext: true }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const body = b64(JSON.stringify({ typ: 'JWT', alg: 'ES256' })) + '.' + b64(JSON.stringify({ aud: new URL(endpoint).origin, exp: now() + 36000, sub: env.SITE }));
  return `vapid t=${body}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc(body)))}, k=${env.VAPID_PUBLIC}`;
}
/* the words of a notification travel encrypted for that one browser (RFC 8291, aes128gcm): only "call" or "message" and the sender's name */
const cat = (...a) => { const r = new Uint8Array(a.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of a) { r.set(x, o); o += x.length; } return r; };
const hmac = async (k, d) => new Uint8Array(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', k, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), d));
async function wpEnc(p256dh, auth, text) {
  const ua = un64(p256dh), au = un64(auth), kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const as = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
  const uk = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const sh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uk }, kp.privateKey, 256));
  const ikm = await hmac(await hmac(au, sh), cat(enc('WebPush: info\0'), ua, as, new Uint8Array([1])));
  const salt = crypto.getRandomValues(new Uint8Array(16)), prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, cat(enc('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16);
  const iv = (await hmac(prk, cat(enc('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), cat(enc(text), new Uint8Array([2]))));
  const hd = new Uint8Array(21); hd.set(salt); new DataView(hd.buffer).setUint32(16, 4096); hd[20] = 65;
  return cat(hd, as, ct);
}
/* ---------- paid public servers. A private server (by invite link) is free; to be shown in the public catalog it is paid for:
   PRICE_M roubles a month or PRICE_F roubles once and for good. Only this worker turns "pub" on: the database rules forbid it to everyone else.
     DA_TOKEN         DonationAlerts token with the scope oauth-donation-index (the payments are checked once a minute, see scheduled below)
     PAY_HOOK_SECRET  for another payment service: it calls POST /svpay/hook, signed with HMAC-SHA256 of the body (header x-vx-sign, hex)
     PRICE_M, PRICE_F roubles, 179 and 449 when not set
   Cron trigger in the worker settings: "* * * * *" */
const FS = env => `https://firestore.googleapis.com/v1/projects/${env.FB_PROJECT}/databases/(default)/documents`;
const fv = v => Array.isArray(v) ? { arrayValue: { values: v.map(fv) } } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : v == null ? { nullValue: null } : { stringValue: String(v) };
const num = f => f ? Number(f.integerValue ?? f.doubleValue ?? 0) : 0;
const str = f => (f && f.stringValue) || '';
async function patch(env, path, o) {
  const q = Object.keys(o).map(k => 'updateMask.fieldPaths=' + encodeURIComponent(k)).join('&');
  const r = await fetch(`${FS(env)}/${path}?${q}`, { method: 'PATCH', headers: { authorization: 'Bearer ' + await access(env), 'content-type': 'application/json' }, body: JSON.stringify({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, fv(v)])) }) });
  return r.ok;
}
const prices = env => ({ m: +env.PRICE_M || 179, f: +env.PRICE_F || 449 });
const MONTH = 30 * 86400000;
/* a paid order: the code the owner wrote in the payment's comment */
async function svGrant(env, code, rub, payId) {
  if (!/^VX[A-Z0-9]{6}$/.test(code) || !payId) return 'bad';
  if (await doc(env, 'svpaid/' + payId)) return 'twice';
  const o = await doc(env, 'svpay/' + code); if (!o) return 'nocode';
  const sid = str(o.sid), s = await doc(env, 'sv/' + sid); if (!s) return 'nosv';
  const P = prices(env); let to;
  if (rub >= P.f) to = 0;
  else if (rub >= P.m) {
    const keep = !!(s.pub && s.pub.booleanValue), old = num(s.pubTo);
    if (keep && s.pubTo && old === 0) to = 0; // already shown for good
    else to = Math.max(Date.now(), keep && old > 0 ? old : 0) + Math.floor(rub / P.m) * MONTH; // months add up
  }
  else { await patch(env, 'svpaid/' + payId, { code, rub, at: Date.now(), short: true }); return 'short'; }
  await patch(env, 'sv/' + sid, { pub: true, pubTo: to });
  await patch(env, 'svpaid/' + payId, { code, sid, rub, to, at: Date.now() });
  await patch(env, 'svpay/' + code, { paid: Date.now(), to });
  return 'ok';
}
/* DonationAlerts: new donations since the last check; the code is looked for in the comment */
async function daPoll(env) {
  if (!env.DA_TOKEN) return;
  const r = await fetch('https://www.donationalerts.com/api/v1/alerts/donations?page=1', { headers: { authorization: 'Bearer ' + env.DA_TOKEN } });
  if (!r.ok) return;
  const L = ((await r.json()).data || []).filter(d => d && d.id).sort((a, b) => a.id - b.id), st = await doc(env, 'svpay/_da'), last = num(st && st.last);
  if (!L.length) return;
  if (!st) { await patch(env, 'svpay/_da', { last: L[L.length - 1].id }); return; } // the first run only remembers where to start
  for (const d of L) {
    if (d.id <= last) continue;
    const m = String(d.message || '').toUpperCase().match(/VX[A-Z0-9]{6}/);
    const rub = d.currency === 'RUB' ? +d.amount : +(d.amount_in_user_currency || 0);
    if (m) await svGrant(env, m[0], rub, 'da' + d.id);
  }
  await patch(env, 'svpay/_da', { last: L[L.length - 1].id });
}
async function query(env, sq) {
  const r = await fetch(`${FS(env)}:runQuery`, { method: 'POST', headers: { authorization: 'Bearer ' + await access(env), 'content-type': 'application/json' }, body: JSON.stringify({ structuredQuery: sq }) });
  return r.ok ? (await r.json()).filter(x => x.document).map(x => ({ id: x.document.name.split('/').pop(), f: x.document.fields || {} })) : [];
}
/* public servers: the paid month is over → hidden again; and how many people are on each, for the catalog */
async function svTidy(env, counts) {
  const L = await query(env, { from: [{ collectionId: 'sv' }], where: { fieldFilter: { field: { fieldPath: 'pub' }, op: 'EQUAL', value: { booleanValue: true } } }, limit: 500 });
  for (const s of L) {
    const to = s.f.pubTo ? num(s.f.pubTo) : -1;
    if (to > 0 && to < Date.now()) { await patch(env, 'sv/' + s.id, { pub: false }); continue; }
    if (!counts) continue;
    const r = await fetch(`${FS(env)}/sv/${s.id}:runAggregationQuery`, { method: 'POST', headers: { authorization: 'Bearer ' + await access(env), 'content-type': 'application/json' }, body: JSON.stringify({ structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: 'mem' }] }, aggregations: [{ alias: 'n', count: {} }] } }) });
    if (!r.ok) continue;
    const n = num(((((await r.json())[0] || {}).result || {}).aggregateFields || {}).n);
    if (n !== num(s.f.mc)) await patch(env, 'sv/' + s.id, { mc: n });
  }
}
/* messages sent later: posted by the worker when their time comes, if the author may still write there */
const arr = f => ((f && f.arrayValue && f.arrayValue.values) || []).map(v => v.stringValue);
const mapF = (f, k) => (f && f.mapValue && f.mapValue.fields && f.mapValue.fields[k]) || null;
async function del(env, path) { const r = await fetch(`${FS(env)}/${path}`, { method: 'DELETE', headers: { authorization: 'Bearer ' + await access(env) } }); return r.ok; }
async function laterSend(env) {
  const L = await query(env, { from: [{ collectionId: 'later' }], where: { fieldFilter: { field: { fieldPath: 'when' }, op: 'LESS_THAN_OR_EQUAL', value: { integerValue: String(Date.now()) } } }, limit: 50 });
  for (const x of L) {
    const sid = str(x.f.sid), c = str(x.f.c), by = str(x.f.by), text = str(x.f.text).slice(0, 2000);
    try {
      if (ID.test(sid) && ID.test(c) && ID.test(by) && text.trim()) {
        const [s, m, md, to] = await Promise.all([doc(env, 'sv/' + sid), doc(env, `sv/${sid}/mem/${by}`), doc(env, 'mod/' + by), doc(env, `sv/${sid}/to/${by}`)]);
        const cf = ((mapF(s && s.ch, c) || {}).mapValue || {}).fields || {}, r = arr(m && m.r), has = l => l.some(q => r.includes(q));
        const P = (s && s.P) || null, adm = !!s && (str(s.own) === by || has(arr(mapF(P, 'adm'))));
        const see = arr(mapF(s && s.chp, c)), say = arr(mapF(s && s.cho, c));
        const ok = s && m && str(cf.t) === 't' && !(md && md.ban && md.ban.booleanValue) && !(to && num(to.u) > Date.now())
          && (!see.length || has(see) || adm) && (!say.length || has(say) || adm)
          && (!(cf.an && cf.an.booleanValue) || adm || has(arr(mapF(P, 'msg'))))
          && (!(s.rq && s.rq.booleanValue) || (m.ok && m.ok.booleanValue) || adm);
        if (ok) {
          const at = Date.now(), mid = at.toString(36) + [...crypto.getRandomValues(new Uint8Array(4))].map(q => (q % 36).toString(36)).join('');
          if (await patch(env, `sv/${sid}/c/${c}/m/${mid}`, { from: by, at, text })) await patch(env, `sv/${sid}/st/${c}`, { at, from: by, men: [], all: false, rm: [] });
        }
      }
    } catch (e) {}
    await del(env, 'later/' + x.id);
  }
}
const hexHmac = async (secret, body) => [...await hmac(enc(secret), enc(body))].map(b => b.toString(16).padStart(2, '0')).join('');
const go = (url, cookie) => new Response(null, { status: 302, headers: { location: url, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', ...(cookie ? { 'set-cookie': cookie } : {}) } });
const last = new Map();
const often = (k, ms, n) => { if (last.size > 5000) last.clear(); const a = (last.get(k) || []).filter(t => Date.now() - t < ms); if (a.length >= n) return true; a.push(Date.now()); last.set(k, a); return false; };
const ID = /^[A-Za-z0-9-]{1,64}$/;
export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = new URL(env.SITE).origin, cors = { 'access-control-allow-origin': origin, 'access-control-allow-headers': 'authorization,content-type', 'access-control-allow-methods': 'GET, POST', vary: 'origin' };
    const json = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...cors } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (url.pathname === '/rooms' || url.pathname.startsWith('/rooms/')) { const r = await roomsRoute(req, env, url, json, often); if (r) return r; }
    /* link preview for chats: title, description and picture of a public web page. Only for signed-in people,
       only http(s) on normal ports, no addresses inside networks, at most 3 redirects, 5 seconds and 400 KB of the page */
    if (url.pathname === '/lp') {
      const u = await who(req, env);
      if (!u) return json({ e: 'no' }, 403);
      if (often('lp:' + u, 60000, 40)) return json({ e: 'slow' }, 429);
      let t; try { t = new URL(url.searchParams.get('u') || ''); } catch (e) { return json({ e: 'bad' }, 400); }
      const bad = x => !/^https?:$/.test(x.protocol) || (x.port && x.port !== '80' && x.port !== '443') || x.username || x.password
        || /^(localhost|.*\.(local|localhost|internal|lan|home|arpa|test))$/i.test(x.hostname) || /^[\d.]+$/.test(x.hostname) || x.hostname.includes(':') || x.hostname.startsWith('[') || !x.hostname.includes('.');
      if (bad(t)) return json({ e: 'bad' }, 400);
      const ck = new Request('https://lp.cache/' + encodeURIComponent(t.href)), C = caches.default, hit = await C.match(ck);
      if (hit) { const h = new Headers(hit.headers); for (const k in cors) h.set(k, cors[k]); return new Response(hit.body, { status: 200, headers: h }); }
      const out = { u: t.href, t: '', d: '', i: '', s: t.hostname.replace(/^www\./, '') };
      try {
        let r, cur = t;
        for (let n = 0; ; n++) {
          r = await fetch(cur.href, { redirect: 'manual', headers: { 'user-agent': 'Mozilla/5.0 (compatible; VoxelifyPreview/1.0)', accept: 'text/html,application/xhtml+xml' }, signal: AbortSignal.timeout(5000), cf: { cacheTtl: 3600 } });
          if (r.status >= 300 && r.status < 400 && r.headers.get('location') && n < 3) { cur = new URL(r.headers.get('location'), cur); if (bad(cur)) throw new Error('bad'); continue; }
          break;
        }
        if (r.ok && /text\/html|xhtml/i.test(r.headers.get('content-type') || '')) {
          const rd = r.body.getReader(), dec = new TextDecoder(); let h = '';
          while (h.length < 400000) { const { done, value } = await rd.read(); if (done) break; h += dec.decode(value, { stream: true }); if (/<\/head>/i.test(h)) break; }
          rd.cancel().catch(() => {});
          const ent = s => s.replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/&#x([\da-f]+);/gi, (m, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
          const meta = {};
          for (const m of h.matchAll(/<meta\b[^>]*>/gi)) {
            const a = {}; for (const x of m[0].matchAll(/([a-z:-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi)) a[x[1].toLowerCase()] = x[3] ?? x[4] ?? x[5] ?? '';
            const k = (a.property || a.name || '').toLowerCase(); if (k && a.content && !meta[k]) meta[k] = ent(a.content);
          }
          const tt = (h.match(/<title[^>]*>([^<]{1,300})/i) || [])[1];
          const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
          out.t = clip(meta['og:title'] || meta['twitter:title'] || (tt && ent(tt)), 140);
          out.d = clip(meta['og:description'] || meta['twitter:description'] || meta.description, 220);
          out.s = clip(meta['og:site_name'], 60) || out.s;
          const im = meta['og:image'] || meta['og:image:url'] || meta['twitter:image'] || meta['twitter:image:src'];
          if (im) { try { const iu = new URL(im, cur); if (iu.protocol === 'https:' && !bad(iu)) out.i = iu.href.slice(0, 600); } catch (e) {} }
        }
      } catch (e) {}
      const res = new Response(JSON.stringify(out), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=86400' } });
      await C.put(ck, res.clone());
      const h = new Headers(res.headers); for (const k in cors) h.set(k, cors[k]); return new Response(res.body, { headers: h });
    }
    /* GIF search: GIPHY (GIPHY_KEY) or Tenor (TENOR_KEY). The key stays here; the answer is cached for ten minutes */
    if (url.pathname === '/gif' && req.method === 'GET') {
      if (!env.GIPHY_KEY && !env.TENOR_KEY) return json({ e: 'off' }, 404);
      if (often('g' + (req.headers.get('cf-connecting-ip') || ''), 60000, 40)) return json({ e: 'often' }, 429);
      const q = (url.searchParams.get('q') || '').trim().slice(0, 60), pos = (url.searchParams.get('pos') || '').replace(/[^\w.-]/g, '').slice(0, 40), lang = (url.searchParams.get('lang') || 'en').replace(/[^a-z-]/gi, '').slice(0, 5) || 'en';
      const key = new Request('https://gif.cache/' + encodeURIComponent(q.toLowerCase()) + '/' + pos + '/' + lang), cache = caches.default, hit = await cache.match(key);
      if (hit) return new Response(hit.body, { headers: { 'content-type': 'application/json', ...cors } });
      let out = { r: [], next: '' };
      try {
        if (env.GIPHY_KEY) {
          const off = Math.min(4900, +pos || 0), u = q ? `https://api.giphy.com/v1/gifs/search?api_key=${env.GIPHY_KEY}&q=${encodeURIComponent(q)}&limit=30&offset=${off}&rating=pg-13&lang=${lang.slice(0, 2)}` : `https://api.giphy.com/v1/gifs/trending?api_key=${env.GIPHY_KEY}&limit=30&offset=${off}&rating=pg-13`;
          const j = await (await fetch(u)).json();
          out.r = (j.data || []).map(g => { const i = g.images || {}, f = i.fixed_height || i.original || {}, p = i.fixed_height_small || i.fixed_width_small || f; return { id: String(g.id), u: String(f.url || '').split('?')[0], p: String(p.url || '').split('?')[0], w: +f.width || 0, h: +f.height || 0 }; });
          out.next = (j.pagination && off + 30 < Math.min(j.pagination.total_count || 0, 4990)) ? String(off + 30) : '';
        } else {
          const u = `https://tenor.googleapis.com/v2/${q ? 'search' : 'featured'}?key=${env.TENOR_KEY}&client_key=voxelify&limit=30&contentfilter=medium&media_filter=gif,tinygif&locale=${lang}${q ? '&q=' + encodeURIComponent(q) : ''}${pos ? '&pos=' + pos : ''}`;
          const j = await (await fetch(u)).json();
          out.r = (j.results || []).map(g => { const m = g.media_formats || {}, f = m.gif || {}, p = m.tinygif || f; return { id: String(g.id), u: String(f.url || ''), p: String(p.url || ''), w: +(f.dims || [])[0] || 0, h: +(f.dims || [])[1] || 0 }; });
          out.next = String(j.next || '');
        }
        out.r = out.r.filter(x => /^https:\/\/(media\d*\.giphy\.com|i\.giphy\.com|media\.tenor\.com)\/[\w./-]+$/.test(x.u) && x.p.startsWith('https://'));
      } catch (e) { return json({ e: 'err' }, 502); }
      const res = new Response(JSON.stringify(out), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=600' } });
      await cache.put(key, res.clone());
      return new Response(res.body, { headers: { 'content-type': 'application/json', ...cors } });
    }
    if (url.pathname === '/cfg') return json({ gif: !!(env.GIPHY_KEY || env.TENOR_KEY), discord: !!(env.DISCORD_ID && env.DISCORD_SECRET && env.FB_KEY), yandex: !!(env.YANDEX_ID && env.YANDEX_SECRET && env.FB_KEY), turn: !!(env.TURN_ID && env.TURN_TOKEN), vapid: env.VAPID_PUBLIC && env.VAPID_PRIVATE && env.FB_KEY ? env.VAPID_PUBLIC : '' });
    if (url.pathname === '/turn' && req.method === 'POST') {
      if (!env.TURN_ID) return json({ e: 'off' }, 404);
      const u = await who(req, env); if (!u) return json({ e: 'auth' }, 401);
      if (often('t' + u, 3600000, 12)) return json({ e: 'often' }, 429);
      const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_ID}/credentials/generate-ice-servers`, { method: 'POST', headers: { authorization: 'Bearer ' + env.TURN_TOKEN, 'content-type': 'application/json' }, body: JSON.stringify({ ttl: 28800 }) });
      if (!r.ok) return json({ e: 'turn' }, 502);
      const j = await r.json();
      return json({ iceServers: [].concat(j.iceServers || []).map(s => ({ ...s, urls: [].concat(s.urls).filter(x => !/:53(\?|$)/.test(x)) })) });
    }
    if (url.pathname === '/push' && req.method === 'POST') {
      if (!env.VAPID_PUBLIC) return json({ e: 'off' }, 404);
      const u = await who(req, env); if (!u) return json({ e: 'auth' }, 401);
      let b; try { b = await req.json(); } catch (e) { return json({ e: 'bad' }, 400); }
      const to = String(b.to || ''), sid = String(b.sid || '');
      if (!ID.test(to) || (sid && !ID.test(sid))) return json({ e: 'bad' }, 400);
      if (often('p' + u, 60000, 12) || often('p' + u + to, 10000, 1)) return json({ e: 'often' }, 429);
      try {
        let ok = false;
        // to === u: a wake-up for my own other devices (music sent from my computer to my phone)
        if (to === u) ok = true;
        else if (sid) { const [x, y] = await Promise.all([doc(env, `sv/${sid}/mem/${u}`), doc(env, `sv/${sid}/mem/${to}`)]); ok = !!(x && y); }
        else { const f = await doc(env, 'fr/' + (u < to ? u + '_' + to : to + '_' + u)); ok = !!(f && f.st && f.st.stringValue === 'ok'); }
        if (!ok) return json({ e: 'no' }, 403);
        const m = await doc(env, 'mod/' + u); if (m && m.ban && m.ban.booleanValue) return json({ e: 'no' }, 403);
        const sv = s => (s && s.stringValue) || '';
        const d = await doc(env, 'push/' + to), l = ((d && d.subs && d.subs.arrayValue && d.subs.arrayValue.values) || []).map(v => (v.mapValue || {}).fields || {}).map(f => ({ e: sv(f.endpoint), p: sv(f.p256dh), a: sv(f.auth) })).filter(x => x.e && PUSH.test(x.e)).slice(0, 8);
        if (sid && b.k !== 'call') {
          const mu = (d && d.mu && d.mu.mapValue && d.mu.mapValue.fields) || {}, c = /^[A-Za-z0-9_-]{1,40}$/.test(String(b.c || '')) ? String(b.c) : '';
          const lv = (c && sv(mu[sid + '/' + c])) || sv(mu[sid + '/*']) || 'a';
          if (lv === 'x' || (lv === 'm' && !b.men)) return json({ n: 0, mu: 1 });
        }
        // what the notification says: a call or new messages, and from whom (the name comes from the sender's own profile, never from the request)
        let k = to === u ? 'dev' : b.k === 'call' ? 'call' : 'msg', n = '', g = '';
        if (k !== 'dev') { const [me, s] = await Promise.all([doc(env, 'users/' + u), sid ? doc(env, 'sv/' + sid) : null]); n = (sv(me && me.name) || sv(me && me.handle)).slice(0, 40); g = s && s.g && s.g.booleanValue ? sv(s.n).slice(0, 60) : ''; }
        const body = JSON.stringify({ k, n, g });
        await Promise.all(l.map(async x => {
          const h = { authorization: await vapid(env, x.e), ttl: k === 'call' ? '60' : '3600', urgency: 'high' };
          let data = null; if (x.p && x.a) try { data = await wpEnc(x.p, x.a, body); } catch (e) { data = null; }
          return fetch(x.e, { method: 'POST', headers: data ? { ...h, 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream' } : { ...h, 'content-length': '0' }, body: data || undefined }).catch(() => {});
        }));
        return json({ n: l.length });
      } catch (e) { return json({ e: 'err' }, 500); }
    }
    /* the owner asks for a payment code for the server */
    if (url.pathname === '/svpay' && req.method === 'POST') {
      if (!env.FB_KEY || !(env.DA_TOKEN || env.PAY_HOOK_SECRET)) return json({ e: 'off' }, 404);
      const u = await who(req, env); if (!u) return json({ e: 'auth' }, 401);
      let b; try { b = await req.json(); } catch (e) { return json({ e: 'bad' }, 400); }
      const sid = String(b.sid || ''); if (!ID.test(sid)) return json({ e: 'bad' }, 400);
      if (often('s' + u, 3600000, 20)) return json({ e: 'often' }, 429);
      const s = await doc(env, 'sv/' + sid);
      if (!s || str(s.own) !== u) return json({ e: 'no' }, 403);
      if (s.g && s.g.booleanValue) return json({ e: 'group' }, 400);
      if (!str(s.ds).trim()) return json({ e: 'ds' }, 400);
      const m = await doc(env, 'mod/' + u); if (m && m.ban && m.ban.booleanValue) return json({ e: 'no' }, 403);
      const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', code = 'VX' + [...crypto.getRandomValues(new Uint8Array(6))].map(x => A[x % A.length]).join('');
      if (!await patch(env, 'svpay/' + code, { sid, uid: u, at: Date.now() })) return json({ e: 'err' }, 500);
      return json({ code, prices: prices(env) });
    }
    /* a template for any other payment service: it sends {id, code, rub} signed with PAY_HOOK_SECRET */
    if (url.pathname === '/svpay/hook' && req.method === 'POST') {
      if (!env.PAY_HOOK_SECRET || !env.FB_KEY) return json({ e: 'off' }, 404);
      const body = await req.text(), sig = req.headers.get('x-vx-sign') || '', want = await hexHmac(env.PAY_HOOK_SECRET, body);
      if (sig.length !== want.length || !crypto.subtle.timingSafeEqual(enc(sig), enc(want))) return json({ e: 'sign' }, 401);
      let b; try { b = JSON.parse(body); } catch (e) { return json({ e: 'bad' }, 400); }
      const id = String(b.id || ''); if (!ID.test(id)) return json({ e: 'bad' }, 400);
      return json({ r: await svGrant(env, String(b.code || '').toUpperCase(), +b.rub || 0, 'hk' + id) });
    }
    /* webhooks: POST /hook/<server>/<hook>/<secret> with {"content": "...", "username": "..."} (the same shape as Discord) writes a message to the hook's channel.
       Only the SHA-256 of the secret is kept in the database; the server's admins make and delete hooks in the server settings */
    const hk = url.pathname.match(/^\/hook\/([A-Za-z0-9-]{1,64})\/([A-Za-z0-9]{6,20})\/([A-Za-z0-9]{20,64})$/);
    if (hk && req.method === 'POST') {
      if (!env.FB_KEY) return json({ e: 'off' }, 404);
      const [, sid, hid, tok] = hk;
      if (often('h' + sid + hid, 60000, 30) || often('h' + sid, 60000, 60)) return json({ e: 'often' }, 429);
      const h = await doc(env, `sv/${sid}/hk/${hid}`); if (!h) return json({ e: 'no' }, 404);
      const want = str(h.tk), got = [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc(tok)))].map(b => b.toString(16).padStart(2, '0')).join('');
      if (want.length !== got.length || !crypto.subtle.timingSafeEqual(enc(want), enc(got))) return json({ e: 'no' }, 404);
      const s = await doc(env, 'sv/' + sid), c = str(h.c);
      const ch = s && s.ch && s.ch.mapValue && s.ch.mapValue.fields && s.ch.mapValue.fields[c];
      if (!ch || str(((ch.mapValue || {}).fields || {}).t) !== 't') return json({ e: 'chan' }, 410);
      let b; try { b = JSON.parse((await req.text()).slice(0, 20000)); } catch (e) { return json({ e: 'bad' }, 400); }
      const emb = Array.isArray(b && b.embeds) ? b.embeds.slice(0, 3).map(x => [x && x.title, x && x.description].filter(y => typeof y === 'string' && y).join('\n')).filter(Boolean).join('\n\n') : '';
      const text = [typeof b.content === 'string' ? b.content : typeof b.text === 'string' ? b.text : '', emb].filter(Boolean).join('\n').trim().slice(0, 2000);
      if (!text) return json({ e: 'empty' }, 400);
      const hn = (typeof b.username === 'string' && b.username.trim() ? b.username : typeof b.name === 'string' && b.name.trim() ? b.name : str(h.n)).trim().slice(0, 40) || 'Webhook';
      const at = Date.now(), from = 'hk:' + hid, mid = at.toString(36) + [...crypto.getRandomValues(new Uint8Array(4))].map(x => (x % 36).toString(36)).join('');
      if (!await patch(env, `sv/${sid}/c/${c}/m/${mid}`, { from, at, text, hn })) return json({ e: 'err' }, 500);
      await patch(env, `sv/${sid}/st/${c}`, { at, from, men: [], all: false, rm: [] });
      return new Response(null, { status: 204 });
    }
    const back = url.origin + '/back', fail =() => go(env.SITE + '#vxe=1', 'vxs=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax');
    const idOf = p => [env[p.toUpperCase() + '_ID'], env[p.toUpperCase() + '_SECRET']];
    if (url.pathname === '/login') {
      const p = url.searchParams.get('p'), n = url.searchParams.get('n') || '';
      if (!Object.hasOwn(P, p) || !/^[0-9a-f]{32}$/.test(n) || !idOf(p)[0]) return fail();
      const st = p + '.' + n + '.' + crypto.randomUUID().replace(/-/g, '');
      return go(P[p].auth + '?' + new URLSearchParams({ client_id: idOf(p)[0], redirect_uri: back, response_type: 'code', scope: P[p].scope, state: st }), `vxs=${st}; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Lax`);
    }
    if (url.pathname === '/back') {
      const st = url.searchParams.get('state') || '', code = url.searchParams.get('code'), ck = (req.headers.get('cookie') || '').match(/(?:^|;\s*)vxs=([^;]+)/);
      if (!code || !ck || ck[1] !== st) return fail();
      const [p, n] = st.split('.');
      if (!Object.hasOwn(P, p)) return fail();
      try {
        const [id, secret] = idOf(p);
        const t = await (await fetch(P[p].token, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: id, client_secret: secret, grant_type: 'authorization_code', code, redirect_uri: back }) })).json();
        if (!t.access_token) return fail();
        const r = await fetch(P[p].me, { headers: { authorization: P[p].scheme + ' ' + t.access_token } });
        if (!r.ok) return fail();
        const u = P[p].user(await r.json());
        if (!/^\d+$/.test(String(u.id))) return fail();
        const tok = await customToken(env, p + '-' + u.id, { vxp: p });
        return go(env.SITE + '#' + new URLSearchParams({ vxt: tok, vxn: n, nm: String(u.name || '').slice(0, 40), ph: u.pic }), 'vxs=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax');
      } catch (e) { return fail(); }
    }
    return new Response('Voxelify', { status: 404 });
  },
  /* once a minute: messages sent later, new payments; every half hour also the member counts of public servers */
  async scheduled(ev, env, ctx) {
    if (!env.FB_KEY) return;
    ctx.waitUntil((async () => {
      try { await laterSend(env); } catch (e) {}
      try { await daPoll(env); } catch (e) {}
      try { await svTidy(env, new Date(ev.scheduledTime).getUTCMinutes() % 30 === 0); } catch (e) {}
    })());
  }
};
