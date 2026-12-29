// Nightreel backend (Cloudflare Worker): accounts, sync, admin, site settings and Group Pick rooms.
// The rest of the site is served as plain files; only /api/* and /account reach this code.
import { DurableObject } from 'cloudflare:workers';

const DAY = 864e5, SESSION = 30 * DAY, MAX_STATE = 900 * 1024;
const CODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const HEAD = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'content-security-policy': "default-src 'none'; frame-ancestors 'none'" };
class Err extends Error { constructor(status, code, message) { super(message); this.status = status; this.code = code; } }
const json = (body, status = 200, headers) => { const h = new Headers({ ...HEAD, 'content-type': 'application/json; charset=utf-8' }); for (const [k, v] of headers || []) h.append(k, v); return new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers: h }); };

// ---- crypto ----
const enc = new TextEncoder();
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const rand = (n = 32) => b64(crypto.getRandomValues(new Uint8Array(n)));
const sha = async s => b64(await crypto.subtle.digest('SHA-256', enc.encode(s)));
// Keyed with a secret that lives outside the database, so stolen hashes can't even be guessed at without it.
async function mac(env, label, s) {
  if (!env.AUTH_SECRET || env.AUTH_SECRET.length < 32) throw new Err(503, 'not_configured', 'Accounts are not set up on the server yet.');
  const k = await crypto.subtle.importKey('raw', enc.encode(env.AUTH_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64(await crypto.subtle.sign('HMAC', k, enc.encode(label + '\0' + s)));
}
const same = (a, b) => { const x = enc.encode(a), y = enc.encode(b); return x.length === y.length && crypto.subtle.timingSafeEqual(x, y); };
function newCode() { let s = ''; while (s.length < 20) for (const b of crypto.getRandomValues(new Uint8Array(32))) if (b < 248 && s.length < 20) s += CODE[b % 31]; return s.match(/.{5}/g).join('-'); }
const plainCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 40);

// ---- request checks ----
function ipOf(req) { const ip = req.headers.get('cf-connecting-ip') || 'local'; if (!ip.includes(':')) return ip; // IPv6: one home gets a whole /64
  const [a, b] = ip.split('::'), l = a ? a.split(':') : [], r = b ? b.split(':') : []; return (b === undefined ? l : [...l, ...Array(Math.max(0, 8 - l.length - r.length)).fill('0'), ...r]).slice(0, 4).join(':'); }
async function limit(env, name, id, max, secs) {
  const k = name + ':' + (await sha(id)).slice(0, 22), now = Date.now();
  const r = await env.DB.prepare('INSERT INTO limits(k,n,exp) VALUES(?1,1,?2) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN exp<?3 THEN 1 ELSE n+1 END, exp=CASE WHEN exp<?3 THEN ?2 ELSE exp END RETURNING n').bind(k, now + secs * 1000, now).first();
  if (r.n > max) throw new Err(429, 'over_request_rate_limit', 'Too many attempts. Wait a while and try again.');
}
const forgive = async (env, name, id) => env.DB.prepare('UPDATE limits SET n=n-1 WHERE k=? AND n>0').bind(name + ':' + (await sha(id)).slice(0, 22)).run();
async function body(req, max = 40000) {
  if (+req.headers.get('content-length') > max) throw new Err(413, 'too_large', 'That is too much data.');
  const buf = await req.arrayBuffer(); if (buf.byteLength > max) throw new Err(413, 'too_large', 'That is too much data.');
  try { const j = JSON.parse(new TextDecoder().decode(buf)); if (j && typeof j === 'object' && !Array.isArray(j)) return j; } catch (e) {}
  throw new Err(400, 'bad_request', 'Bad request.');
}
// Another website can't send these: browsers only allow the custom header and JSON body from our own pages.
function ownPage(req, url) { if (req.headers.get('origin') !== url.origin || req.headers.get('x-nr') !== '1' || !/^application\/json/i.test(req.headers.get('content-type') || '')) throw new Err(403, 'forbidden', 'Request blocked.'); }
function email(v) { const e = String(v || '').trim().toLowerCase(); if (e.length > 254 || !/^[^\s@<>"'`\\]+@[^\s@<>"'`\\]+\.[^\s@<>"'`\\]{2,}$/.test(e)) throw new Err(400, 'bad_email', 'That doesn’t look like a real email address.'); return e; }
// The browser sends a slow PBKDF2 stretch of the password (see js/cloud.js), never the password itself.
function key(v) { if (typeof v !== 'string' || !/^[\w-]{43}$/.test(v)) throw new Err(400, 'bad_request', 'Bad request.'); return v; }
const clean = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n);

// ---- sessions ----
const cookie = (name, v, secs) => ['set-cookie', `__Host-${name}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${secs}`];
const readCookie = (req, name) => { const m = (req.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)__Host-' + name + '=([^;]*)')); return m ? m[1] : ''; };
const pub = u => ({ id: u.id, email: u.email, user_metadata: { full_name: u.name, avatar: u.avatar }, app_metadata: { provider: u.provider, providers: [u.provider] } });
async function openSession(env, uid) {
  const t = rand(), now = Date.now();
  await env.DB.batch([env.DB.prepare('INSERT INTO sessions(id,user_id,expires_at) VALUES(?,?,?)').bind(await sha(t), uid, now + SESSION), env.DB.prepare('UPDATE users SET last_sign_in_at=? WHERE id=?').bind(now, uid)]);
  return cookie('nr', t, SESSION / 1000);
}
async function session(req, env) {
  const t = readCookie(req, 'nr'); if (!/^[\w-]{43}$/.test(t)) return null;
  const id = await sha(t), now = Date.now();
  const u = await env.DB.prepare('SELECT u.*, s.expires_at AS exp, (a.user_id IS NOT NULL) AS admin FROM sessions s JOIN users u ON u.id=s.user_id LEFT JOIN admins a ON a.user_id=u.id WHERE s.id=? AND s.expires_at>?').bind(id, now).first();
  return u ? { u, id, token: t } : null;
}
async function need(req, env) { const s = await session(req, env); if (!s) throw new Err(401, 'no_session', 'Please sign in again.'); return s; }
// Admin needs more than the cookie: a one-hour key that only the ad-free /account page gets, after the password is typed again.
// The page keeps it in memory, so a bad ad on a movie page can't use admin even while the admin is signed in.
const adminKey = async (env, s, exp) => exp + '.' + (await mac(env, 'adm:' + s.id, String(exp)));
async function needAdmin(req, env) {
  const s = await need(req, env); if (!s.u.admin) throw new Err(403, 'forbidden', 'Not allowed.');
  const t = req.headers.get('x-nr-admin') || '', exp = +t.split('.')[0];
  if (!(exp > Date.now()) || !same(t, await adminKey(env, s, exp))) throw new Err(403, 'admin_locked', 'Admin is locked. Enter your password again.');
  return s;
}
async function unlock(req, env) {
  const s = await need(req, env), b = await body(req), k = key(b.key); if (!s.u.admin) throw new Err(403, 'forbidden', 'Not allowed.');
  await limit(env, 'adm', s.u.id, 10, 900);
  const p = await env.DB.prepare('SELECT * FROM passwords WHERE user_id=?').bind(s.u.id).first();
  if (!p) throw new Err(400, 'no_password', 'The admin account must be one that signs in with email and password.');
  if (!same(await mac(env, 'pw:' + p.salt, k), p.hash)) throw new Err(400, 'wrong_password', 'That password is wrong.');
  return json({ token: await adminKey(env, s, Date.now() + 36e5) });
}
// A browser that has signed in to this email before gets its own guess allowance, so nobody can lock its owner out.
async function deviceCookie(env, e) { const n = rand(16); return cookie('nr_dv', n + '.' + (await mac(env, 'dev:' + e, n)), 365 * 86400); }
async function knownDevice(req, env, e) { const [n, m] = readCookie(req, 'nr_dv').split('.'); return n && m && same(m, await mac(env, 'dev:' + e, n)) ? n : ''; }

// ---- email + password ----
async function signup(req, env) {
  const b = await body(req), e = email(b.email), k = key(b.key), ip = ipOf(req);
  await limit(env, 'up', ip, 8, 3600);
  const id = crypto.randomUUID(), salt = rand(16), code = newCode(), now = Date.now();
  const hash = await mac(env, 'pw:' + salt, k), rec = await mac(env, 'rec:' + e, plainCode(code));
  try {
    await env.DB.batch([
      env.DB.prepare("INSERT INTO users(id,email,name,provider,created_at,last_sign_in_at) VALUES(?,?,?,'email',?,?)").bind(id, e, clean(b.name, 40) || 'Me', now, now),
      env.DB.prepare('INSERT INTO passwords(email,user_id,salt,hash,recovery) VALUES(?,?,?,?,?)').bind(e, id, salt, hash, rec)]);
  } catch (x) { if (/UNIQUE/i.test(x.message)) throw new Err(409, 'user_exists', 'User already registered'); throw x; }
  const c = await openSession(env, id), u = await env.DB.prepare('SELECT * FROM users WHERE id=?').bind(id).first();
  return json({ user: pub(u), recovery: code }, 200, [c, await deviceCookie(env, e)]);
}
async function login(req, env) {
  const b = await body(req), e = email(b.email), k = key(b.key), ip = ipOf(req);
  const dev = await knownDevice(req, env, e);
  await limit(env, 'in-ip', ip, 60, 900);
  if (dev) await limit(env, 'in-dv', dev, 10, 900); else { await limit(env, 'in', ip + '|' + e, 10, 900); await limit(env, 'in-em', e, 100, 3600); }
  const p = await env.DB.prepare('SELECT * FROM passwords WHERE email=?').bind(e).first();
  const h = await mac(env, 'pw:' + (p ? p.salt : 'none'), k); // same work and same answer whether or not the email exists
  if (!same(h, p ? p.hash : rand()) || !p) throw new Err(400, 'invalid_credentials', 'Invalid login credentials');
  const c = await openSession(env, p.user_id), u = await env.DB.prepare('SELECT * FROM users WHERE id=?').bind(p.user_id).first();
  if (!dev) await forgive(env, 'in-em', e); // only wrong guesses count against an email
  return json({ user: pub(u) }, 200, [c, await deviceCookie(env, e)]);
}
async function setPassword(env, e, uid, k, keep) { // new password: new salt, new recovery code, every other device signed out
  const salt = rand(16), code = newCode(), hash = await mac(env, 'pw:' + salt, k), rec = await mac(env, 'rec:' + e, plainCode(code));
  await env.DB.batch([env.DB.prepare('UPDATE passwords SET salt=?,hash=?,recovery=? WHERE user_id=?').bind(salt, hash, rec, uid), env.DB.prepare('DELETE FROM sessions WHERE user_id=? AND id<>?').bind(uid, keep || '')]);
  return code;
}
async function recover(req, env) {
  const b = await body(req), e = email(b.email), k = key(b.key), ip = ipOf(req);
  await limit(env, 'rec-ip', ip, 10, 3600); // no per-email limit: the code is far too long to guess, and this must always be a way back in
  const p = await env.DB.prepare('SELECT * FROM passwords WHERE email=?').bind(e).first(), h = await mac(env, 'rec:' + e, plainCode(b.code));
  if (!same(h, p ? p.recovery : rand()) || !p) throw new Err(400, 'bad_recovery', 'That email and recovery code don’t match.');
  const code = await setPassword(env, e, p.user_id, k), c = await openSession(env, p.user_id), u = await env.DB.prepare('SELECT * FROM users WHERE id=?').bind(p.user_id).first();
  return json({ user: pub(u), recovery: code }, 200, [c, await deviceCookie(env, e)]);
}
async function password(req, env) {
  const s = await need(req, env), b = await body(req), k = key(b.key), old = key(b.old);
  await limit(env, 'pw', s.u.id, 10, 3600);
  const p = await env.DB.prepare('SELECT * FROM passwords WHERE user_id=?').bind(s.u.id).first();
  if (!p) throw new Err(400, 'no_password', 'You sign in with Google or Discord, so there is no password to change.');
  if (!same(await mac(env, 'pw:' + p.salt, old), p.hash)) throw new Err(400, 'wrong_password', 'Your current password is wrong.');
  return json({ recovery: await setPassword(env, p.email, s.u.id, k, s.id) });
}

// ---- Google and Discord ----
const PROV = {
  google: { auth: 'https://accounts.google.com/o/oauth2/v2/auth', token: 'https://oauth2.googleapis.com/token', me: 'https://openidconnect.googleapis.com/v1/userinfo', scope: 'openid email profile', extra: { prompt: 'select_account' },
    who: j => ({ sub: j.sub, email: j.email_verified === true ? j.email : '', name: j.name, avatar: /^https:\/\/[a-z0-9-]+\.googleusercontent\.com\/[\w\-./=]+$/.test(j.picture || '') ? j.picture : '' }) },
  discord: { auth: 'https://discord.com/oauth2/authorize', token: 'https://discord.com/api/oauth2/token', me: 'https://discord.com/api/users/@me', scope: 'identify email', extra: {},
    who: j => ({ sub: j.id, email: j.verified === true ? j.email : '', name: j.global_name || j.username, avatar: /^\d+$/.test(j.id || '') && /^\w+$/.test(j.avatar || '') ? `https://cdn.discordapp.com/avatars/${j.id}/${j.avatar}.png?size=128` : '' }) }
};
const creds = (env, p) => ({ id: env[p.toUpperCase() + '_CLIENT_ID'], secret: env[p.toUpperCase() + '_CLIENT_SECRET'] });
const go = (to, headers) => { const h = new Headers({ ...HEAD, location: to }); for (const [k, v] of headers) h.append(k, v); return new Response(null, { status: 302, headers: h }); };
async function oauthStart(env, url, p) {
  const c = creds(env, p); if (!c.id || !c.secret) return go(url.origin + '/account?signin=off#auth', []);
  const state = rand(), ver = rand(), q = new URLSearchParams({ client_id: c.id, redirect_uri: `${url.origin}/api/auth/${p}/callback`, response_type: 'code', scope: PROV[p].scope, state, code_challenge: await sha(ver), code_challenge_method: 'S256', ...PROV[p].extra });
  return go(PROV[p].auth + '?' + q, [cookie('nr_oa', [p, state, ver].join('.'), 600)]);
}
async function oauthBack(req, env, url, p) {
  const drop = cookie('nr_oa', '', 0), bad = why => go(url.origin + '/account?signin=' + why + '#auth', [drop]);
  const [cp, state, ver] = readCookie(req, 'nr_oa').split('.'), code = url.searchParams.get('code');
  if (cp !== p || !state || !same(state, url.searchParams.get('state') || '')) return bad('expired'); // must finish in the browser that started it
  if (!code) return bad('cancelled');
  await limit(env, 'oa', ipOf(req), 30, 900);
  try {
    const c = creds(env, p);
    const t = await (await fetch(PROV[p].token, { method: 'POST', headers: { accept: 'application/json' }, body: new URLSearchParams({ client_id: c.id, client_secret: c.secret, code, code_verifier: ver, grant_type: 'authorization_code', redirect_uri: `${url.origin}/api/auth/${p}/callback` }) })).json();
    if (!t.access_token) return bad('failed');
    const r = await fetch(PROV[p].me, { headers: { authorization: 'Bearer ' + t.access_token } }), w = r.ok ? PROV[p].who(await r.json()) : {};
    if (!w.sub) return bad('failed');
    let em = ''; try { em = w.email ? email(w.email) : ''; } catch (e) {}
    const now = Date.now(), nm = clean(w.name, 40) || 'Me', sub = String(w.sub), find = () => env.DB.prepare('SELECT user_id FROM identities WHERE provider=? AND sub=?').bind(p, sub).first();
    let row = await find();
    if (row) await env.DB.prepare('UPDATE users SET email=?,verified=? WHERE id=?').bind(em, em ? 1 : 0, row.user_id).run();
    else {
      const id = crypto.randomUUID();
      try { await env.DB.batch([env.DB.prepare('INSERT INTO users(id,email,name,avatar,provider,verified,created_at,last_sign_in_at) VALUES(?,?,?,?,?,?,?,?)').bind(id, em, nm, w.avatar || '', p, em ? 1 : 0, now, now), env.DB.prepare('INSERT INTO identities(provider,sub,user_id) VALUES(?,?,?)').bind(p, sub, id)]); row = { user_id: id }; }
      catch (e) { row = await find(); if (!row) throw e; }
    }
    return go(url.origin + '/#home', [await openSession(env, row.user_id), drop]);
  } catch (e) { console.error('oauth', p, e.message); return bad('failed'); }
}

// ---- site settings ----
let CFG = null, CFGT = 0; // remembered for 30 seconds, so ordinary visits don't touch the database
async function configRows(env, fresh) {
  if (fresh || !CFG || Date.now() - CFGT > 30000) { CFG = (await env.DB.prepare('SELECT key,value,updated_at FROM site_config').all()).results; CFGT = Date.now(); }
  return CFG.map(r => ({ ...r, value: JSON.parse(r.value) }));
}
async function getConfig(req, env) {
  if (req.headers.has('x-nr-admin')) { await needAdmin(req, env); return json({ rows: await configRows(env, true) }); }
  const [rows, s] = await Promise.all([configRows(env), session(req, env)]);
  // Other people's emails never leave the server: a visitor only ever sees their own address in the ad-free list,
  // and only if this exact account was made ad-free, or Google/Discord confirmed the email is theirs.
  const mine = s && s.u.email && (s.u.verified || await env.DB.prepare('SELECT 1 FROM adfree WHERE user_id=?').bind(s.u.id).first()) ? s.u.email : '';
  for (const r of rows) for (const c of [r.value, r.value.ads]) if (c && typeof c === 'object' && 'adFreeEmails' in c) c.adFreeEmails = Array.isArray(c.adFreeEmails) && mine ? c.adFreeEmails.filter(e => e === mine) : [];
  return json({ rows });
}
const freeList = v => { const l = v && (v.ads || v).adFreeEmails; return Array.isArray(l) ? l.filter(e => typeof e === 'string').map(e => e.trim().toLowerCase()) : null; };
async function putConfig(req, env) {
  await needAdmin(req, env); const b = await body(req, 200000);
  if (!['announcement', 'ads'].includes(b.key) || !b.value || typeof b.value !== 'object' || Array.isArray(b.value)) throw new Err(400, 'bad_request', 'Bad request.');
  const at = Number.isFinite(Date.parse(b.updated_at)) ? new Date(b.updated_at).toISOString() : new Date().toISOString();
  const jobs = [env.DB.prepare('INSERT INTO site_config(key,value,updated_at) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at').bind(b.key, JSON.stringify(b.value), at)];
  const now = freeList(b.value);
  if (now) { // an email counts for the accounts that exist at the moment it is added, never for ones made later
    const l = JSON.stringify(now), list = '(SELECT value FROM json_each(?))';
    jobs.push(env.DB.prepare('DELETE FROM adfree WHERE user_id IN (SELECT id FROM users WHERE email NOT IN ' + list + ')').bind(l), env.DB.prepare('DELETE FROM adfree_emails WHERE email NOT IN ' + list).bind(l),
      env.DB.prepare('INSERT OR IGNORE INTO adfree(user_id) SELECT id FROM users WHERE email IN ' + list + ' AND email NOT IN (SELECT email FROM adfree_emails)').bind(l), env.DB.prepare('INSERT OR IGNORE INTO adfree_emails(email) SELECT value FROM json_each(?)').bind(l));
  }
  await env.DB.batch(jobs); CFG = null;
  return json({ ok: true });
}

// ---- the ad-free page for signing in, passwords and admin ----
// Same site, but the browser is told to refuse every script that isn't ours, so ads can't run here whatever the ad settings say.
const ACCOUNT_CSP = ["default-src 'none'", "script-src 'self'", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://image.tmdb.org https://img.youtube.com https://*.googleusercontent.com https://cdn.discordapp.com", "connect-src 'self' https://api.themoviedb.org", "manifest-src 'self'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'"].join('; ');
async function accountPage(env, url) {
  const drop = { element: e => { e.remove(); } }, r = await env.ASSETS.fetch(new Request(url.origin + '/'));
  const out = new HTMLRewriter().on('script:not([src])', drop).on('link[rel="canonical"]', drop).on('link[href*="bancadeltempoidea"]', drop).on('link[href*="directyp"]', drop)
    .on('head', { element: e => { e.append('<meta name="robots" content="noindex">', { html: true }); } }).transform(r);
  return new Response(out.body, { status: r.status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': ACCOUNT_CSP, 'x-frame-options': 'DENY', 'x-content-type-options': 'nosniff',
    'referrer-policy': 'strict-origin-when-cross-origin', 'cross-origin-opener-policy': 'noopener-allow-popups', 'strict-transport-security': 'max-age=31536000; includeSubDomains', 'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' } });
}

// ---- synced lists and progress ----
async function getState(req, env) {
  const s = await need(req, env), r = await env.DB.prepare('SELECT data,updated_at FROM app_state WHERE user_id=?').bind(s.u.id).first();
  return json(r ? `{"data":${r.data},"updated_at":"${new Date(r.updated_at).toISOString()}"}` : 'null');
}
async function putState(req, env) {
  const s = await need(req, env); await limit(env, 'st', s.u.id, 400, 3600);
  const b = await body(req, MAX_STATE); if (!b.data || !Array.isArray(b.data.pf)) throw new Err(400, 'bad_request', 'Bad request.');
  const at = Math.min(Date.parse(b.updated_at) || Date.now(), Date.now());
  await env.DB.prepare('INSERT INTO app_state(user_id,data,updated_at) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET data=excluded.data,updated_at=excluded.updated_at').bind(s.u.id, JSON.stringify(b.data), at).run();
  return json({ ok: true });
}
async function profile(req, env) {
  const s = await need(req, env), b = await body(req); await limit(env, 'pf', s.u.id, 30, 3600);
  if (typeof b.avatar !== 'string' || b.avatar.length > 30000 || !/^(data:image\/jpeg;base64,[A-Za-z0-9+/=]+)?$/.test(b.avatar)) throw new Err(400, 'bad_image', 'That picture can’t be used.');
  await env.DB.prepare('UPDATE users SET avatar=? WHERE id=?').bind(b.avatar, s.u.id).run();
  return json({ user: pub({ ...s.u, avatar: b.avatar }) });
}

// ---- admin ----
const iso = t => new Date(t).toISOString();
async function adminUsers(req, env) {
  await needAdmin(req, env); const { results } = await env.DB.prepare('SELECT id,email,provider,verified,created_at,last_sign_in_at FROM users ORDER BY created_at DESC LIMIT 5000').all();
  return json(results.map(u => ({ id: u.id, email: u.email, provider: u.provider, created_at: iso(u.created_at), last_sign_in_at: iso(u.last_sign_in_at), confirmed: !!u.verified })));
}
async function adminStates(req, env, url) {
  await needAdmin(req, env); const { results } = await env.DB.prepare('SELECT user_id,data,updated_at FROM app_state WHERE user_id>? ORDER BY user_id LIMIT 20').bind(url.searchParams.get('after') || '').all();
  return json('[' + results.map(r => `{"user_id":${JSON.stringify(r.user_id)},"data":${r.data},"updated_at":"${iso(r.updated_at)}"}`).join(',') + ']');
}
async function adminClear(req, env) { await needAdmin(req, env); const b = await body(req); await env.DB.prepare('DELETE FROM app_state WHERE user_id=?').bind(String(b.target || '')).run(); return json({ ok: true }); }

const POST = { '/api/signup': signup, '/api/login': login, '/api/recover': recover, '/api/password': password, '/api/profile': profile, '/api/state': putState, '/api/config': putConfig, '/api/admin/clear': adminClear, '/api/admin/unlock': unlock,
  '/api/logout': async (req, env) => { const s = await session(req, env); if (s) await env.DB.prepare('DELETE FROM sessions WHERE id=?').bind(s.id).run(); return json({ ok: true }, 200, [cookie('nr', '', 0)]); } };

async function route(req, env, ctx) {
  const url = new URL(req.url), p = url.pathname;
  if (env.RL && !(await env.RL.limit({ key: ipOf(req) })).success) throw new Err(429, 'over_request_rate_limit', 'Too many requests. Wait a minute and try again.');
  if (p === '/account' && req.method === 'GET') return accountPage(env, url);
  if (req.method === 'POST') { const f = Object.hasOwn(POST, p) && POST[p]; if (!f) throw new Err(404, 'not_found', 'Not found.'); ownPage(req, url);
    if (Math.random() < .02) ctx.waitUntil(env.DB.batch([env.DB.prepare('DELETE FROM limits WHERE exp<?').bind(Date.now()), env.DB.prepare('DELETE FROM sessions WHERE expires_at<?').bind(Date.now())]));
    return f(req, env); }
  if (req.method !== 'GET') throw new Err(405, 'method', 'Not allowed.');
  let m;
  if (p === '/api/config') return getConfig(req, env);
  if (p === '/api/state') return getState(req, env);
  if (p === '/api/me') { const s = await session(req, env); if (!s) return json({ user: null }, 200, readCookie(req, 'nr') ? [cookie('nr', '', 0)] : []);
    const h = []; if (s.u.exp - Date.now() < SESSION / 2) { await env.DB.prepare('UPDATE sessions SET expires_at=? WHERE id=?').bind(Date.now() + SESSION, s.id).run(); h.push(cookie('nr', s.token, SESSION / 1000)); }
    return json({ user: pub(s.u), admin: !!s.u.admin }, 200, h); }
  if (p === '/api/auth/settings') return json({ external: { email: !!env.AUTH_SECRET, google: !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET), discord: !!(env.DISCORD_CLIENT_ID && env.DISCORD_CLIENT_SECRET) } });
  if ((m = p.match(/^\/api\/auth\/(google|discord)$/))) return oauthStart(env, url, m[1]);
  if ((m = p.match(/^\/api\/auth\/(google|discord)\/callback$/))) return oauthBack(req, env, url, m[1]);
  if (p === '/api/admin/users') return adminUsers(req, env);
  if (p === '/api/admin/states') return adminStates(req, env, url);
  if ((m = p.match(/^\/api\/room\/([A-Z0-9]{4,8})$/))) {
    if (req.headers.get('upgrade') !== 'websocket' || req.headers.get('origin') !== url.origin) throw new Err(403, 'forbidden', 'Request blocked.');
    await limit(env, 'room', ipOf(req), 60, 600);
    return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(req);
  }
  throw new Err(404, 'not_found', 'Not found.');
}
export default { async fetch(req, env, ctx) {
  try { return await route(req, env, ctx); }
  catch (e) { if (e instanceof Err) return json({ error: { code: e.code, message: e.message } }, e.status); console.error(e.stack || e); return json({ error: { code: 'server', message: 'Something went wrong on the server. Try again.' } }, 500); }
} };

// ---- Group Pick: one small object per room, holding only who is connected right now ----
export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); }
  async fetch() {
    if (this.ctx.getWebSockets().length >= 24) return new Response('Room is full', { status: 403 });
    const [a, b] = Object.values(new WebSocketPair()), id = crypto.randomUUID();
    this.ctx.acceptWebSocket(b); b.serializeAttachment({ id, m: null, n: 0, t: Date.now() }); b.send(JSON.stringify({ you: id }));
    return new Response(null, { status: 101, webSocket: a });
  }
  webSocketMessage(ws, msg) {
    if (typeof msg !== 'string' || msg.length > 6000) return ws.close(1009, 'Too big');
    const s = ws.deserializeAttachment(), now = Date.now(); if (now - s.t > 10000) { s.t = now; s.n = 0; } if (++s.n > 80) return ws.close(1008, 'Too fast');
    let j; try { j = JSON.parse(msg); } catch (e) { return; } if (!j || typeof j !== 'object') return;
    const int = (v, max) => { v = Math.floor(+v); return Number.isFinite(v) ? Math.max(0, Math.min(max, v)) : 0; };
    s.m = { n: clean(typeof j.n === 'string' ? j.n : '', 20), c: int(j.c, 1e5), r: int(j.r, 40), y: Array.isArray(j.y) ? j.y.slice(-300).map(v => int(v, 1e9)).filter(Boolean) : [] };
    ws.serializeAttachment(s); this.share();
  }
  webSocketClose(ws) { try { ws.close(); } catch (e) {} this.share(ws); }
  webSocketError(ws) { this.share(ws); }
  share(gone) {
    const all = this.ctx.getWebSockets().filter(w => w !== gone && w.readyState === 1), state = {};
    for (const w of all) { const s = w.deserializeAttachment(); if (s && s.m) state[s.id] = [s.m]; }
    const out = JSON.stringify({ state }); for (const w of all) try { w.send(out); } catch (e) {}
  }
}
