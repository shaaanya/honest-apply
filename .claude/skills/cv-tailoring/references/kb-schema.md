# Knowledge Base Schema

Two files under `knowledge_base/` form the authoritative career record.
`profile.yaml` holds current facts and their claim limits; `notes.md` holds
preferences, narrative context and clarification history. Historical CVs,
messages, public profiles and demand ideas are not independent career evidence.

Both files are gitignored. `*.example.*` files next to them show the shape with
a fictional candidate and are never evidence for a real application.

## `profile.yaml`

Structured, machine-parseable facts. Top-level keys:

| Key | Shape | Notes |
|---|---|---|
| `identity` | object | name, legal_name, location, email, phone, linkedin, portfolio, languages (list), work_authorization |
| `education` | list of objects | degree, institution, location, start, end, status (`completed`/`in_progress`/`not_completed`), gpa, honors, topics (list) |
| `experience` | list of objects | title, company, location, start, end, tech (list), achievements (list of `{description, metric}`) |
| `projects` | list of objects | name, date, description, tech (list), outcome |
| `skills` | object | primary, secondary, domain, tools — each a list |
| `certifications` | list | |
| `publications` | list | |
| `awards` | list | |

`status: not_completed` on education must never be dropped or reworded into
something that reads as an awarded degree — this is a factual-integrity
constraint, not a style choice.

`publications`, `awards`, `skills.domain`, `identity.languages`, and
`identity.legal_name` are collected during init but may not appear in
every tailored output — they're captured for completeness and future use,
not every field needs a template slot.

`achievements[].metric` is only ever filled with a metric that genuinely
exists in what the candidate told Claude. An achievement with no real
metric keeps `metric: ""` — the tailoring step handles that case per
`tailoring.md`, it does not invent a number here.

`projects` follows the same don't-invent rule: an empty `projects` list
stays empty rather than being padded with invented entries.

## `notes.md`

Narrative facts that don't fit a schema: behavioral profile, what excites
the candidate, target sectors, deal-breakers, and a dated log of every
clarifying-question answer ever given.

## Update rule

Any fact learned during **any** step — init or a later gap-filling question
mid-pipeline — is written back to the correct file immediately, in the same
turn it's learned, before the step that surfaced it continues. This is what
makes the "never ask twice" guarantee real: if it isn't written back before
moving on, it doesn't count as known.

For a correction, update the affected current entry as well as the dated log.
Do not leave a false current claim in `profile.yaml` and expect a later note
to repair it at generation time. Keep superseded context clearly labelled.
Do not silently select the latest of contradictory dates, titles, metrics,
ownership or disclosure permissions. Ask if the conflict affects this output;
otherwise omit the disputed claim and report the limitation. Confirmation
that an event happened does not lift an earlier confidentiality restriction.

Keep meaningful limits beside the fact, within existing fields: personal vs
team contribution, prototype vs production, direct vs adjacent skill, academic
vs professional work, metric scope/approximation and permission to disclose.
An unknown number stays unknown. Preserve code-verified vs candidate-confirmed
provenance already present; do not label extracted or inferred detail confirmed.

Keep general writing preferences in the current section of `notes.md`;
application-specific title, salary or positioning decisions stay scoped to
that application. Store representative corrections in the existing gold set,
not duplicate factual claims in a new master profile or memory system.

Nothing is ever added to either file without the candidate having actually
said it. Silence or an inferred guess is not a basis for a KB entry.
