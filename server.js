'use strict';
/* Zuri Gateway — seva ndogo (Node 18+, hakuna vifurushi vya nje).
   Inaficha API keys zako, inathibitisha watumiaji (Supabase Auth) na kuweka kikomo cha kila siku. */

const http = require('http');
const fs = require('fs');
const { Readable } = require('stream');

const env = process.env;

function numEnv(val, fallback) {
  if (val === undefined || val === null || String(val).trim() === '') return fallback;
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

const PORT = numEnv(env.PORT, 8787) || 8787;
const DAILY = numEnv(env.FREE_DAILY_LIMIT, 20);           // ujumbe wa AI kwa siku kwa kila mtumiaji
const STT_DAILY = numEnv(env.FREE_STT_DAILY_LIMIT, 60);   // maombi ya kusikia sauti kwa siku
const TTS_DAILY = numEnv(env.FREE_TTS_DAILY_LIMIT, 250);  // sentensi za sauti ya Zuri kwa siku

const SUPPORT_EMAIL = (env.SUPPORT_EMAIL || 'payetdimit3@gmail.com').trim();
const DEFAULT_ORIGINS = 'https://gamehubdownload2.vercel.app,*';

const SB = (env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const SB_ANON = (env.SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY || '').trim();
const SB_SVC = (env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_KEY || '').trim();
const DEV = env.DEV_MODE === '1';

const ORIGINS = (env.ALLOWED_ORIGINS || DEFAULT_ORIGINS)
  .split(',')
  .map(s => s.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const CATALOG = [
  ['groq', 'https://api.groq.com/openai/v1/chat/completions', 'GROQ', 'llama-3.3-70b-versatile'],
  ['cerebras', 'https://api.cerebras.ai/v1/chat/completions', 'CEREBRAS', 'llama-3.3-70b'],
  ['gemini', 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', 'GEMINI', 'gemini-2.5-flash'],
  ['openrouter', 'https://openrouter.ai/api/v1/chat/completions', 'OPENROUTER', 'openrouter/auto'],
  ['deepseek', 'https://api.deepseek.com/chat/completions', 'DEEPSEEK', 'deepseek-chat'],
  ['openai', 'https://api.openai.com/v1/chat/completions', 'OPENAI', 'gpt-4o-mini']
];

let providers = CATALOG
  .map(([id, defaultUrl, prefix, defaultModel]) => ({
    id,
    url: (env[`${prefix}_URL`] || defaultUrl).trim(),
    key: (env[`${prefix}_API_KEY`] || '').trim(),
    model: (env[`${prefix}_MODEL`] || defaultModel).trim()
  }))
  .filter(p => Boolean(p.key));

if (env.PROVIDER_ORDER) {
  const order = env.PROVIDER_ORDER.split(',').map(s => s.trim()).filter(Boolean);
  const rank = id => {
    const idx = order.indexOf(id);
    return idx === -1 ? Number.MAX_SAFE_INTEGER : idx;
  };
  providers.sort((a, b) => rank(a.id) - rank(b.id));
}

/* ---------- helpers ---------- */
function cors(req, res) {
  const origin = (req.headers.origin || '').trim().replace(/\/+$/, '');
  if (ORIGINS.includes('*')) {
    res.setHeader('Access-Control-Allow-Origin', '*');
  } else if (origin && ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Max-Age', '86400');
}

function json(res, code, obj) {
  if (res.headersSent) return;
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let settled = false;

    const fail = err => {
      if (!settled) {
        settled = true;
        reject(err);
      }
    };

    req.on('data', chunk => {
      if (settled) return;
      total += chunk.length;
      if (total > limit) {
        req.destroy();
        fail(new Error('too-large'));
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (!settled) {
        settled = true;
        resolve(Buffer.concat(chunks));
      }
    });

    req.on('error', fail);
  });
}

const hits = new Map();
const authCache = new Map();

function limited(ip) {
  const now = Date.now();
  const h = hits.get(ip) || { n: 0, t: now };
  if (now - h.t > 60_000) {
    h.n = 0;
    h.t = now;
  }
  h.n += 1;
  hits.set(ip, h);
  return h.n > 150;
}

setInterval(() => {
  const now = Date.now();
  for (const [k, v] of hits) {
    if (now - v.t > 120_000) hits.delete(k);
  }
  for (const [k, v] of authCache) {
    if (v.exp <= now) authCache.delete(k);
  }
}, 60_000).unref();

/* ---------- auth ---------- */
async function authUser(req) {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;

  const token = match[1].trim();
  if (!token) return null;

  if (DEV && token.startsWith('dev-')) {
    return { id: token, email: `${token}@dev.local` };
  }
  if (!SB || !SB_ANON) return null;

  const cached = authCache.get(token);
  if (cached && cached.exp > Date.now()) {
    return cached.user;
  }

  try {
    const res = await fetch(`${SB}/auth/v1/user`, {
      headers: {
        apikey: SB_ANON,
        Authorization: `Bearer ${token}`
      }
    });
    if (!res.ok) return null;

    const data = await res.json();
    if (!data || !data.id) return null;

    const user = { id: data.id, email: data.email || null };
    authCache.set(token, { user, exp: Date.now() + 60_000 });
    return user;
  } catch (_) {
    return null;
  }
}

/* ---------- usage (Supabase au kumbukumbu kwa majaribio) ---------- */
const mem = new Map();
const today = () => new Date().toISOString().slice(0, 10);
const useDB = () => Boolean(SB && SB_SVC) && !DEV;

// Funguo mpya (sb_secret_...) si JWT: zitumwe kwenye 'apikey' pekee. Funguo za zamani (eyJ...) zinahitaji pia Authorization.
function sbHeaders(extra = {}) {
  const h = {
    apikey: SB_SVC,
    'Content-Type': 'application/json',
    ...extra
  };
  if (SB_SVC.startsWith('eyJ')) {
    h.Authorization = `Bearer ${SB_SVC}`;
  }
  return h;
}

async function bump(uid, kind, limit) {
  if (limit <= 0) return null;

  if (useDB()) {
    const r = await fetch(`${SB}/rest/v1/rpc/zuri_bump`, {
      method: 'POST',
      headers: sbHeaders(),
      body: JSON.stringify({
        p_user: uid,
        p_day: today(),
        p_kind: kind,
        p_limit: limit
      })
    });
    if (!r.ok) throw new Error(`usage-store ${r.status}`);
    const v = await r.json();
    return v === null || v === undefined ? null : Number(v);
  }

  const key = `${uid}|${kind}|${today()}`;
  const current = mem.get(key) || 0;
  if (current >= limit) return null;
  const next = current + 1;
  mem.set(key, next);
  return next;
}

async function unbump(uid, kind) {
  try {
    if (useDB()) {
      await fetch(`${SB}/rest/v1/rpc/zuri_unbump`, {
        method: 'POST',
        headers: sbHeaders(),
        body: JSON.stringify({
          p_user: uid,
          p_day: today(),
          p_kind: kind
        })
      });
    } else {
      const key = `${uid}|${kind}|${today()}`;
      mem.set(key, Math.max((mem.get(key) || 1) - 1, 0));
    }
  } catch (_) {}
}

async function usageOf(uid) {
  const out = { chat: 0, stt: 0, tts: 0 };
  const day = today();

  if (useDB()) {
    try {
      const r = await fetch(
        `${SB}/rest/v1/zuri_usage?user_id=eq.${encodeURIComponent(uid)}&day=eq.${encodeURIComponent(day)}&select=kind,count`,
        { headers: sbHeaders() }
      );
      if (r.ok) {
        const rows = await r.json();
        if (Array.isArray(rows)) {
          for (const row of rows) {
            if (row && row.kind in out) {
              out[row.kind] = Number(row.count) || 0;
            }
          }
        }
      }
    } catch (_) {}
  } else {
    out.chat = mem.get(`${uid}|chat|${day}`) || 0;
    out.stt = mem.get(`${uid}|stt|${day}`) || 0;
    out.tts = mem.get(`${uid}|tts|${day}`) || 0;
  }

  return out;
}

/* ---------- routes ---------- */
async function chat(req, res, user) {
  let body;
  try {
    body = JSON.parse((await readBody(req, 250_000)).toString('utf8') || '{}');
  } catch (_) {
    return json(res, 400, { error: 'Ombi si sahihi' });
  }

  const msgs = (Array.isArray(body.messages) ? body.messages.slice(-30) : [])
    .filter(m => m && ['system', 'user', 'assistant'].includes(m.role) && typeof m.content === 'string')
    .map(m => ({
      role: m.role,
      content: m.content.slice(0, m.role === 'system' ? 16_000 : 8_000)
    }));

  if (!msgs.length) return json(res, 400, { error: 'Hakuna ujumbe' });
  if (!providers.length) return json(res, 503, { error: 'Seva haina AI iliyowekwa bado' });

  const count = await bump(user.id, 'chat', DAILY);
  if (count === null) return json(res, 429, { error: 'limit', limit: DAILY, used: DAILY });

  const stream = Boolean(body.stream);
  const rawMax = Number(body.max_tokens);
  const max_tokens = Math.min(Math.max(Number.isFinite(rawMax) ? rawMax : 500, 16), 700);
  const rawTemp = Number(body.temperature);
  const temperature = Math.min(Math.max(Number.isFinite(rawTemp) ? rawTemp : 0.7, 0), 1.2);

  const ac = new AbortController();
  res.on('close', () => ac.abort());

  for (const p of providers) {
    try {
      const r = await fetch(p.url, {
        method: 'POST',
        signal: ac.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${p.key}`
        },
        body: JSON.stringify({
          model: p.model,
          messages: msgs,
          temperature,
          max_tokens,
          stream
        })
      });

      if (!r.ok) {
        await r.text().catch(() => {});
        continue;
      }

      if (stream && r.body) {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache',
          'X-Zuri-Provider': p.id,
          'Access-Control-Expose-Headers': 'X-Zuri-Provider'
        });
        Readable.fromWeb(r.body)
          .on('error', () => {
            if (!res.writableEnded) res.end();
          })
          .pipe(res);
        return;
      }

      const j = await r.json();
      j.zuri_provider = p.id;
      return json(res, 200, j);
    } catch (_) {
      if (ac.signal.aborted) return;
    }
  }

  await unbump(user.id, 'chat');
  return json(res, 502, { error: 'AI zote zimeshindwa kwa sasa. Jaribu tena baadae.' });
}

async function stt(req, res, user) {
  const groq = providers.find(p => p.id === 'groq');
  const key = ((groq && groq.key) || env.GROQ_API_KEY || '').trim();
  if (!key) return json(res, 503, { error: 'Kusikia hakujawekwa kwenye seva' });

  let buf;
  try {
    buf = await readBody(req, 3 * 1024 * 1024);
  } catch (_) {
    return json(res, 413, { error: 'Sauti ni ndefu mno' });
  }
  if (buf.length < 2000) return json(res, 400, { error: 'Sauti fupi mno' });

  const count = await bump(user.id, 'stt', STT_DAILY);
  if (count === null) return json(res, 429, { error: 'limit', limit: STT_DAILY });

  const fd = new FormData();
  fd.append('file', new Blob([buf], { type: 'audio/wav' }), 'a.wav');
  fd.append('model', (env.STT_MODEL || 'whisper-large-v3-turbo').trim());
  fd.append('language', (env.STT_LANGUAGE || 'sw').trim());

  try {
    const r = await fetch((env.GROQ_STT_URL || 'https://api.groq.com/openai/v1/audio/transcriptions').trim(), {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}` },
      body: fd
    });
    if (!r.ok) throw new Error(`stt ${r.status}`);
    const j = await r.json();
    return json(res, 200, { text: String(j.text || '').trim() });
  } catch (_) {
    await unbump(user.id, 'stt');
    return json(res, 502, { error: 'Kusikia kumeshindwa' });
  }
}

function wavFromPcm(pcm, rate) {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + pcm.length, 4);
  h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

async function tts(req, res, user) {
  let b;
  try {
    b = JSON.parse((await readBody(req, 20_000)).toString('utf8') || '{}');
  } catch (_) {
    return json(res, 400, { error: 'Ombi si sahihi' });
  }

  const text = String(b.text || '').trim().slice(0, 500);
  if (!text) return json(res, 400, { error: 'Hakuna maandishi' });

  const oa = (env.OPENAI_API_KEY || '').trim();
  const gm = (env.GEMINI_API_KEY || '').trim();
  if (!oa && !gm) return json(res, 503, { error: 'Sauti haijawekwa kwenye seva' });

  const count = await bump(user.id, 'tts', TTS_DAILY);
  if (count === null) return json(res, 429, { error: 'limit', limit: TTS_DAILY });

  try {
    if (oa) {
      const r = await fetch((env.OPENAI_TTS_URL || 'https://api.openai.com/v1/audio/speech').trim(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${oa}`
        },
        body: JSON.stringify({
          model: (env.TTS_MODEL || 'tts-1').trim(),
          voice: (env.TTS_VOICE || 'nova').trim(),
          input: text
        })
      });
      if (r.ok) {
        const buf = Buffer.from(await r.arrayBuffer());
        res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' });
        return res.end(buf);
      }
    }

    if (gm) {
      const baseUrl = (env.GEMINI_TTS_URL || 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent').trim();
      const r = await fetch(`${baseUrl}?key=${encodeURIComponent(gm)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: (env.GEMINI_VOICE || 'Aoede').trim()
                }
              }
            }
          }
        })
      });
      if (r.ok) {
        const j = await r.json();
        const inlineData = j?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
        if (inlineData && inlineData.data) {
          res.writeHead(200, { 'Content-Type': 'audio/wav', 'Cache-Control': 'no-store' });
          return res.end(wavFromPcm(Buffer.from(inlineData.data, 'base64'), 24000));
        }
      }
    }
  } catch (_) {}

  await unbump(user.id, 'tts');
  return json(res, 502, { error: 'Sauti imeshindwa kwa sasa' });
}

