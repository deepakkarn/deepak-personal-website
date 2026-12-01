// Exercise worker routes with an in-memory D1 stand-in; no production writes.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
const src = await readFile(new URL('../worker/index.js', import.meta.url), 'utf8');
const { default: worker } = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const inventory = await readFile(new URL('../expressions/entries.js', import.meta.url), 'utf8');
const entries = JSON.parse(inventory.split('window.DK_EXPRESSIONS = ')[1].trim().replace(/;$/, ''));
test('expression likes: persistent state, isolation, validation and existing Blog API', async () => {
  const store = new Map();
  const env = {
    ASSETS: { fetch: async () => new Response(inventory) },
    BLOG_DB: { prepare(sql) { return { bind(...args) { return {
      async run() {
        const [post, reader] = args;
        if (!store.has(post)) store.set(post, new Set());
        if (sql.startsWith('INSERT OR IGNORE INTO blog_likes')) store.get(post).add(reader);
        else if (sql.startsWith('DELETE FROM blog_likes')) store.get(post).delete(reader);
        else throw Error('Unexpected SQL write: ' + sql);
      },
      async first() {
        assert.match(sql, /FROM blog_likes WHERE post_slug = \?/);
        const [reader, post] = args, set = store.get(post) || new Set();
        return { total: set.size, liked: Number(set.has(reader)) };
      },
      async all() {
        assert.match(sql, /GROUP BY post_slug/);
        return { results: [...store].filter(([key,set]) => key.startsWith('/expressions/') && set.size).map(([post_slug,set]) => ({ post_slug,total:set.size,liked:Number(set.has(args[0])) })) };
      }
    }; } }; } }
  };
  const origin = 'https://deepakkarn.com';
  const path = '/api/expression-likes';
  const key = '/expressions/' + entries[0].id;
  const key2 = '/expressions/' + entries[1].id;
  const send = (route, data, cookie='', requestOrigin=origin) => worker.fetch(new Request(origin+route, {method:'POST',headers:{Origin:requestOrigin,'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify(data)}),env);
  const snapshot = cookie => worker.fetch(new Request(origin+path,{headers:{Cookie:cookie||''}}),env);
  assert.deepEqual(await (await snapshot()).json(),{entries:{}});
  const first = await send(path,{post:key,action:'like'});
  assert.equal(first.status,200);
  assert.deepEqual(await first.json(),{likes:1,liked:true});
  const cookie = first.headers.get('set-cookie').split(';')[0];
  assert.match(cookie,/^dk_blog_reader=/);
  assert.deepEqual(await (await send(path,{post:key,action:'like'},cookie)).json(),{likes:1,liked:true});
  assert.equal((await (await snapshot(cookie)).json()).entries[key].liked,true);
  assert.equal((await (await snapshot()).json()).entries[key].liked,false);
  assert.equal((await (await snapshot(cookie)).json()).entries[key2],undefined);
  assert.equal((await send(path,{post:'/expressions/not-published-test',action:'like'},cookie)).status,400);
  assert.equal((await send(path,{post:'/blog/posts/test.html',action:'like'},cookie)).status,400);
  assert.equal((await send('/api/likes',{post:key,action:'like'},cookie)).status,400);
  assert.equal((await send(path,{post:key,action:'unlike'},cookie,'https://example.org')).status,403);
  assert.deepEqual(await (await send('/api/likes',{post:'/blog/posts/test.html',action:'like'},cookie)).json(),{likes:1,liked:true});
  assert.deepEqual(await (await send(path,{post:key,action:'unlike'},cookie)).json(),{likes:0,liked:false});
  assert.deepEqual(await (await snapshot(cookie)).json(),{entries:{}});
});
