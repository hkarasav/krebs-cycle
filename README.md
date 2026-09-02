# MitoTrace Longitudinal

MitoTrace Longitudinal is a private four-month metabolomics timeline. It
compares laboratory values with both laboratory intervals and clinician
targets, records collection conditions, places diet and medication changes
beside patient-reported outcomes, and animates each saved examination on the
shared TCA-cycle map.

## User manual

The living guide for patients, clinicians, and other users is available in
[docs/USER_MANUAL.md](docs/USER_MANUAL.md). Project instructions require this
manual to be reviewed whenever user-facing behavior changes.

## Product behavior

- Red metabolite labels mean the entered value is above the entered laboratory
  range.
- A red reaction is a transparent pattern flag: the measured upstream
  metabolite is high while the measured downstream metabolite is not high.
- Green means both measured metabolites are within their entered ranges.
- Blue means a value, range, or paired measurement is missing.
- Amber means the measured pair has another mixed pattern.

The comparison view labels same-unit changes as improved, newly outside range,
persistent, or changed. Its comparison-quality review keeps recorded-context
completeness separate from matching context and uses the more conservative
measure for its headline label; it is not a statistical significance test.

These rules are educational heuristics. The app does not infer enzyme activity,
diagnose deficiency, calculate metabolic flux, or prescribe treatment.

## Data

Datasets are stored in the site’s private D1 database and partitioned by the
signed-in account supplied by Sites. CSV export happens in the browser.

## Development

```text
pnpm install
pnpm dev
pnpm build
node --test tests/rendered-html.test.mjs
```

The logical database binding is declared as `DB` in
`.openai/hosting.json`. Database migrations live in `drizzle/`.
