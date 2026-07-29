# MitoTrace

MitoTrace is an animated, evidence-linked Krebs cycle explorer. It maps
laboratory values and their lab-specific reference ranges onto the shared TCA
cycle, while showing how carbohydrate, lipid, and protein carbon enters the
pathway.

## Product behavior

- Red metabolite labels mean the entered value is above the entered laboratory
  range.
- A red reaction is a transparent pattern flag: the measured upstream
  metabolite is high while the measured downstream metabolite is not high.
- Green means both measured metabolites are within their entered ranges.
- Blue means a value, range, or paired measurement is missing.
- Amber means the measured pair has another mixed pattern.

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
