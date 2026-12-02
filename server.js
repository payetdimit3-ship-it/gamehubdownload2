'use strict';
/* Zuri Gateway — seva ndogo (Node 18+, hakuna vifurushi vya nje).
   Inaficha API keys zako, inathibitisha watumiaji (Supabase Auth) na kuweka kikomo cha kila siku. */
const http = require('http');
const fs = require('fs');
const { Readable } = require('stream');
const env = process.env;
// Safisha vigezo: ondoa maoni ya " # ...", alama za nukuu na nafasi (makosa ya kawaida wakati wa kubandika kwenye Render)
const CLEAN = /^(SUPABASE_|.+_API_KEY$|.+_URL$|.+_MODEL$|ELEVENLABS_|ALLOWED_ORIGINS$|FREE_|SUPPORT_EMAIL$|PROVIDER_ORDER$|DEV_MODE$|KEEP_AWAKE$|TTS_|GEMINI_)/;
Object.keys(env).forEach(k => { if (CLEAN.test(k)) env[k] = String(env[k]).replace(/\s+#.*$/, '').replace(/^#.*$/, '').trim().replace(/^["'](.*)["']$/, '$1').trim(); });

const PORT = Number(env.PORT) || 8787;
const DAILY = Number(env.FREE_DAILY_LIMIT) || 20;        // ujumbe wa AI kwa siku kwa kila mtumiaji
const STT_DAILY = Number(env.FREE_STT_DAILY_LIMIT) || 60; // maombi ya kusikia sauti kwa siku
const TTS_DAILY = Number(env.FREE_TTS_DAILY_LIMIT) || 250; // sentensi za sauti ya Zuri kwa siku
const pick = names => { for (const n of names) if (env[n]) return env[n]; return ''; };
const SB = pick(['SUPABASE_URL']).replace(/\/$/, '');
const SB_ANON = pick(['SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_ANON_KEY', 'SUPABASE_KEY']);
const SB_SVC = pick(['SUPABASE_SECRET_KEY', 'SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SERVICE_KEY']);
const supaStatus = () => ({ url: !!SB, publishable: !!SB_ANON, secret: !!SB_SVC, dev: DEV, seen: Object.keys(env).filter(k => /supa/i.test(k)).sort() });
const DEV = env.DEV_MODE === '1';
const ORIGINS = (env.ALLOWED_ORIGINS || '*').split(',').map(s => s.trim()).filter(Boolean);

const CATALOG = [
  ['groq', 'https://api.groq.com/openai/v1/chat/completions', 'GROQ', 'llama-3.3-70b-versatile'],
  ['cerebras', 'https://api.cerebras.ai/v1/chat/completions', 'CEREBRAS', 'llama-3.3-70b'],
  ['gemini', 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', 'GEMINI', 'gemini-2.5-flash'],
  ['openrouter', 'https://openrouter.ai/api/v1/chat/completions', 'OPENROUTER', 'openrouter/auto'],
  ['deepseek', 'https://api.deepseek.com/chat/completions', 'DEEPSEEK', 'deepseek-chat'],
  ['openai', 'https://api.openai.com/v1/chat/completions', 'OPENAI', 'gpt-4o-mini'],
  ['mistral', 'https://api.mistral.ai/v1/chat/completions', 'MISTRAL', 'mistral-small-latest'],
  ['nvidia', 'https://integrate.api.nvidia.com/v1/chat/completions', 'NVIDIA', 'meta/llama-3.3-70b-instruct'],
  ['sambanova', 'https://api.sambanova.ai/v1/chat/completions', 'SAMBANOVA', 'Meta-Llama-3.3-70B-Instruct'],
  ['together', 'https://api.together.xyz/v1/chat/completions', 'TOGETHER', 'meta-llama/Llama-3.3-70B-Instruct-Turbo'],
  ['xai', 'https://api.x.ai/v1/chat/completions', 'XAI', 'grok-3-mini']
];
let providers = CATALOG.map(([id, url, P, model]) => ({ id, url: env[P + '_URL'] || url, key: env[P + '_API_KEY'] || '', model: env[P + '_MODEL'] || model })).filter(p => p.key);
if (env.PROVIDER_ORDER) {
  const o = env.PROVIDER_ORDER.split(',').map(s => s.trim());
  providers.sort((a, b) => (o.indexOf(a.id) < 0 ? 99 : o.indexOf(a.id)) - (o.indexOf(b.id) < 0 ? 99 : o.indexOf(b.id)));
}

/* ---------- helpers ---------- */
function cors(req, res) {
  const o = req.headers.origin || '';
  if (ORIGINS.includes('*')) res.setHeader('Access-Control-Allow-Origin', '*');
  else if (ORIGINS.includes(o)) { res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Vary', 'Origin'); }
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
  res.setHeader('Access-Control-Max-Age', '86400');
}
function json(res, code, obj) { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); }
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []; let n = 0;
    req.on('data', c => { n += c.length; if (n > limit) { reject(new Error('too-large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
const hits = new Map();
function limited(ip) {
  const now = Date.now(); const h = hits.get(ip) || { n: 0, t: now };
  if (now - h.t > 60000) { h.n = 0; h.t = now; }
  h.n++; hits.set(ip, h); return h.n > 150;
}
setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (now - v.t > 120000) hits.delete(k); for (const [k, v] of authCache) if (v.exp < now) authCache.delete(k); }, 60000).unref();

/* ---------- auth ---------- */
const authCache = new Map();
async function authUser(req) {
  const m = (req.headers.authorization || '').match(/^Bearer (.+)$/i);
  if (!m) return null; const tok = m[1];
  if (DEV && tok.startsWith('dev-')) return { id: tok, email: tok + '@dev.local' };
  if (!SB || !SB_ANON) return null;
  const c = authCache.get(tok); if (c && c.exp > Date.now()) return c.u;
  try {
    const r = await fetch(SB + '/auth/v1/user', { headers: { apikey: SB_ANON, Authorization: 'Bearer ' + tok } });
    if (!r.ok) return null; const j = await r.json();
    const u = { id: j.id, email: j.email }; authCache.set(tok, { u, exp: Date.now() + 60000 }); return u;
  } catch (_) { return null; }
}

/* ---------- usage (Supabase au kumbukumbu kwa majaribio) ---------- */
const mem = new Map();
const today = () => new Date().toISOString().slice(0, 10);
const useDB = () => !!(SB && SB_SVC) && !DEV;
// Funguo mpya (sb_secret_...) si JWT: zitumwe kwenye 'apikey' pekee. Funguo za zamani (eyJ...) zinahitaji pia Authorization.
const sbH = () => { const h = { apikey: SB_SVC, 'Content-Type': 'application/json' }; if (SB_SVC.startsWith('eyJ')) h.Authorization = 'Bearer ' + SB_SVC; return h; };
async function bump(uid, kind, limit) {
  if (useDB()) {
    const r = await fetch(SB + '/rest/v1/rpc/zuri_bump', { method: 'POST', headers: sbH(), body: JSON.stringify({ p_user: uid, p_day: today(), p_kind: kind, p_limit: limit }) });
    if (!r.ok) throw new Error('usage-store ' + r.status);
    const v = await r.json(); return v === null ? null : Number(v);
  }
  const k = uid + '|' + kind + '|' + today(); const n = mem.get(k) || 0;
  if (n >= limit) return null; mem.set(k, n + 1); return n + 1;
}
async function unbump(uid, kind) {
  try {
    if (useDB()) await fetch(SB + '/rest/v1/rpc/zuri_unbump', { method: 'POST', headers: sbH(), body: JSON.stringify({ p_user: uid, p_day: today(), p_kind: kind }) });
    else { const k = uid + '|' + kind + '|' + today(); mem.set(k, Math.max((mem.get(k) || 1) - 1, 0)); }
  } catch (_) {}
}
async function usageOf(uid) {
  const out = { chat: 0, stt: 0, tts: 0 };
  if (useDB()) {
    try {
      const r = await fetch(`${SB}/rest/v1/zuri_usage?user_id=eq.${encodeURIComponent(uid)}&day=eq.${today()}&select=kind,count`, { headers: sbH() });
      if (r.ok) (await r.json()).forEach(x => { out[x.kind] = x.count; });
    } catch (_) {}
  } else { out.chat = mem.get(uid + '|chat|' + today()) || 0; out.stt = mem.get(uid + '|stt|' + today()) || 0; out.tts = mem.get(uid + '|tts|' + today()) || 0; }
  return out;
}

/* ---------- routes ---------- */
async function chat(req, res, user) {
  let body; try { body = JSON.parse((await readBody(req, 250000)).toString() || '{}'); } catch (_) { return json(res, 400, { error: 'Ombi si sahihi' }); }
  const msgs = (Array.isArray(body.messages) ? body.messages.slice(-30) : [])
    .filter(m => m && ['system', 'user', 'assistant'].includes(m.role) && typeof m.content === 'string')
    .map(m => ({ role: m.role, content: m.content.slice(0, m.role === 'system' ? 16000 : 8000) }));
  if (!msgs.length) return json(res, 400, { error: 'Hakuna ujumbe' });
  if (!providers.length) return json(res, 503, { error: 'Seva haina AI iliyowekwa bado' });
  const n = await bump(user.id, 'chat', DAILY);
  if (n === null) return json(res, 429, { error: 'limit', limit: DAILY, used: DAILY });
  const stream = !!body.stream;
  const max_tokens = Math.min(Math.max(Number(body.max_tokens) || 500, 16), 700);
  const temperature = Math.min(Math.max(Number(body.temperature) || 0.7, 0), 1.2);
  const ac = new AbortController(); res.on('close', () => ac.abort());
  for (const p of providers) {
    try {
      const r = await fetch(p.url, { method: 'POST', signal: ac.signal, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + p.key }, body: JSON.stringify({ model: p.model, messages: msgs, temperature, max_tokens, stream }) });
      if (!r.ok) { await r.text().catch(() => {}); continue; }
      if (stream) {
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'X-Zuri-Provider': p.id, 'Access-Control-Expose-Headers': 'X-Zuri-Provider' });
        Readable.fromWeb(r.body).on('error', () => res.end()).pipe(res); return;
      }
      const j = await r.json(); j.zuri_provider = p.id; return json(res, 200, j);
    } catch (e) { if (ac.signal.aborted) return; }
  }
  await unbump(user.id, 'chat');
  json(res, 502, { error: 'AI zote zimeshindwa kwa sasa. Jaribu tena baadae.' });
}
async function stt(req, res, user) {
  const g = providers.find(p => p.id === 'groq'); const key = (g && g.key) || env.GROQ_API_KEY;
  if (!key) return json(res, 503, { error: 'Kusikia hakujawekwa kwenye seva' });
  let buf; try { buf = await readBody(req, 3 * 1024 * 1024); } catch (_) { return json(res, 413, { error: 'Sauti ni ndefu mno' }); }
  if (buf.length < 2000) return json(res, 400, { error: 'Sauti fupi mno' });
  const n = await bump(user.id, 'stt', STT_DAILY);
  if (n === null) return json(res, 429, { error: 'limit', limit: STT_DAILY });
  const fd = new FormData(); fd.append('file', new Blob([buf], { type: 'audio/wav' }), 'a.wav');
  fd.append('model', env.STT_MODEL || 'whisper-large-v3-turbo'); fd.append('language', 'sw');
  try {
    const r = await fetch(env.GROQ_STT_URL || 'https://api.groq.com/openai/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: 'Bearer ' + key }, body: fd });
    if (!r.ok) throw new Error('stt ' + r.status);
    const j = await r.json(); json(res, 200, { text: (j.text || '').trim() });
  } catch (_) { await unbump(user.id, 'stt'); json(res, 502, { error: 'Kusikia kumeshindwa' }); }
}
function wavFromPcm(pcm, rate) {
  const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40); return Buffer.concat([h, pcm]);
}
async function tts(req, res, user) {
  let b; try { b = JSON.parse((await readBody(req, 20000)).toString() || '{}'); } catch (_) { return json(res, 400, { error: 'Ombi si sahihi' }); }
  const text = String(b.text || '').trim().slice(0, 500); if (!text) return json(res, 400, { error: 'Hakuna maandishi' });
  const oa = env.OPENAI_API_KEY, gm = env.GEMINI_API_KEY, el = env.ELEVENLABS_API_KEY, elv = env.ELEVENLABS_VOICE_ID;
  if (!oa && !gm && !(el && elv)) return json(res, 503, { error: 'Sauti haijawekwa kwenye seva' });
  const n = await bump(user.id, 'tts', TTS_DAILY); if (n === null) return json(res, 429, { error: 'limit', limit: TTS_DAILY });
  try {
    if (el && elv) {
      const r = await fetch((env.ELEVENLABS_URL || 'https://api.elevenlabs.io/v1/text-to-speech/') + encodeURIComponent(elv), { method: 'POST', headers: { 'Content-Type': 'application/json', 'xi-api-key': el }, body: JSON.stringify({ text, model_id: env.ELEVENLABS_MODEL || 'eleven_multilingual_v2', voice_settings: { stability: 0.45, similarity_boost: 0.82 } }) });
      if (r.ok) { const buf = Buffer.from(await r.arrayBuffer()); res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' }); return res.end(buf); }
    }
    if (oa) {
      const r = await fetch(env.OPENAI_TTS_URL || 'https://api.openai.com/v1/audio/speech', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + oa }, body: JSON.stringify({ model: env.TTS_MODEL || 'tts-1', voice: env.TTS_VOICE || 'nova', input: text }) });
      if (r.ok) { const buf = Buffer.from(await r.arrayBuffer()); res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' }); return res.end(buf); }
    }
    if (gm) {
      const r = await fetch((env.GEMINI_TTS_URL || 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent') + '?key=' + encodeURIComponent(gm), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: env.GEMINI_VOICE || 'Aoede' } } } } }) });
      if (r.ok) { const j = await r.json(); const d = j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts && j.candidates[0].content.parts[0] && j.candidates[0].content.parts[0].inlineData; if (d && d.data) { res.writeHead(200, { 'Content-Type': 'audio/wav', 'Cache-Control': 'no-store' }); return res.end(wavFromPcm(Buffer.from(d.data, 'base64'), 24000)); } }
    }
  } catch (_) {}
  await unbump(user.id, 'tts'); json(res, 502, { error: 'Sauti imeshindwa kwa sasa' });
}
async function report(req, res, user) {
  let b; try { b = JSON.parse((await readBody(req, 20000)).toString() || '{}'); } catch (_) { return json(res, 400, { error: 'Ombi si sahihi' }); }
  const rec = { at: new Date().toISOString(), user: user ? user.id : null, reason: String(b.reason || '').slice(0, 80), text: String(b.text || '').slice(0, 4000) };
  console.log('[REPORT]', JSON.stringify(rec));
  try {
    if (useDB()) await fetch(SB + '/rest/v1/zuri_reports', { method: 'POST', headers: { ...sbH(), Prefer: 'return=minimal' }, body: JSON.stringify({ user_id: rec.user, reason: rec.reason, text: rec.text }) });
    else fs.appendFileSync(env.REPORT_FILE || 'reports.jsonl', JSON.stringify(rec) + '\n');
  } catch (_) {}
  json(res, 200, { ok: true });
}
async function deleteAccount(req, res, user) {
  try {
    if (useDB()) {
      await fetch(`${SB}/rest/v1/zuri_usage?user_id=eq.${encodeURIComponent(user.id)}`, { method: 'DELETE', headers: sbH() });
      const r = await fetch(`${SB}/auth/v1/admin/users/${encodeURIComponent(user.id)}`, { method: 'DELETE', headers: sbH() });
      if (!r.ok) throw new Error('delete ' + r.status);
    } else for (const k of [...mem.keys()]) if (k.startsWith(user.id + '|')) mem.delete(k);
    authCache.clear(); json(res, 200, { ok: true });
  } catch (_) { json(res, 500, { error: 'Imeshindwa kufuta akaunti. Wasiliana nasi.' }); }
}

let checkCache = { at: 0, v: null };
async function selfCheck() {
  if (checkCache.v && Date.now() - checkCache.at < 30000) return checkCache.v;
  const out = { supabase: 'ok', schema: 'ok' };
  if (!SB || !SB_ANON || !SB_SVC) { out.supabase = 'haijawekwa (SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY)'; out.schema = 'haijakaguliwa'; }
  else {
    try { const r = await fetch(SB + '/auth/v1/settings', { headers: { apikey: SB_ANON } }); if (!r.ok) out.supabase = 'imekataa (angalia SUPABASE_URL na publishable key) [' + r.status + ']'; }
    catch (_) { out.supabase = 'haifikiki (angalia SUPABASE_URL)'; }
    try {
      const r = await fetch(SB + '/rest/v1/rpc/zuri_unbump', { method: 'POST', headers: sbH(), body: JSON.stringify({ p_user: '00000000-0000-0000-0000-000000000000', p_day: today(), p_kind: 'chat' }) });
      out.schema = r.ok ? 'ok' : r.status === 404 ? 'schema.sql haijaendeshwa kwenye Supabase' : (r.status === 401 || r.status === 403) ? 'secret key si sahihi' : 'hitilafu [' + r.status + ']';
    } catch (_) { out.schema = 'haikuweza kukaguliwa'; }
  }
  checkCache = { at: Date.now(), v: out }; return out;
}
const server = http.createServer(async (req, res) => {
  cors(req, res);
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if (limited(ip)) return json(res, 429, { error: 'Maombi mengi mno. Subiri dakika moja.' });
  const url = (req.url || '/').split('?')[0];
  try {
    if (url === '/' && req.method === 'GET') {
      const esc = t => String(t || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      const row = (ok, t) => `<li>${ok ? '✅' : '⚠️'} ${t}</li>`;
      const html = `<!doctype html><html lang="sw"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Zuri Gateway</title><style>body{font-family:system-ui,sans-serif;background:#05060f;color:#e2e8f0;max-width:560px;margin:0 auto;padding:28px 18px;line-height:1.6}h1{font-size:1.4rem}code{background:#14183f;padding:2px 6px;border-radius:6px}a{color:#fb7aa8}li{margin:6px 0}.box{background:#101435;border:1px solid #2a2f6b;border-radius:14px;padding:14px 16px;margin:14px 0}</style></head><body>
<h1>✅ Zuri Gateway iko hewani</h1>
<div class="box"><b>Hii ni seva (API) ya Zuri, si tovuti.</b><br>Huwezi kuona kurasa za app hapa. Tovuti ya Zuri iko mahali ulipoiweka (mfano Vercel), na inaongea na seva hii kwa nyuma.</div>
<ul>${row(providers.length > 0, 'AI zilizowekwa: ' + providers.length)}${row(useDB(), useDB() ? 'Supabase imewekwa' : 'Supabase haijakamilika:')}${useDB() ? '' : (() => { const q = supaStatus(); return '<ul>' + row(q.url, 'SUPABASE_URL ' + (q.url ? 'ipo' : 'HAIPO')) + row(q.publishable, 'SUPABASE_PUBLISHABLE_KEY ' + (q.publishable ? 'ipo' : 'HAIPO')) + row(q.secret, 'SUPABASE_SECRET_KEY ' + (q.secret ? 'ipo' : 'HAIPO')) + (q.dev ? row(false, 'DEV_MODE imewashwa: iondoe kwenye Render (inazima Supabase)') : '') + '</ul>' + (q.seen.length ? '<p style="font-size:.85rem;color:#94a3b8">Majina ya Supabase niliyoyaona kwenye Render: ' + q.seen.map(esc).join(', ') + '. Hakikisha yanalingana kabisa na yaliyo juu (herufi kubwa, bila nafasi).</p>' : '<p style="font-size:.85rem;color:#94a3b8">Sijaona kigezo chochote chenye jina la Supabase kwenye Render.</p>'); })()}${row(!ORIGINS.includes('*'), ORIGINS.includes('*') ? 'ALLOWED_ORIGINS ni * (weka anwani ya tovuti yako)' : 'ALLOWED_ORIGINS imewekwa')}</ul>
<p>Ukaguzi kamili: <a href="/health?deep=1">/health?deep=1</a></p>${env.SUPPORT_EMAIL ? '<p>Msaada: ' + esc(env.SUPPORT_EMAIL) + '</p>' : ''}</body></html>`;
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(html);
    }
    if (url === '/health') {
      const h = { ok: true, ai: providers.length, stt: !!(providers.find(p => p.id === 'groq') || env.GROQ_API_KEY), tts: !!(env.OPENAI_API_KEY || env.GEMINI_API_KEY || (env.ELEVENLABS_API_KEY && env.ELEVENLABS_VOICE_ID)), db: useDB(), supa: (({ url, publishable, secret }) => ({ url, publishable, secret }))(supaStatus()), dev: DEV, origins: ORIGINS.includes('*') ? 'wazi (*)' : 'imezuiwa', limits: { chat: DAILY, stt: STT_DAILY, tts: TTS_DAILY }, version: 'v12' };
      if ((req.url || '').includes('deep=1')) Object.assign(h, await selfCheck());
      return json(res, 200, h);
    }
    if (url === '/api/report' && req.method === 'POST') return report(req, res, await authUser(req));
    if (url.startsWith('/api/')) {
      const user = await authUser(req);
      if (!user) return json(res, 401, { error: 'Ingia kwenye akaunti kwanza' });
      if (url === '/api/chat' && req.method === 'POST') return chat(req, res, user);
      if (url === '/api/stt' && req.method === 'POST') return stt(req, res, user);
      if (url === '/api/tts' && req.method === 'POST') return tts(req, res, user);
      if (url === '/api/usage' && req.method === 'GET') { const u = await usageOf(user.id); return json(res, 200, { day: today(), email: user.email, chat: { used: u.chat, limit: DAILY }, stt: { used: u.stt, limit: STT_DAILY }, tts: { used: u.tts, limit: TTS_DAILY } }); }
      if (url === '/api/account' && req.method === 'DELETE') return deleteAccount(req, res, user);
    }
    json(res, 404, { error: 'Haipo' });
  } catch (e) { json(res, 500, { error: 'Hitilafu ya seva' }); }
});
server.listen(PORT, async () => {
  console.log(`Zuri Gateway iko hewani kwenye port ${PORT} • AI: ${providers.map(p => p.id).join(', ') || 'hakuna'} • DB: ${useDB() ? 'Supabase' : 'kumbukumbu (majaribio)'}`);
  const warn = [];
  if (!providers.length) warn.push('Hakuna API key ya AI. Weka angalau GROQ_API_KEY.');
  if (!useDB()) warn.push('Supabase haijaunganishwa: watumiaji hawawezi kuingia. Weka SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY.');
  if (ORIGINS.includes('*') && !DEV) warn.push('ALLOWED_ORIGINS ni * (wazi kwa kila tovuti). Weka anwani ya tovuti yako.');
  if (DEV && env.RENDER) warn.push('DEV_MODE imewashwa kwenye Render. Iondoe!');
  warn.forEach(w => console.warn('ONYO:', w));
  if (useDB()) { const c = await selfCheck(); console.log('Supabase:', c.supabase, '| schema:', c.schema); }
});
if (env.KEEP_AWAKE === '1' && env.RENDER_EXTERNAL_URL) setInterval(() => fetch(env.RENDER_EXTERNAL_URL + '/health').catch(() => {}), 10 * 60 * 1000).unref();
process.on('SIGTERM', () => { server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 5000).unref(); });
