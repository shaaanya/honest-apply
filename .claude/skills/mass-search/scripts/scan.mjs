// Harvest ATS board slugs (repo + Common Crawl, cached), scan public Ashby/Greenhouse/Lever job APIs, write hits.json.
// usage: node scan.mjs --out DIR --title REGEX [--refresh-slugs] [--limit N]
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { homedir } from 'os';
import { fileURLToPath } from 'url';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : (process.argv[i + 1]?.startsWith('--') || i + 1 >= process.argv.length ? true : process.argv[i + 1]); };
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const OUT = path.resolve(arg('out', '.'));
const CACHE = path.join(REPO, 'job_search/leads/.slugs');
const LIMIT = Number(arg('limit', 0));
const T = arg('title', null);
if (!T || T === true) { console.error('--title REGEX is required (the role to search for). No default.'); process.exit(1); }
const TITLE = new RegExp(T, 'i');

const NPX = path.join(homedir(), '.npm/_npx');
const pwDir = (fs.existsSync(NPX) ? fs.readdirSync(NPX) : []).map(d => `${NPX}/${d}/node_modules`).find(p => fs.existsSync(p + '/playwright-core'));
if (!pwDir) throw new Error('playwright-core not found under ~/.npm/_npx. Run: npx -y playwright-core --version');
const { chromium } = createRequire(pwDir + '/')('playwright-core');

fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(CACHE, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const req = (await browser.newContext()).request;
const get = async (url, tries = 3) => {
  for (let i = 0; i < tries; i++) {
    try { const r = await req.get(url, { timeout: 30000 }); if (r.status() === 429 || r.status() >= 500) { await sleep(2000 * (i + 1)); continue; } return r; }
    catch { await sleep(1500 * (i + 1)); }
  }
  return null;
};

// ---- slugs (cached; Common Crawl only when cache missing or --refresh-slugs)
const slugs = { ashby: new Set(), greenhouse: new Set(), lever: new Set() };
const add = (k, s) => { s = decodeURIComponent(s || '').toLowerCase(); if (/^[a-z0-9][a-z0-9._-]{1,60}$/.test(s) && !['embed', 'jobs', 'api'].includes(s)) slugs[k].add(s); };
for (const k in slugs) { const f = `${CACHE}/${k}.txt`; if (fs.existsSync(f)) fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).forEach(s => slugs[k].add(s)); }
const fresh = arg('refresh-slugs', false) || slugs.ashby.size < 500;
// repo links always (cheap)
const grep = (spawnSync('grep', ['-rhoE', '(ashbyhq\\.com|lever\\.co|greenhouse\\.io)/[A-Za-z0-9._/?=-]+', ...['job_search', 'applications', 'knowledge_base'].map(d => path.join(REPO, d))], { encoding: 'utf8', maxBuffer: 1 << 28 }).stdout || '').split('\n');
for (const l of grep) {
  const m = l.match(/^(ashbyhq\.com|lever\.co|greenhouse\.io)\/(?:embed\/job_board\?for=)?([^/?]+)/);
  if (m) add(m[1].startsWith('ashby') ? 'ashby' : m[1].startsWith('lever') ? 'lever' : 'greenhouse', m[2]);
}
if (fresh) {
  const cc = await get('https://index.commoncrawl.org/collinfo.json');
  const idx = cc ? (await cc.json()).slice(0, 6).map(x => x['cdx-api']) : [];
  const patterns = [
    ['ashby', 'jobs.ashbyhq.com/*', /jobs\.ashbyhq\.com\/([^/?#"]+)/],
    ['greenhouse', 'boards.greenhouse.io/*', /boards\.greenhouse\.io\/([^/?#"]+)/],
    ['greenhouse', 'job-boards.greenhouse.io/*', /job-boards\.greenhouse\.io\/([^/?#"]+)/],
    ['lever', 'jobs.lever.co/*', /jobs\.lever\.co\/([^/?#"]+)/],
  ];
  for (const api of idx) {
    for (const [k, pat, re] of patterns) {
      const np = await get(`${api}?url=${encodeURIComponent(pat)}&showNumPages=true&output=json`);
      if (!np || np.status() !== 200) continue;
      let pages = 1; try { pages = (await np.json()).pages || 1; } catch {}
      for (let p = 0; p < Math.min(pages, 40); p++) {
        const r = await get(`${api}?url=${encodeURIComponent(pat)}&fl=url&output=text&page=${p}`);
        if (!r || r.status() !== 200) continue;
        for (const line of (await r.text()).split('\n')) { const m = line.match(re); if (m) add(k, m[1]); }
        await sleep(300);
      }
      console.log('cc', k, pat, 'now', slugs[k].size);
    }
    if (slugs.ashby.size > 6000 && idx.indexOf(api) >= 2) break;
  }
}
for (const k in slugs) fs.writeFileSync(`${CACHE}/${k}.txt`, [...slugs[k]].join('\n'));
console.log('slugs', Object.fromEntries(Object.entries(slugs).map(([k, v]) => [k, v.size])));

// ---- scan
const jobs = [];
const cap = s => LIMIT ? [...s].slice(0, LIMIT) : [...s];
for (const s of cap(slugs.ashby)) jobs.push(['ashby', s, `https://api.ashbyhq.com/posting-api/job-board/${s}?includeCompensation=true`]);
for (const s of cap(slugs.greenhouse)) jobs.push(['greenhouse', s, `https://boards-api.greenhouse.io/v1/boards/${s}/jobs?content=true`]);
for (const s of cap(slugs.lever)) jobs.push(['lever', s, `https://api.lever.co/v0/postings/${s}?mode=json`]);
const strip = h => (h || '').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ');
const norm = (k, s, j) => {
  if (k === 'ashby') return { src: k, org: s, title: j.title, loc: [j.location, ...(j.secondaryLocations || []).map(x => x.location)].filter(Boolean).join(' | '), remote: j.isRemote, url: j.jobUrl, comp: j.compensation?.compensationTierSummary || '', desc: j.descriptionPlain || '' };
  if (k === 'greenhouse') return { src: k, org: s, title: j.title, loc: j.location?.name || '', url: j.absolute_url, desc: strip(j.content) };
  return { src: k, org: s, title: j.text, loc: j.categories?.location || '', commit: j.categories?.commitment, url: j.hostedUrl, desc: j.descriptionPlain || '' };
};
const hits = []; let qi = 0, done = 0, ok = 0;
const worker = async () => {
  while (qi < jobs.length) {
    const [k, s, url] = jobs[qi++];
    const r = await get(url, 2); done++;
    if (done % 500 === 0) console.log(`scan ${done}/${jobs.length} ok=${ok} hits=${hits.length}`);
    if (!r || r.status() !== 200) continue;
    let d; try { d = await r.json(); } catch { continue; }
    const list = k === 'lever' ? d : d.jobs;
    if (!Array.isArray(list)) continue;
    ok++;
    for (const j of list) { const n = norm(k, s, j); if (TITLE.test(n.title)) hits.push(n); }
    await sleep(120 + Math.random() * 200);
  }
};
await Promise.all(Array.from({ length: 6 }, worker));
fs.writeFileSync(`${OUT}/hits.json`, JSON.stringify(hits));
console.log('DONE boards ok', ok, 'of', jobs.length, 'hits', hits.length, '->', `${OUT}/hits.json`);
await browser.close();