async function report(req, res, user) {
  let b;
  try {
    b = JSON.parse((await readBody(req, 20_000)).toString('utf8') || '{}');
  } catch (_) {
    return json(res, 400, { error: 'Ombi si sahihi' });
  }

  const rec = {
    at: new Date().toISOString(),
    user: user ? user.id : null,
    support_email: SUPPORT_EMAIL,
    reason: String(b.reason || '').slice(0, 80),
    text: String(b.text || '').slice(0, 4000)
  };

  console.log('[REPORT]', JSON.stringify(rec));

  try {
    if (useDB()) {
      await fetch(`${SB}/rest/v1/zuri_reports`, {
        method: 'POST',
        headers: sbHeaders({ Prefer: 'return=minimal' }),
        body: JSON.stringify({
          user_id: rec.user,
          reason: rec.reason,
          text: rec.text
        })
      });
    } else {
      fs.appendFileSync(env.REPORT_FILE || 'reports.jsonl', `${JSON.stringify(rec)}\n`, 'utf8');
    }
  } catch (_) {}

  return json(res, 200, { ok: true, support_email: SUPPORT_EMAIL });
}

async function deleteAccount(req, res, user) {
  try {
    if (useDB()) {
      await fetch(`${SB}/rest/v1/zuri_usage?user_id=eq.${encodeURIComponent(user.id)}`, {
        method: 'DELETE',
        headers: sbHeaders()
      });
      const r = await fetch(`${SB}/auth/v1/admin/users/${encodeURIComponent(user.id)}`, {
        method: 'DELETE',
        headers: sbHeaders()
      });
      if (!r.ok) throw new Error(`delete ${r.status}`);
    } else {
      for (const k of [...mem.keys()]) {
        if (k.startsWith(`${user.id}|`)) mem.delete(k);
      }
    }

    for (const [token, entry] of authCache.entries()) {
      if (entry?.user?.id === user.id) {
        authCache.delete(token);
      }
    }

    return json(res, 200, { ok: true });
  } catch (_) {
    return json(res, 500, { error: `Imeshindwa kufuta akaunti. Wasiliana nasi kupitia ${SUPPORT_EMAIL}.` });
  }
}

