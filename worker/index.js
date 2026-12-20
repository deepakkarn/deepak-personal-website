import { publicNewsletter, portalNewsletter } from './newsletter/routes.js';
import { surveySummary } from './survey/admin.js';
import { surveyApi } from './survey/routes.js';
// Cloudflare Worker for the static website and blog engagement API.
// Only /api/* reaches this script before static asset routing.
const POST_RE = /^\/blog\/posts\/[a-z0-9][a-z0-9-]{0,90}\.html$/;
const MAX_BODY_LENGTH = 8000;

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders
    }
  });
}
function validPost(post) { return typeof post === 'string' && POST_RE.test(post); }
// Cloudflare Static Assets strips .html from canonical article URLs by default.
// Keep .html as the database key used by comment/like and portal analytics.
function canonicalArticlePath(path) {
  if (typeof path !== 'string') return null;
  const canonical = path.endsWith('.html') ? path : path + '.html';
  return validPost(canonical) ? canonical : null;
}
function browserId(request) {
  const match = (request.headers.get('Cookie') || '').match(/(?:^|;\s*)dk_blog_reader=([0-9a-f-]{36})(?:;|$)/i);
  return match ? match[1].toLowerCase() : null;
}
function allowMutation(request) {
  const origin = request.headers.get('Origin');
  return origin && origin === new URL(request.url).origin &&
    (request.headers.get('Content-Type') || '').toLowerCase().startsWith('application/json');
}
async function bodyJson(request) {
  const len = Number(request.headers.get('Content-Length') || 0);
  if (len > MAX_BODY_LENGTH) return null;
  const raw = await request.text();
  if (raw.length > MAX_BODY_LENGTH) return null;
  try { const body = JSON.parse(raw); return body && typeof body === 'object' && !Array.isArray(body) ? body : null; }
  catch { return null; }
}
// Recipient selections may contain up to 1,000 IDs; keep other API limits unchanged.
async function newsletterBodyJson(request) {
  if (Number(request.headers.get('Content-Length') || 0) > 32000) return null;
  const raw = await request.text(); if (raw.length > 32000) return null;
  try { const data = JSON.parse(raw); return data && typeof data === 'object' && !Array.isArray(data) ? data : null; } catch { return null; }
}
async function likeSnapshot(db, post, reader) {
  const row = await db.prepare('SELECT COUNT(*) AS total, COALESCE(MAX(visitor_id = ?), 0) AS liked FROM blog_likes WHERE post_slug = ?')
    .bind(reader || '', post).first();
  return { likes: Number(row?.total || 0), liked: Boolean(row?.liked) };
}
async function publicEngagement(request, env, url) {
  const post = url.searchParams.get('post');
  if (!validPost(post)) return json({ error: 'Invalid article' }, 400);
  const [likes, comments] = await Promise.all([
    likeSnapshot(env.BLOG_DB, post, browserId(request)),
    env.BLOG_DB.prepare("SELECT id, author_name, message, created_at FROM blog_comments WHERE post_slug = ? AND status = 'approved' ORDER BY id DESC LIMIT 50")
      .bind(post).all()
  ]);
  const rows = comments.results || [];
  // A missing replies table during first-time setup must not break existing blog comments.
  if (rows.length) {
    try {
      const placeholders = rows.map(() => '?').join(',');
      const sql = 'SELECT id, comment_id, author_name, message, created_at, updated_at FROM blog_replies WHERE comment_id IN (' + placeholders + ') ORDER BY id ASC';
      const replyRows = await env.BLOG_DB.prepare(sql).bind(...rows.map(item => item.id)).all();
      const byComment = new Map();
      for (const reply of replyRows.results || []) {
        if (!byComment.has(reply.comment_id)) byComment.set(reply.comment_id, []);
        byComment.get(reply.comment_id).push(reply);
      }
      for (const item of rows) item.replies = byComment.get(item.id) || [];
    } catch (error) {
      if (!String(error?.message || error).includes('no such table: blog_replies')) throw error;
      for (const item of rows) item.replies = [];
    }
  }
  return json({ ...likes, comments: rows, commentsEnabled: Boolean(env.TURNSTILE_SECRET_KEY) });
}
async function changeLike(request, env, validate = validPost) {
  if (!allowMutation(request)) return json({ error: 'Request origin not allowed' }, 403);
  const input = await bodyJson(request);
  if (!input || !['like','unlike'].includes(input.action) || !(await validate(input.post))) return json({ error: 'Invalid request' }, 400);
  let id = browserId(request);
  let cookie = {};
  if (input.action === 'like') {
    if (!id) {
      id = crypto.randomUUID();
      cookie = { 'Set-Cookie': `dk_blog_reader=${id}; Path=/; Max-Age=31536000; Secure; HttpOnly; SameSite=Lax` };
    }
    await env.BLOG_DB.prepare('INSERT OR IGNORE INTO blog_likes (post_slug, visitor_id) VALUES (?, ?)')
      .bind(input.post, id).run();
  } else if (id) {
    await env.BLOG_DB.prepare('DELETE FROM blog_likes WHERE post_slug = ? AND visitor_id = ?')
      .bind(input.post, id).run();
  }
  const result = await likeSnapshot(env.BLOG_DB, input.post, id);
  return json(result, 200, cookie);
}
// Expressions reuse the existing reader cookie and likes table, with isolated keys.
const EXPRESSION_RE = /^\/expressions\/[a-z0-9][a-z0-9-]{0,90}$/;
async function publishedExpression(request, env, key) {
  if (typeof key !== 'string' || !EXPRESSION_RE.test(key)) return false;
  const response = await env.ASSETS.fetch(new Request(new URL('/expressions/entries.js', request.url)));
  if (!response.ok) throw new Error('Expression inventory unavailable');
  const source = await response.text();
  const marker = 'window.DK_EXPRESSIONS = ';
  const at = source.lastIndexOf(marker);
  if (at < 0) throw new Error('Expression inventory invalid');
  const entries = JSON.parse(source.slice(at + marker.length).trim().replace(/;$/, ''));
  return Array.isArray(entries) && entries.some(entry => '/expressions/' + entry.id === key);
}
async function expressionLikes(request, env) {
  const rows = await env.BLOG_DB.prepare(
    "SELECT post_slug, COUNT(*) AS total, COALESCE(MAX(visitor_id = ?), 0) AS liked FROM blog_likes WHERE post_slug LIKE '/expressions/%' GROUP BY post_slug"
  ).bind(browserId(request) || '').all();
  const entries = Object.fromEntries((rows.results || []).filter(row => EXPRESSION_RE.test(row.post_slug)).map(row => [
    row.post_slug, { likes: Number(row.total || 0), liked: Boolean(row.liked) }
  ]));
  return json({ entries });
}

