// Entry program for the make.fun bounty boost-x-daily-20261230-2000
// ("Boost make.fun's newest posts on X"). Node 22, standard library only,
// no network.
//
// What gets scored is the four posts on X, not anything this program writes:
// the house reads the addresses in POSTS.json and follows them on X. The
// program's job is to prove POSTS.json is sound and stage it for the
// grader's output directory, exiting 0 on success and 1 on a bad list.
// Two consecutive runs must produce identical bytes both times.
//
// Run it outside the grader's container with the two MAKEFUN_* directories
// standing in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const repoDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const listPath = join(repoDir, 'POSTS.json');
const postForm = /^https:\/\/x\.com\/hanyelbegermy\/status\/\d{15,20}$/;

function loadPostList() {
  const raw = JSON.parse(readFileSync(listPath, 'utf8'));
  const list = raw?.posts;
  if (!Array.isArray(list) || list.length === 0 || list.length > 4) {
    throw new Error('the file must hold {"posts": [...]} with one to four addresses');
  }
  for (const one of list) {
    if (typeof one !== 'string' || !postForm.test(one)) {
      throw new Error(`address out of the required form: ${String(one)}`);
    }
  }
  if (new Set(list).size !== list.length) {
    throw new Error('the same address appears twice');
  }
  return list;
}

mkdirSync(outDir, { recursive: true });
let list;
try {
  list = loadPostList();
} catch (problem) {
  console.error(`refusing to stage POSTS.json: ${(problem as Error).message}`);
  process.exit(1);
}
try {
  copyFileSync(listPath, join(outDir, 'POSTS.json'));
  console.log(`staged ${list.length} post addresses from ${listPath}`);
} catch (problem) {
  console.error(`staging failed: ${(problem as Error).message}`);
  process.exit(1);
}
