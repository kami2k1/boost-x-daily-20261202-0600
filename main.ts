// Entry program for make.fun's "Boost make.fun's newest posts on X" bounty
// (boost-x-daily-20261202-0600, program/v1, Node 22+, standard library only).
//
// What the entry is: four quote posts on X from one public account
// (@kami2k1_dev), each quoting a different one of @makefunai's newest posts,
// each carrying make.fun or @makefunai and the entrant's play code in its own
// words, with that account's like on each answered make.fun post. The posts
// themselves are the entry; this program only hands in their addresses.
//
// What this program does, deterministically and with no network or clock:
//   1. Reads POSTS.json from the bot directory and checks its shape: an
//      object with a "posts" array of 1 to 4 addresses, each of the form
//      https://x.com/<handle>/status/<digits> (twitter.com also passes),
//      all from one handle, no address twice.
//   2. Copies POSTS.json byte for byte to <output>/POSTS.json.
//   3. Writes <output>/report.json: the handle, the post ids in the order
//      given, and one validation line per post. Nothing in it varies between
//      runs, so two runs write the same bytes.
// Any failure prints a message to stderr and exits 1, so a bad list never
// passes as a good run.
//
// Run it the way the grader does:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const MAX_POSTS = 4;

const ADDRESS = /^https:\/\/(x\.com|twitter\.com)\/([A-Za-z0-9_]+)\/status\/([0-9]+)$/;

function fail(message: string): never {
  console.error(`POSTS.json invalid: ${message}`);
  process.exit(1);
}

const raw = (() => {
  try {
    return readFileSync(join(BOT_DIR, 'POSTS.json'), 'utf8');
  } catch (err) {
    fail(`could not be read from ${BOT_DIR}: ${(err as Error).message}`);
  }
})();

let parsed: unknown;
try {
  parsed = JSON.parse(raw as string);
} catch (err) {
  fail(`is not valid JSON: ${(err as Error).message}`);
}

const posts = (parsed as { posts?: unknown }).posts;
if (!Array.isArray(posts)) fail('top level must be an object with a "posts" array');
if (posts.length < 1 || posts.length > MAX_POSTS) {
  fail(`must name 1 to ${MAX_POSTS} posts, found ${posts.length}`);
}

const seen = new Set<string>();
let handle: string | null = null;
const ids: string[] = [];
for (const post of posts as unknown[]) {
  if (typeof post !== 'string') fail('every post address must be a string');
  const match = ADDRESS.exec(post);
  if (!match) fail(`not a post address: ${post}`);
  if (match[3].length < 15) fail(`post id too short to be real: ${match[3]}`);
  if (handle === null) handle = match[2];
  if (match[2] !== handle) fail(`mixed handles: ${match[2]} is not ${handle}`);
  if (seen.has(post)) fail(`address listed twice: ${post}`);
  seen.add(post);
  ids.push(match[3]);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
try {
  copyFileSync(join(BOT_DIR, 'POSTS.json'), join(OUTPUT_DIR, 'POSTS.json'));
} catch (err) {
  fail(`could not be copied to ${OUTPUT_DIR}: ${(err as Error).message}`);
}

const report = {
  account: handle,
  competition: 'boost-x-daily-20261202-0600',
  post_count: posts.length,
  post_ids: ids,
  valid: true,
  checks: ids.map((id) => `post ${id} is a well-formed x.com status address`),
};
writeFileSync(join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