async function verifyTurnstile(env, token, request) {
  if (!env.TURNSTILE_SECRET_KEY) return { ready: false, success: false };
  try {
    const result = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token }),
      signal: AbortSignal.timeout(8000)
    });
    if (!result.ok) return { ready: true, success: false };
    const data = await result.json();
    return { ready: true, success: data.success === true && data.hostname === new URL(request.url).hostname };
  } catch { return { ready: true, success: false }; }
}

// Email notifications are optional: leave disabled until Resend and Cloudflare secrets are configured.
const COMMENT_EMAIL_SUBJECTS = {
  '/blog/posts/nagarik-sashaktikaran.html': 'नागरिक सशक्तीकरण : सुशासन र विकासको एक महत्त्वपूर्ण आधार',
  '/blog/posts/rsp-naya-netritwa.html': 'RSP ले नयाँ नेतृत्व खोज्नुपर्छ',
  '/blog/posts/shreenagar-tin-mudha-ek-khola.html': 'तीनवटा मुढा, एउटा खोला र श्रीनगरका प्रश्नहरू',
  '/blog/posts/vidyalaya-chha-tara-sikne-batawaran-kasto-chha.html': 'विद्यालय छ, तर सिक्ने वातावरण कस्तो छ?',
  '/blog/posts/eutai-palika-dui-nirwachan-kshetra.html': 'एउटै पालिका, दुई निर्वाचन क्षेत्र: विकासको जिम्मेवारी कसको?'
};
async function sendCommentNotification(env, post, name, comment) {
  if (!env.RESEND_API_KEY || !env.BLOG_NOTIFY_TO) return;
  const title = COMMENT_EMAIL_SUBJECTS[post] || 'Your blog';
  const subject = 'New comment: ' + title;
  const articleUrl = 'https://deepakkarn.com' + post;
  const message = [
    'A reader left a new comment on deepakkarn.com.',
    '',
    'Article: ' + title,
    'Reader: ' + name,
    '',
    'Comment:',
    comment,
    '',
    'Read article: ' + articleUrl,
    'Manage comment: https://deepakkarn.com/portal/'
  ].join('\n');
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer ' + env.RESEND_API_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: 'Deepak Karn Blog <comments@notify.deepakkarn.com>',
      to: [String(env.BLOG_NOTIFY_TO).trim()],
      subject,
      text: message
    })
  });
  if (!res.ok) throw new Error('Resend HTTP ' + res.status);
}

