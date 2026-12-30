// boost-x-entry-20261230-2000 — entry program for the make.fun bounty
// boost-x-daily-20261230-2000. Node 22, standard library only, no network.
//
// The entry is the four X posts themselves. POSTS.json at the repository root
// names them in the list form the bounty requires. This program validates that
// list, copies POSTS.json from the repository to the output directory and exits
// 0: the house reads POSTS.json from the repository and reads the posts and
// their counts from X, and nothing this program writes is scored. It must run
// twice and finish with exit code 0 each time, writing the same bytes both
// times. A malformed list fails fast instead of copying garbage forward.
//
// Revision note (v2): the first pass only checked the list shape; this one
// also checks every address against the required post form (one public X
// account, numeric status id, no duplicates) before anything is copied.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR stand
// in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const POST_URL_RE = /^https:\/\/x\.com\/hanyelbegermy\/status\/\d{15,20}$/;

mkdirSync(OUTPUT_DIR, { recursive: true });
const src = join(BOT_DIR, 'POSTS.json');

try {
  const parsed = JSON.parse(readFileSync(src, 'utf8'));
  if (!Array.isArray(parsed.posts) || parsed.posts.length < 1 || parsed.posts.length > 4) {
    throw new Error('expected {"posts": [1 to 4 urls]}');
  }
  const bad = parsed.posts.find((u: unknown) => typeof u !== 'string' || !POST_URL_RE.test(u));
  if (bad !== undefined) {
    throw new Error(`post address is not of the required form: ${String(bad)}`);
  }
  const ids = parsed.posts.map((u: string) => u.split('/').pop());
  if (new Set(ids).size !== ids.length) {
    throw new Error('post addresses are not distinct');
  }
} catch (err) {
  console.error(`POSTS.json is not a valid post list at ${src}: ${(err as Error).message}`);
  process.exit(1);
}

try {
  copyFileSync(src, join(OUTPUT_DIR, 'POSTS.json'));
  console.log(`copied POSTS.json to ${OUTPUT_DIR}`);
} catch (err) {
  console.error(`POSTS.json could not be copied from ${BOT_DIR}: ${(err as Error).message}`);
  process.exit(1);
}
