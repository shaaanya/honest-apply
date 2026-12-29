---
name: mass-search
description: >
  Use for /mass-search or when asked to find many job openings at once. Harvests
  Ashby, Greenhouse and Lever company boards, scans their public job APIs for
  the job titles you ask for,
  filters and ranks the hits, and writes batches of 20 to
  job_search/leads/<date>/batches.md. Search only; applying is the cv-tailoring skill.
allowed-tools: Bash, Read, Write, Edit, Grep, Glob
---

# mass-search

Find early-career roles across thousands of ATS boards with no login and no scraping of HTML.
Output feeds `cv-tailoring` batch apply ("apply batch 1 from job_search/leads/<date>/batches.md").

## Run

1. The role is required, there is no default. If the user gave no role, ask what to search for (role titles, seniority, max years) and stop. Turn the role into a title regex (include synonyms, e.g. `forward[- ]deployed|deployment strategist`) and confirm it in one line. Pick `OUT=job_search/leads/$(date +%F)`. Other rank args: `--years N` (default 2), `--batch N` (default 20), `--loc REGEX`, `--keep-german`.
2. Scan (about 10 to 20 min on a full run, run in background):
   `node .claude/skills/mass-search/scripts/scan.mjs --out $OUT --title 'REGEX' [--refresh-slugs]`
   Slugs are cached in `job_search/leads/.slugs/`; Common Crawl harvest only runs on first use or `--refresh-slugs`. Use `--limit 50` for a smoke test.
3. Rank:
   `node .claude/skills/mass-search/scripts/rank.mjs --in $OUT/hits.json --out $OUT`
   Drops senior/lead/intern/grad-scheme titles, non-Europe/remote/US locations, German-required (unless `--keep-german`), clearance, years above the cap, and anything already listed in an earlier `job_search/leads/*/batches.md`.
4. Read the top of `$OUT/batches.md`, spot-check 3 to 5 rows for fit, then keep `$OUT/batches.md`: later runs read it to skip roles already listed.
5. Tell the user: counts, number of batches, top 5 rows, and ask which batch to apply. Do not start applying unasked.

## Rules

- Public APIs only, 6 workers, jittered delay, headless Chrome through playwright-core. Never touch the user's open Chrome or the Playwright MCP browser.
- Title-only screening is coarse. Before filling a form, read the JD requirements (see cv-tailoring batch flow) and skip roles whose essentials the knowledge base does not support.
- Flags in the table: S = JD mentions sponsorship or relocation, N = limits to existing right to work. N rows rank lower but are not removed. Check `identity.work_authorization` in the knowledge base before treating either flag as relevant.
- Scanner needs Google Chrome and playwright-core under `~/.npm/_npx`. If missing: `npx -y playwright-core --version`.