async function addComment(request, env, ctx) {
  if (!allowMutation(request)) return json({ error: 'Request origin not allowed' }, 403);
  if (!env.TURNSTILE_SECRET_KEY) return json({ error: 'Comment service is being configured' }, 503);
  const data = await bodyJson(request);
  if (!data) return json({ error: 'Invalid request body' }, 400);
  const post = data.post;
  const name = typeof data.name === 'string' ? data.name.trim().replace(/\s+/g,' ') : '';
  const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
  const comment = typeof data.comment === 'string' ? data.comment.trim() : '';
  const token = typeof data.turnstileToken === 'string' ? data.turnstileToken.trim() : '';
  if (!validPost(post) || name.length < 2 || name.length > 80 ||
      email.length > 254 || !/^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(email) ||
      comment.length < 3 || comment.length > 3000 || !token) {
    return json({ error: 'Name, valid email, comment and verification are required' }, 400);
  }
  // A very simple per-address throttle, additional to Turnstile verification.
  const recent = await env.BLOG_DB.prepare("SELECT COUNT(*) AS total FROM blog_comments WHERE author_email = ? AND created_at >= datetime('now', '-2 minutes')")
    .bind(email).first();
  if (Number(recent?.total || 0) >= 2) return json({ error: 'Please wait before commenting again' }, 429);
  const verified = await verifyTurnstile(env, token, request);
  if (!verified.success) return json({ error: 'Verification failed. Please try again.' }, verified.ready ? 400 : 503);
  await env.BLOG_DB.prepare("INSERT INTO blog_comments (post_slug, author_name, author_email, message, status) VALUES (?, ?, ?, ?, 'approved')")
    .bind(post, name, email, comment).run();
  // Email failure must never block or undo an already-published comment.
  if (env.RESEND_API_KEY && env.BLOG_NOTIFY_TO && ctx?.waitUntil) {
    ctx.waitUntil(sendCommentNotification(env, post, name, comment)
      .catch(error => console.error('Blog email alert failed:', error?.message || 'Unknown error')));
  }
  return json({ ok: true, message: 'Your comment is now published.' }, 201);
}


// Lightweight first-party traffic counts. No IP address or email is stored.
const TRACKABLE_PATHS = new Set(['/', '/blog/']);
function normalizedTrackPath(value) {
  if (typeof value !== 'string') return null;
  if (value === '/index.html') return '/';
  if (value === '/blog' || value === '/blog/index.html') return '/blog/';
  if (TRACKABLE_PATHS.has(value)) return value;
  return canonicalArticlePath(value);
}
function analyticsCookieId(request) {
  const match = (request.headers.get('Cookie') || '').match(/(?:^|;\s*)dk_site_visitor=([0-9a-f-]{36})(?:;|$)/i);
  return match ? match[1].toLowerCase() : null;
}
async function recordPageView(request, env) {
  if (!allowMutation(request)) return json({ error: 'Invalid request origin' }, 403);
  const body = await bodyJson(request);
  const page = normalizedTrackPath(body?.path);
  if (!page) return json({ error: 'Invalid page' }, 400);
  // Article views are counted on GET requests by the Worker, not here.
  // Older cached analytics.js versions may still POST an article path.
  if (validPost(page)) return json({ ok: true, counted: false, source: 'server' });
  let visitor = analyticsCookieId(request);
  let cookie = {};
  if (!visitor) {
    visitor = crypto.randomUUID();
    cookie = { 'Set-Cookie': 'dk_site_visitor=' + visitor + '; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=31536000' };
  }
  const idHash = await sha256(visitor);
  await env.BLOG_DB.prepare(
    'INSERT INTO site_page_views (page_path, visitor_id, view_count) VALUES (?, ?, 1) ' +
    'ON CONFLICT(page_path, visitor_id) DO UPDATE SET view_count = view_count + 1, last_seen_at = CURRENT_TIMESTAMP'
  ).bind(page, idHash).run();
  return json({ ok: true }, 200, cookie);
}