http.createServer(async (req, res) => {
  cors(req, res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  const forwardedFor = String(req.headers['x-forwarded-for'] || '');
  const ip = (forwardedFor.split(',')[0] || req.socket.remoteAddress || 'unknown').trim();
  if (limited(ip)) {
    return json(res, 429, { error: 'Maombi mengi mno. Subiri dakika moja.' });
  }

  const url = (req.url || '/').split('?')[0];

  try {
    if (url === '/' && req.method === 'GET') {
      return json(res, 200, {
        service: 'Zuri Gateway',
        status: 'running',
        support_email: SUPPORT_EMAIL,
        supabase_configured: Boolean(SB && SB_ANON && SB_SVC),
        health: '/health'
      });
    }

    if (url === '/health' && req.method === 'GET') {
      return json(res, 200, {
        ok: true,
        providers: providers.map(p => p.id),
        db: useDB(),
        supabase_configured: Boolean(SB && SB_ANON && SB_SVC),
        support_email: SUPPORT_EMAIL,
        dev: DEV
      });
    }

    if (url === '/api/report' && req.method === 'POST') {
      return report(req, res, await authUser(req));
    }

    if (url.startsWith('/api/')) {
      const user = await authUser(req);
      if (!user) {
        return json(res, 401, { error: 'Ingia kwenye akaunti kwanza' });
      }

      if (url === '/api/chat' && req.method === 'POST') return chat(req, res, user);
      if (url === '/api/stt' && req.method === 'POST') return stt(req, res, user);
      if (url === '/api/tts' && req.method === 'POST') return tts(req, res, user);
      if (url === '/api/usage' && req.method === 'GET') {
        const u = await usageOf(user.id);
        return json(res, 200, {
          day: today(),
          email: user.email,
          support_email: SUPPORT_EMAIL,
          chat: { used: u.chat, limit: DAILY },
          stt: { used: u.stt, limit: STT_DAILY },
          tts: { used: u.tts, limit: TTS_DAILY }
        });
      }
      if (url === '/api/account' && req.method === 'DELETE') {
        return deleteAccount(req, res, user);
      }
    }

    return json(res, 404, { error: 'Haipo' });
  } catch (err) {
    console.error('[SERVER_ERROR]', err && err.message ? err.message : err);
    return json(res, 500, { error: 'Hitilafu ya seva' });
  }
}).listen(PORT, () => {
  console.log(
    `Zuri Gateway iko hewani kwenye port ${PORT} • Support: ${SUPPORT_EMAIL} • AI: ${providers.map(p => p.id).join(', ') || 'hakuna'} • DB: ${useDB() ? 'Supabase' : 'kumbukumbu (majaribio)'}`
  );
});
