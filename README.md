# job-application-skills

Claude Code skills for finding jobs and applying to them. Claude tailors your CV
to a vacancy, writes the letter, and fills in the application form. It works only
from facts you have given it, and it never presses Submit.

## What it does

| Skill | Purpose |
|---|---|
| `cv-tailoring` | Compares a job description with your career facts, then writes a one-page CV, letters, recruiter messages and form answers. Fills forms in the browser and leaves them open for you to check and submit. Handles several jobs in one run. |
| `mass-search` | Scans public Ashby, Greenhouse and Lever job boards for the titles you ask for, then ranks the results in batches. |

Two agents support them. `skill-auditor` reviews an application or the skills
themselves. `cv-research` looks up current CV and hiring practice.

## How it stays honest

- Your facts live in `knowledge_base/`. A claim that is not there does not go in
  the CV.
- Each job requirement is marked Met, Partial or Missing. Gaps are reported to
  you, not hidden, and there is no invented "ATS score".
- `lint-message.mjs` catches stock phrases and common signs of AI writing.
- `verify-ats.mjs` checks that text can be extracted from the final PDF and that
  the standard sections are there. It does not predict what an employer's
  system will do.

## Requirements

- [Claude Code](https://code.claude.com/docs)
- Node.js 18 or later
- A TeX distribution with `xelatex` and `pdflatex` (TeX Live or MacTeX)
- Poppler, for `pdftotext`, `pdfinfo` and `pdftoppm`
- For form filling, the Playwright plugin. In Claude Code, run
  `/plugin install playwright@claude-plugins-official`
- For `mass-search`, Google Chrome and a cached `playwright-core`. Run
  `npx -y playwright-core --version` once

The scripts have been run on macOS only.

## Set up

```bash
git clone https://github.com/shaaanya/job-application-skills.git
cd job-application-skills
cp knowledge_base/profile.example.yaml knowledge_base/profile.yaml
cp knowledge_base/notes.example.md knowledge_base/notes.md
claude
```

The example files describe a fictional person. Replace them by hand, or give
Claude your current CV and ask it to fill in the knowledge base.

## Use

Ask in plain words:

- `Tailor my CV to this job: <URL>`
- `How well do I fit this role? <URL>`
- `Write a short message to the recruiter for this job: <URL>`
- `Apply to these: <URL> <URL> <URL>`
- `/mass-search junior data engineer, remote in Europe`

Each application is saved in `applications/<date>/<company>/<role>/`. Claude
shows you the documents before it touches a form.

## Your data

`.gitignore` excludes `knowledge_base/` (except the examples), `applications/`,
`job_search/` and `Docs/`. If you want your own history in git, use a private
repository.

The files stay on your machine, but Claude reads them, so their contents go to
Anthropic as part of your Claude Code session. Filling in a form also puts your
details on that employer's site, and some sites save drafts before you submit.

## Make it yours

The writing rules are opinionated: no colons or em dashes in letters, a one-page
CV, and no summary section. Change them here:

- `references/message-craft.md` and `references/tailoring.md` for style
- `scripts/lint-message.mjs` for the checks
- `references/gold/cases.json` for examples of drafts you approved or rejected
- `templates/` for the LaTeX layout

These paths are inside `.claude/skills/cv-tailoring/`. The search filters are at
the top of `.claude/skills/mass-search/scripts/rank.mjs`. By default they drop
senior roles, roles asking for more than two years of experience, roles that
require German, and on-site roles outside a preset list of locations. The
`--years`, `--keep-german` and `--loc` options adjust the last three.

The writing and lint rules cover English and Russian.

After a change, run the self-tests:

```bash
node .claude/skills/cv-tailoring/scripts/lint-message.mjs --selftest
node .claude/skills/cv-tailoring/scripts/verify-ats.mjs --self-test
```

## Licence

MIT. See [LICENSE](LICENSE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