// Count article HTML navigation at the edge, even when JavaScript is disabled or cached.
function isArticleNavigation(request, url) {
  if (request.method !== 'GET' || !canonicalArticlePath(url.pathname)) return false;
  if (!(request.headers.get('Accept') || '').includes('text/html')) return false;
  const dest = request.headers.get('Sec-Fetch-Dest');
  if (dest && dest !== 'document') return false;
  const mode = request.headers.get('Sec-Fetch-Mode');
  if (mode && mode !== 'navigate') return false;
  const purpose = (request.headers.get('Purpose') || '') + ' ' +
    (request.headers.get('Sec-Purpose') || '');
  if (/prefetch|prerender/i.test(purpose)) return false;
  return true;
}
async function serveTrackedArticle(request, env, url, ctx) {
  // Strip validators so a refresh still passes through a complete HTML response.
  const assetRequest = new Request(request);
  assetRequest.headers.delete('If-None-Match');
  assetRequest.headers.delete('If-Modified-Since');
  const assetResponse = await env.ASSETS.fetch(assetRequest);
  if (assetResponse.status !== 200 ||
      !(assetResponse.headers.get('Content-Type') || '').toLowerCase().includes('text/html') ||
      !env.BLOG_DB) return assetResponse;

  const previousId = analyticsCookieId(request);
  const visitorId = previousId || crypto.randomUUID();
  const visitorHash = await sha256(visitorId);
  const save = env.BLOG_DB.prepare(
    'INSERT INTO site_page_views (page_path, visitor_id, view_count) VALUES (?, ?, 1) ' +
    'ON CONFLICT(page_path, visitor_id) DO UPDATE SET view_count = view_count + 1, last_seen_at = CURRENT_TIMESTAMP'
  ).bind(canonicalArticlePath(url.pathname), visitorHash).run();
  if (ctx?.waitUntil) {
    ctx.waitUntil(save.catch(error => console.error('Article analytics write failed:', error)));
  } else {
    await save.catch(error => console.error('Article analytics write failed:', error));
  }

  const headers = new Headers(assetResponse.headers);
  headers.set('Cache-Control', 'private, no-store');
  if (!previousId) {
    headers.append('Set-Cookie', 'dk_site_visitor=' + visitorId +
      '; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=31536000');
  }
  return new Response(assetResponse.body, {
    status: assetResponse.status,
    statusText: assetResponse.statusText,
    headers
  });
}

async function portalTrafficStats(env) {
  const [all, articles] = await Promise.all([
    env.BLOG_DB.prepare(
      "SELECT COUNT(DISTINCT visitor_id) AS visitors, COALESCE(SUM(view_count), 0) AS pageViews, " +
      "COALESCE(SUM(CASE WHEN page_path LIKE '/blog/posts/%' THEN view_count ELSE 0 END), 0) AS blogViews " +
      'FROM site_page_views'
    ).first(),
    env.BLOG_DB.prepare(
      "SELECT page_path AS path, COALESCE(SUM(view_count), 0) AS views, COUNT(*) AS visitors " +
      "FROM site_page_views WHERE page_path LIKE '/blog/posts/%' " +
      'GROUP BY page_path ORDER BY views DESC'
    ).all()
  ]);
  return json({
    visitors: Number(all?.visitors || 0),
    pageViews: Number(all?.pageViews || 0),
    blogViews: Number(all?.blogViews || 0),
    articles: (articles.results || []).map(row => ({
      path: row.path, views: Number(row.views || 0), visitors: Number(row.visitors || 0)
    }))
  });
}

