// Filter + rank hits.json into ranked.json and batches.md (batches of 20). Skips roles already listed in earlier leads.
// usage: node rank.mjs --in hits.json --out DIR [--batch 20] [--years 2] [--loc REGEX (strict location match, ignores remote flag)] [--keep-german]
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const OUT = path.resolve(arg('out', '.'));
const hits = JSON.parse(fs.readFileSync(arg('in', `${OUT}/hits.json`)));
const BATCH = Number(arg('batch', 20)), MAXY = Number(arg('years', 2));

// seen: every URL already present in any earlier leads/*/batches.md or applications tree
const seen = new Set();
const leads = path.join(REPO, 'job_search/leads');
const seenKey = new Set();
for (const d of fs.existsSync(leads) ? fs.readdirSync(leads) : []) {
  const f = path.join(leads, d, 'batches.md');
  if (d === path.basename(OUT) || !fs.existsSync(f)) continue;
  const t = fs.readFileSync(f, 'utf8');
  for (const m of t.matchAll(/https?:\/\/[^\s|)]+/g)) seen.add(m[0]);
  for (const m of t.matchAll(/^\| \d+ \| ([^|]+?) \| ([^|]+?) \|/gm)) seenKey.add((m[1] + '|' + m[2]).toLowerCase());
}

const BAD_TITLE = /\b(senior|sr\.?|staff|principal|lead|head|director|manager|vp|intern(ship)?|working student|werkstudent|graduate|new grad|apprentice|trainee|co-?op|student)\b/i;
const GOOD_LOC = arg('loc') ? new RegExp(arg('loc'), 'i') : /remote|europe|emea|uk\b|united kingdom|london|ireland|dublin|berlin|munich|germany|paris|france|amsterdam|netherlands|spain|madrid|barcelona|lisbon|portugal|poland|warsaw|krakow|sweden|stockholm|denmark|copenhagen|finland|helsinki|switzerland|zurich|belgium|brussels|vienna|austria|prague|estonia|tallinn|latvia|riga|lithuania|vilnius|cyprus|georgia|tbilisi|serbia|belgrade|dubai|uae|qatar|singapore|new york|san francisco|us\b|united states|usa|canada/i;
const GERMAN = /(fluent|native|business[- ]level|c1|c2|verhandlungssicher)[^.]{0,40}german|german[^.]{0,40}(fluent|native|c1|c2|required|essential|must)|deutsch(kenntnisse)?[^.]{0,30}(flie|verhandlung|muttersprach)/i;
const SENIOR_DESC = /this is a senior role|senior-level|clearance|security clearance|\bDV\b|\bSC clearance/i;
const SPONSOR = /sponsor|relocation|relocate|visa support/i;
const NO_RIGHT = /(must|need to|require[sd]?)[^.]{0,40}(right to work|authori[sz]ed to work|eligible to work)|without (the need for )?sponsorship|unable to sponsor|cannot sponsor|no sponsorship/i;
const ENTRY = /\b(junior|jr\.?|associate|entry|early[- ]career|apprentice)\b/i;

const years = d => { const ys = [...d.matchAll(/(\d{1,2})\s*\+?\s*(?:-\s*\d{1,2}\s*)?(?:years?|yrs)\b/gi)].slice(0, 3).map(m => +m[1]); return ys.length ? Math.max(...ys) : null; };

const best = new Map();
for (const h of hits) {
  if (seen.has(h.url) || seenKey.has((h.org + '|' + h.title).toLowerCase())) continue;
  if (BAD_TITLE.test(h.title)) continue;
  if (!(arg('loc') ? GOOD_LOC.test(h.loc) : (h.remote || GOOD_LOC.test(h.loc)))) continue;
  if ((!process.argv.includes('--keep-german') && GERMAN.test(h.desc)) || SENIOR_DESC.test(h.desc)) continue;
  const y = years(h.desc);
  if (y !== null && y > MAXY) continue;
  const flag = NO_RIGHT.test(h.desc) ? 'N' : SPONSOR.test(h.desc) ? 'S' : '';
  const score = (ENTRY.test(h.title) ? 40 : 0) + (flag === 'S' ? 15 : 0) - (flag === 'N' ? 15 : 0) + (y === null ? 5 : 10 - y * 2) + (h.src === 'ashby' || h.src === 'greenhouse' ? 3 : 0);
  const key = (h.org + '|' + h.title).toLowerCase();
  const row = { ...h, desc: undefined, yrs: y, flag, score, locs: [h.loc] };
  const cur = best.get(key);
  if (!cur) best.set(key, row);
  else { cur.locs.push(h.loc); if (score > cur.score) Object.assign(cur, { ...row, locs: cur.locs }); }
}
const ranked = [...best.values()].sort((a, b) => b.score - a.score);
fs.writeFileSync(`${OUT}/ranked.json`, JSON.stringify(ranked));

const today = path.basename(OUT);
let md = `# Application batches ${today}\n\nRanked by entry-level title, sponsorship mention, stated years. Interns, grad schemes, senior titles${process.argv.includes('--keep-german') ? '' : ', German-required'} and already-listed roles dropped. Batches of ${BATCH}, run one at a time.\n`;
ranked.forEach((r, i) => {
  if (i % BATCH === 0) md += `\n## Batch ${i / BATCH + 1}\n\n| # | org | title | locations | yrs | flag | URL |\n|---|---|---|---|---|---|---|\n`;
  md += `| ${i + 1} | ${r.org} | ${r.title} | ${[...new Set(r.locs)].slice(0, 3).join(', ')} | ${r.yrs ?? '-'} | ${r.flag} | ${r.url} |\n`;
});
fs.writeFileSync(`${OUT}/batches.md`, md);
console.log(`hits ${hits.length} -> ranked ${ranked.length} (${Math.ceil(ranked.length / BATCH)} batches) -> ${OUT}/batches.md`);
