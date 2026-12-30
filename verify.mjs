// verify.mjs — internal-consistency pass over this entry's record files.
// Node 22, standard library only; no network. Run it twice: both runs must
// print the same bytes and exit 0 while the record is sound.
//   node verify.mjs
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const EDITION_FLOOR = 2134386836470653401n; // the pool floor this edition names
const PICKED_NEWEST = 2138196498731155676n; // newest pool post at selection time
const POST_FORM = /^https:\/\/x\.com\/hanyelbegermy\/status\/(\d{15,20})$/;

const results = [];
const note = (name, pass, extra) =>
  results.push(`${pass ? 'pass' : 'FAIL'} ${name}${extra ? ` (${extra})` : ''}`);

let posts = [];
let listOk = false;
try {
  const parsed = JSON.parse(readFileSync(join(here, 'POSTS.json'), 'utf8'));
  posts = parsed.posts;
  listOk = Array.isArray(posts);
  note('POSTS.json holds a post list', listOk);
} catch (e) {
  note('POSTS.json holds a post list', false, String(e));
}

const seen = new Set();
let formOk = listOk;
for (const one of Array.isArray(posts) ? posts : []) {
  const m = POST_FORM.exec(one);
  if (!m) { formOk = false; results.push(`FAIL address out of form (${one})`); continue; }
  seen.add(BigInt(m[1]));
}
note('every address matches the required form', formOk);
note('four distinct addresses', Array.isArray(posts) && posts.length === 4 && seen.size === 4);
note('every address postdates the newest picked pool post',
  [...seen].every((id) => id >= PICKED_NEWEST), `floor ${PICKED_NEWEST}`);

let rec = null;
try {
  rec = JSON.parse(readFileSync(join(here, 'entry-record.json'), 'utf8'));
  note('entry-record.json parses', true);
} catch (e) {
  note('entry-record.json parses', false, String(e));
}

if (rec) {
  note('record answers match POSTS.json one for one',
    JSON.stringify((rec.answers || []).map((a) => a.post)) === JSON.stringify(posts));
  note('each answer ties to a different pool post',
    new Set((rec.answers || []).map((a) => a.answers)).size === (rec.answers || []).length);
  note('every tied pool post sits at or above the edition floor',
    (rec.answers || []).every((a) => BigInt(a.answers.split('/').pop()) >= EDITION_FLOOR));
  note('every answer carries the play code',
    (rec.answers || []).every((a) => a.carries && a.carries.play_code === true) &&
    typeof rec.play_code?.code === 'string' && rec.play_code.code.startsWith('makefun-'));
  const likes = rec.likes?.each_confirmed || [];
  note('all four pool posts were liked and read back as pressed',
    likes.length === 4 && likes.every((l) => l.aria_pressed === true));
}

note('LICENSE present', existsSync(join(here, 'LICENSE')));
note('main.ts present', existsSync(join(here, 'main.ts')));
try {
  const owner = JSON.parse(readFileSync(join(here, '.makefun/owner.json'), 'utf8'));
  note('owner claim names a wallet', typeof owner.wallet === 'string' && owner.wallet.length > 20);
} catch (e) {
  note('owner claim names a wallet', false, String(e));
}

const failures = results.filter((l) => l.startsWith('FAIL'));
for (const line of results) console.log(line);
console.log(failures.length === 0 ? 'VERIFY OK' : `VERIFY FAILED (${failures.length})`);
process.exit(failures.length === 0 ? 0 : 1);