// Private editor portal. Credentials are configured only as Cloudflare Worker secrets.
const PORTAL_MAX_AGE = 8 * 60 * 60;
const LOGIN_WINDOW = 15 * 60;
const MAX_FAILURES = 5;
const ADMIN_NAME = 'Deepak Kumar Karn';

function portalConfigured(env) {
  return Boolean(env.PORTAL_USERNAME && env.PORTAL_PASSWORD);
}
function portalCookie(token, maxAge) {
  return 'dk_portal=' + (token || '') +
    '; Path=/api/portal; Secure; HttpOnly; SameSite=Strict; Max-Age=' + maxAge;
}
function readPortalToken(request) {
  return (request.headers.get('Cookie') || '').match(/(?:^|;\s*)dk_portal=([0-9a-f]{64})(?:;|$)/)?.[1] || '';
}
async function sha256(value) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}
async function secretEquals(a, b) {
  const [x, y] = await Promise.all([sha256(a), sha256(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}
function newToken() {
  const buf = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(buf, byte => byte.toString(16).padStart(2, '0')).join('');
}
function parseId(value) {
  const id = Number(value);
  return /^\d+$/.test(String(value)) && Number.isSafeInteger(id) && id > 0 ? id : null;
}
async function sessionFromRequest(request, env) {
  const raw = readPortalToken(request);
  if (!raw) return null;
  const tokenHash = await sha256(raw + ':' + env.PORTAL_PASSWORD);
  const entry = await env.BLOG_DB.prepare('SELECT expires_at FROM portal_sessions WHERE token_hash = ?')
    .bind(tokenHash).first();
  return entry && Number(entry.expires_at) > Math.floor(Date.now() / 1000) ? { tokenHash } : null;
}
async function portalLogin(request, env) {
  if (!allowMutation(request)) return json({ error: 'Invalid request origin' }, 403);
  if (!portalConfigured(env)) return json({ error: 'Portal credentials have not been configured in Cloudflare.' }, 503);
  const input = await bodyJson(request);
  if (!input || typeof input.username !== 'string' || typeof input.password !== 'string' ||
      input.username.length > 120 || input.password.length > 512) {
    return json({ error: 'Invalid credentials' }, 400);
  }
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const ipHash = await sha256(ip + ':' + env.PORTAL_PASSWORD);
  const now = Math.floor(Date.now() / 1000);
  const failed = await env.BLOG_DB.prepare('SELECT COUNT(*) AS total FROM portal_login_attempts WHERE ip_hash = ? AND created_at > ?')
    .bind(ipHash, now - LOGIN_WINDOW).first();
  if (Number(failed?.total || 0) >= MAX_FAILURES) {
    return json({ error: 'Too many attempts. Try again in 15 minutes.' }, 429);
  }
  const [usernameOk, passwordOk] = await Promise.all([
    secretEquals(input.username, env.PORTAL_USERNAME),
    secretEquals(input.password, env.PORTAL_PASSWORD)
  ]);
  if (!usernameOk || !passwordOk) {
    await env.BLOG_DB.prepare('INSERT INTO portal_login_attempts (ip_hash, created_at) VALUES (?, ?)')
      .bind(ipHash, now).run();
    return json({ error: 'Invalid username or password' }, 401);
  }
  await env.BLOG_DB.batch([
    env.BLOG_DB.prepare('DELETE FROM portal_login_attempts WHERE ip_hash = ?').bind(ipHash),
    env.BLOG_DB.prepare('DELETE FROM portal_sessions WHERE expires_at <= ?').bind(now)
  ]);
  const token = newToken();
  await env.BLOG_DB.prepare('INSERT INTO portal_sessions (token_hash, created_at, expires_at) VALUES (?, ?, ?)')
    .bind(await sha256(token + ':' + env.PORTAL_PASSWORD), now, now + PORTAL_MAX_AGE).run();
  return json({ ok: true, loggedIn: true }, 200, { 'Set-Cookie': portalCookie(token, PORTAL_MAX_AGE) });
}
async function portalSession(request, env) {
  if (!portalConfigured(env)) return json({ loggedIn: false, configured: false });
  const session = await sessionFromRequest(request, env);
  return json({ loggedIn: Boolean(session), configured: true });
}
async function portalLogout(request, env) {
  if (!allowMutation(request)) return json({ error: 'Invalid request origin' }, 403);
  const token = readPortalToken(request);
  if (token) await env.BLOG_DB.prepare('DELETE FROM portal_sessions WHERE token_hash = ?')
    .bind(await sha256(token + ':' + env.PORTAL_PASSWORD)).run();
  return json({ ok: true }, 200, { 'Set-Cookie': portalCookie('', 0) });
}
async function portalList(env) {
  const [comments, replies] = await Promise.all([
    env.BLOG_DB.prepare('SELECT id, post_slug, author_name, author_email, message, status, created_at FROM blog_comments ORDER BY id DESC LIMIT 200').all(),
    env.BLOG_DB.prepare('SELECT id, comment_id, post_slug, author_name, message, created_at, updated_at FROM blog_replies ORDER BY id ASC').all()
  ]);
  const byComment = new Map();
  for (const reply of replies.results || []) {
    if (!byComment.has(reply.comment_id)) byComment.set(reply.comment_id, []);
    byComment.get(reply.comment_id).push(reply);
  }
  return json({ comments: (comments.results || []).map(c => ({ ...c, replies: byComment.get(c.id) || [] })) });
}
async function portalAddReply(request, env) {
  const input = await bodyJson(request);
  const id = parseId(input?.commentId);
  const message = typeof input?.message === 'string' ? input.message.trim() : '';
  if (!id || message.length < 1 || message.length > 3000) return json({ error: 'Valid comment and reply are required (max 3000 characters).' }, 400);
  const parent = await env.BLOG_DB.prepare('SELECT id, post_slug, status FROM blog_comments WHERE id = ?')
    .bind(id).first();
  if (!parent) return json({ error: 'Comment not found' }, 404);
  if (parent.status !== 'approved') return json({ error: 'Publish the comment before replying.' }, 409);
  await env.BLOG_DB.prepare('INSERT INTO blog_replies (comment_id, post_slug, author_name, message) VALUES (?, ?, ?, ?)')
    .bind(id, parent.post_slug, ADMIN_NAME, message).run();
  return json({ ok: true }, 201);
}
async function portalEditReply(request, env, replyId) {
  const input = await bodyJson(request);
  const message = typeof input?.message === 'string' ? input.message.trim() : '';
  if (message.length < 1 || message.length > 3000) return json({ error: 'Reply must contain 1 to 3000 characters.' }, 400);
  const result = await env.BLOG_DB.prepare("UPDATE blog_replies SET message = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
    .bind(message, replyId).run();
  return json({ ok: true, updated: result.meta.changes > 0 }, result.meta.changes ? 200 : 404);
}
async function portalDeleteReply(env, replyId) {
  const result = await env.BLOG_DB.prepare('DELETE FROM blog_replies WHERE id = ?').bind(replyId).run();
  return json({ ok: true, deleted: result.meta.changes > 0 }, result.meta.changes ? 200 : 404);
}
async function portalDeleteComment(env, commentId) {
  const parent = await env.BLOG_DB.prepare('SELECT id FROM blog_comments WHERE id = ?').bind(commentId).first();
  if (!parent) return json({ error: 'Comment not found' }, 404);
  await env.BLOG_DB.batch([
    env.BLOG_DB.prepare('DELETE FROM blog_replies WHERE comment_id = ?').bind(commentId),
    env.BLOG_DB.prepare('DELETE FROM blog_comments WHERE id = ?').bind(commentId)
  ]);
  return json({ ok: true });
}
async function portalChangeStatus(request, env, commentId) {
  const input = await bodyJson(request);
  if (!input || !['approved', 'rejected'].includes(input.status)) return json({ error: 'Invalid status' }, 400);
  const result = await env.BLOG_DB.prepare('UPDATE blog_comments SET status = ? WHERE id = ?')
    .bind(input.status, commentId).run();
  return json({ ok: true }, result.meta.changes ? 200 : 404);
}
async function portalApi(request, env, url) {
  if (url.pathname === '/api/portal/login' && request.method === 'POST') return portalLogin(request, env);
  if (url.pathname === '/api/portal/session' && request.method === 'GET') return portalSession(request, env);
  if (url.pathname === '/api/portal/logout' && request.method === 'POST') return portalLogout(request, env);
  if (!portalConfigured(env)) return json({ error: 'Portal credentials not configured' }, 503);
  const session = await sessionFromRequest(request, env);
  if (!session) return json({ error: 'Please sign in to the portal.' }, 401);
  if (url.pathname.startsWith('/api/portal/newsletter/')) return portalNewsletter(request,env,url,{json,allowMutation,bodyJson:newsletterBodyJson});
  if (url.pathname === '/api/portal/survey/summary' && request.method === 'GET') return surveySummary(env,json);
  if (url.pathname === '/api/portal/comments' && request.method === 'GET') return portalList(env);
  if (url.pathname === '/api/portal/traffic' && request.method === 'GET') return portalTrafficStats(env);
  if (!['POST', 'PATCH', 'DELETE'].includes(request.method) || !allowMutation(request)) {
    return json({ error: 'Invalid request' }, 403);
  }
  if (url.pathname === '/api/portal/replies' && request.method === 'POST') return portalAddReply(request, env);
  const replyMatch = url.pathname.match(/^\/api\/portal\/replies\/(\d+)$/);
  if (replyMatch) {
    const id = parseId(replyMatch[1]);
    if (!id) return json({ error: 'Invalid reply id' }, 400);
    if (request.method === 'PATCH') return portalEditReply(request, env, id);
    if (request.method === 'DELETE') return portalDeleteReply(env, id);
  }
  const commentMatch = url.pathname.match(/^\/api\/portal\/comments\/(\d+)$/);
  if (commentMatch) {
    const id = parseId(commentMatch[1]);
    if (!id) return json({ error: 'Invalid comment id' }, 400);
    if (request.method === 'DELETE') return portalDeleteComment(env, id);
    if (request.method === 'PATCH') return portalChangeStatus(request, env, id);
  }
  return json({ error: 'Not found' }, 404);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/health' && request.method === 'GET') {
      return json({ ok: true, service: 'deepakkarn-blog', databaseBound: Boolean(env.BLOG_DB) });
    }
    if (url.pathname.startsWith('/api/survey/')) {
      try { return await surveyApi(request, env, url, { json, allowMutation, verifyTurnstile }); }
      catch (error) { console.error('Survey request failed'); return json({ error: 'Survey temporarily unavailable' }, 503); }
    }
    if (url.pathname.startsWith('/api/')) {
      if (!env.BLOG_DB) return json({ error: 'Database unavailable' }, 503);
      try {
        if (url.pathname.startsWith('/api/portal/')) return await portalApi(request, env, url);
        if (url.pathname.startsWith('/api/newsletter/')) return await publicNewsletter(request,env,url,{json,allowMutation,bodyJson:newsletterBodyJson,verifyTurnstile});
        if (url.pathname === '/api/pageview' && request.method === 'POST') return await recordPageView(request, env);
        if (url.pathname === '/api/engagement' && request.method === 'GET') return await publicEngagement(request, env, url);
        if (url.pathname === '/api/likes' && request.method === 'POST') return await changeLike(request, env);
        if (url.pathname === '/api/expression-likes' && request.method === 'GET') return await expressionLikes(request, env);
        if (url.pathname === '/api/expression-likes' && request.method === 'POST') return await changeLike(request, env, key => publishedExpression(request, env, key));
        if (url.pathname === '/api/comments' && request.method === 'POST') return await addComment(request, env, ctx);
        return json({ error: 'Not found' }, 404);
      } catch (error) {
        console.error('Blog engagement request failed', error);
        return json({ error: 'Blog interaction is temporarily unavailable' }, 503);
      }
    }
    if (url.pathname === '/portal') {
      return new Response(null, { status: 302, headers: { 'Location': '/portal/', 'Cache-Control': 'no-store' } });
    }
    if (isArticleNavigation(request, url)) {
      return serveTrackedArticle(request, env, url, ctx);
    }
    return env.ASSETS.fetch(request);
  }
};

