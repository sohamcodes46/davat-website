// After `astro build`, prefix root-relative links (/img, /frames, page links)
// with BASE_PATH so the static site works from a sub-folder such as GitHub Pages.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, extname } from 'node:path';

const base = (process.env.BASE_PATH || '/').replace(/\/$/, '');
if (!base) { console.log('[rebase] BASE_PATH not set, nothing to do'); process.exit(0); }
const b = base.slice(1); // e.g. "davat-website"

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* walk(p); else yield p;
  }
}

let changed = 0;
for await (const file of walk('dist')) {
  const ext = extname(file);
  if (!['.html', '.js', '.css'].includes(ext)) continue;
  const src = await readFile(file, 'utf8');
  let out = src;
  if (ext === '.html') {
    // attribute values starting with a single "/" (not "//" and not already rebased)
    out = out.replace(new RegExp(`(=")\\/(?!\\/|${b}\\/|${b}")`, 'g'), `$1${base}/`);
  }
  // string literals in scripts pointing at our static folders
  out = out.replace(new RegExp(`(["'\`])\\/(img|frames)\\/`, 'g'), `$1${base}/$2/`);
  if (out !== src) { await writeFile(file, out); changed++; }
}
console.log(`[rebase] prefixed paths with ${base} in ${changed} files`);
