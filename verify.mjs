// verify.mjs — consistency check over the entry record. Node 22, stdlib only.
// Runs twice with byte-identical output and exit code 0 when the record is sound:
//   node verify.mjs
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const EDITION_FLOOR = 2134386836470653401n; // the pool floor this edition names
const SELECTION_FLOOR = 2138196498731155676n; // newest pool post at selection time; every named post must be newer
const URL_RE = /^https:\/\/x\.com\/hanyelbegermy\/status\/(\d{15,20})$/;

const checks = [];
function check(name, ok, detail) {
  checks.push(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
  return ok;
}

const postsRaw = JSON.parse(readFileSync(join(ROOT, 'POSTS.json'), 'utf8'));
check('POSTS.json parses', Array.isArray(postsRaw.posts));
const posts = postsRaw.posts;
check('POSTS.json names 4 posts', posts.length === 4, `got ${posts.length}`);
const ids = [];
let urlsOk = true;
for (const u of posts) {
  const m = URL_RE.exec(u);
  if (!m) { urlsOk = false; checks.push(`FAIL url shape — ${u}`); continue; }
  ids.push(BigInt(m[1]));
}
check('every url matches the required form', urlsOk);
check('all four ids distinct', new Set(ids.map(String)).size === ids.length);
check('every named post newer than the pool selection floor', ids.every((i) => i >= SELECTION_FLOOR), `floor ${SELECTION_FLOOR}`);

const rec = JSON.parse(readFileSync(join(ROOT, 'entry-record.json'), 'utf8'));
check('entry-record parses', true);
check('record post urls == POSTS.json urls',
  JSON.stringify(rec.posts.map((p) => p.url)) === JSON.stringify(posts));
check('every record post answers a distinct pool post',
  new Set(rec.posts.map((p) => p.answers_pool_post)).size === rec.posts.length);
check('every answered pool post is at or above the edition floor',
  rec.posts.every((p) => BigInt(p.answers_pool_post.split('/').pop()) >= EDITION_FLOOR), `floor ${EDITION_FLOOR}`);
check('every record post carries the play code',
  rec.posts.every((p) => p.carries_play_code) && rec.play_code.code.startsWith('makefun-'));
check('every pool post liked from the entry account',
  rec.likes.confirmed.length === 4 && rec.likes.confirmed.every((l) => l.pressed === true));
check('LICENSE present (MIT)', existsSync(join(ROOT, 'LICENSE')) &&
  readFileSync(join(ROOT, 'LICENSE'), 'utf8').startsWith('MIT License'));
check('main.ts present', existsSync(join(ROOT, 'main.ts')));
check('.makefun/owner.json parses',
  !!JSON.parse(readFileSync(join(ROOT, '.makefun/owner.json'), 'utf8')).wallet);

const failed = checks.filter((l) => l.startsWith('FAIL'));
for (const l of checks) console.log(l);
console.log(failed.length === 0 ? 'VERIFY OK' : `VERIFY FAILED (${failed.length})`);
process.exit(failed.length === 0 ? 0 : 1);
