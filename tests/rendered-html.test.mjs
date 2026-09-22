import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

test('all three examination sections remain in a scrollable, keyboard-focusable drawer', async () => {
  const css=await readFile(new URL('../app/globals.css',import.meta.url),'utf8');
  const source=await readFile(new URL('../app/components/KrebsExplorer.tsx',import.meta.url),'utf8');
  const en=await readFile(new URL('../docs/USER_MANUAL.md',import.meta.url),'utf8');
  const el=await readFile(new URL('../docs/USER_MANUAL_EL.md',import.meta.url),'utf8');
  assert.match(css,/\.examination-backdrop\[open\]\s*\{[^}]*height:\s*100dvh;[^}]*overflow-y:\s*scroll;/);
  assert.match(css,/\.examination-backdrop\s*>\s*\.measurement-drawer\s*\{[^}]*height:\s*auto;[^}]*max-height:\s*none;[^}]*overflow:\s*visible;/);
  assert.match(source,/<ModalDrawer labelledBy="entry-title" scrollPage/);
  assert.match(css,/\.measurement-drawer\s*>\s*\*\s*\{\s*flex-shrink:\s*0;/);
  assert.match(source,/className="measurement-drawer"\s+tabIndex=\{0\}\s+aria-labelledby="entry-title"/);
  assert.equal((source.match(/className="context-entry-panel"/g)||[]).length,3);
  assert.ok(en.includes('share one scrollable examination panel'));
  assert.ok(el.includes('κοινό κυλιόμενο πλαίσιο'));
});

test('examination offers a persistent scroll slider independent of native scrollbar visibility', async () => {
  const source = await readFile(new URL('../app/components/ModalDrawer.tsx', import.meta.url), 'utf8');
  const css = await readFile(new URL('../app/globals.css', import.meta.url), 'utf8');
  const en = await readFile(new URL('../docs/USER_MANUAL.md', import.meta.url), 'utf8');
  const el = await readFile(new URL('../docs/USER_MANUAL_EL.md', import.meta.url), 'utf8');
  assert.match(source, /type="range"/);
  assert.match(source, /aria-orientation="vertical"/);
  assert.match(source, /new ResizeObserver\(update\)/);
  assert.match(source, /dialogRef\.current\?\.scrollTo/);
  assert.ok(source.includes('Scroll examination down'));
  assert.ok(source.includes('Θέση κύλισης εξέτασης'));
  assert.match(css, /\.examination-scroll-rail\s*\{[^}]*position: fixed;/);
  assert.ok(en.includes('dedicated visible blue scroll handle'));
  assert.ok(el.includes('ορατή μπλε λαβή κύλισης'));
});

test('treatment workflow is documented in both manuals and linked from the explorer', async () => {
  const en = await readFile(new URL('../docs/USER_MANUAL.md', import.meta.url), 'utf8');
  const el = await readFile(new URL('../docs/USER_MANUAL_EL.md', import.meta.url), 'utf8');
  const source = await readFile(new URL('../app/components/KrebsExplorer.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /href="\/treatment"/);
  assert.match(source, /Doctor’s plan & response/);
  const workspace = await readFile(new URL('../app/components/TreatmentWorkspace.tsx', import.meta.url), 'utf8');
  assert.match(workspace, /onClick=\{showExaminationPrescriptions\}/);
  assert.match(workspace, /if \(!select\(linkedPlans\.prescribed\[0\]\)\) return/);
  assert.ok(en.includes('Doctor’s prescriptions after this examination (count)'));
  assert.ok(el.includes('Συνταγές γιατρού μετά από αυτή την εξέταση (αριθμός)'));
  assert.match(source, /encodeURIComponent\(dataset.id\)/);
  for (const phrase of ['## Doctor’s plan & response', 'capsules, tablets, scoops, sachets, drops or mL', 'Unknown amounts are marked incomplete', 'Open this follow-up’s diet and supplements', 'snapshots', 'not shared between patients', 'eight or more examinations']) assert.ok(en.includes(phrase), phrase);
  for (const phrase of ['## Ιατρικό πλάνο και απόκριση', '73 προϊόντα', 'δεν κρυπτογραφούνται', 'ανώτατα όρια']) assert.ok(el.includes(phrase), phrase);
  for (const phrase of ['73 listed products', '659 structured ingredient entries', 'Original source / transcription notes', 'not live synchronisation', 'not reset or restored']) assert.ok(en.includes(phrase), phrase);
  for (const phrase of ['Serving explanation / source', 'half scoop is 1.2 g', 'unedited', '130 form details']) assert.ok(en.includes(phrase), phrase);
  assert.ok(el.includes('Διευκρίνιση μερίδας / πηγή'));
  assert.match(workspace, /supplementDoseBasis\(chosenRecord\.data\)/);
  assert.match(workspace, /Dose conversion:/);
  assert.match(workspace, /<datalist id=\{listId\}>/);
  assert.match(workspace, /findSupplementChoice\(choices,value\)/);
  assert.match(workspace, /window\.alert\(supplementDateMessage/);
  assert.match(workspace, /onClick=\{addSupplementPeriod\}/);
  assert.match(workspace, /defaultSupplementStart\(plan\.entries, baselineDate\)/);
  assert.match(workspace, /<SupplementPhoto product=\{product\} \/>/);
  const treatmentCss = await readFile(new URL('../app/treatment.css', import.meta.url), 'utf8');
  assert.match(treatmentCss, /\.treatment-plan-product \.supplement-photo-frame\s*\{[^}]*320px/);
  assert.match(workspace, /className="treatment-notice treatment-serving-notice"/);
  assert.match(workspace, /className="treatment-supplement-fields"/);
  assert.match(workspace, /Total micronutrients/);
  assert.match(workspace, /planIngredientTotals\(totalsPlan, nutrientTotalsDate\)/);
  assert.match(workspace, /EU adult NRV coverage \(prescribed\)/);
  assert.match(workspace, /euAdultNrvCoverage\(row\.name, row\.prescribedTotal, row\.unit\)/);
  assert.match(workspace, /NRV coverage is the prescribed amount per day divided by the EU adult NRV/);
  assert.match(workspace, /NRV means Nutrient Reference Value/);
  assert.match(workspace, /Vitamin aliases use familiar names such as Vitamin B3/);
  assert.match(workspace, /Label sub-rows explicitly included in a parent nutrient total are not counted again/);
  assert.match(workspace, /1 mcg = 40 IU/);
  assert.match(workspace, /NIH ODS — Niacin \(Vitamin B3\)/);
  assert.match(workspace, /EU Regulation 1169\/2011, Annex XIII/);
  assert.match(workspace, /labelledBy="nutrient-totals-title"/);
  assert.match(workspace, /list="nutrient-total-options"/);
  assert.match(workspace, /visibleNutrientTotals/);
  assert.match(treatmentCss, /\.treatment-serving-notice\s*\{[^}]*font-size:\s*\.82rem/);
  assert.match(treatmentCss, /\.treatment-supplement-fields\s*\{[^}]*flex-direction:\s*column/);
  assert.ok(en.includes('fields stack'));
  assert.ok(el.includes('το ένα κάτω από το άλλο'));
  assert.ok(en.includes('Vitamin aliases are displayed with familiar names'));
  assert.ok(el.includes('Τα συνώνυμα βιταμινών εμφανίζονται με οικεία ονόματα'));
  assert.ok(en.includes('different forms remain in adjacent rows'));
  assert.ok(el.includes('διαφορετικές μορφές παραμένουν σε διαδοχικές γραμμές'));
  assert.ok(en.includes('Vitamins are listed first'));
  assert.ok(el.includes('Οι βιταμίνες εμφανίζονται πρώτες'));
  assert.ok(en.includes('more than 16 times the area'));
  assert.ok(en.includes('Choose an autocomplete suggestion'));
  assert.ok(el.includes('πρόταση αυτόματης συμπλήρωσης'));
  assert.ok(en.includes('Existing saved plans retain their original serving-based dose fields and calculations'));
  assert.ok(en.includes("start and end dates default to the first supplement period's valid dates"));
  assert.ok(en.includes('The first supplement period starts with the examination date by default'));
  assert.ok(el.includes('ημερομηνίες της πρώτης περιόδου'));
  assert.ok(el.includes('Τα υπάρχοντα αποθηκευμένα πλάνα διατηρούν'));
});

test('supplement photos are sourced, local, identity-matched and documented in both languages', async () => {
  const manifest = JSON.parse(await readFile(new URL('../data/supplement-photos.json', import.meta.url), 'utf8'));
  const catalogue = JSON.parse(await readFile(new URL('../data/store-supplements.json', import.meta.url), 'utf8'));
  const component = await readFile(new URL('../app/components/SupplementPhoto.tsx', import.meta.url), 'utf8');
  const workspace = await readFile(new URL('../app/components/TreatmentWorkspace.tsx', import.meta.url), 'utf8');
  const en = await readFile(new URL('../docs/USER_MANUAL.md', import.meta.url), 'utf8');
  const el = await readFile(new URL('../docs/USER_MANUAL_EL.md', import.meta.url), 'utf8');
  assert.equal(manifest.photos.length + manifest.missing.length, catalogue.products.length);
  assert.deepEqual(manifest.missing.map(p => p.key), ['nd-84']);
  assert.equal(new Set(manifest.photos.map(p => p.key)).size, manifest.photos.length);
  for (const photo of manifest.photos) {
    const product = catalogue.products.find(p => p.key === photo.key);
    assert.ok(product, photo.key);
    for (const field of ['name', 'brand', 'formula']) assert.equal(photo[field], product.data[field]);
    assert.equal(photo.catalogueSource, product.data.source);
    assert.equal(photo.sourcePage, product.data.source.match(/https:\/\/\S+/)[0]);
    assert.match(photo.src, /^\/supplement-photos\/(nd|mt)-\d+\.(png|jpg|webp)$/);
    assert.ok(['naturaldoctor.gr', 'www.naturaldoctor.gr', 'meetabstore.ch', 'www.meetabstore.ch'].includes(new URL(photo.imageSourceUrl).hostname));
    const bytes = await readFile(new URL('../public' + photo.src, import.meta.url));
    assert.ok(bytes.length > 1000 && bytes.length < 5_000_000, photo.key);
  }
  assert.ok(component.includes('loading="lazy"'));
  assert.ok(component.includes('onError='));
  assert.ok(component.includes('Photo unavailable'));
  assert.ok(workspace.includes('<SupplementPhoto product={p} />'));
  assert.ok(en.includes('### Product photographs'));
  assert.ok(el.includes('### Φωτογραφίες προϊόντων'));
  assert.ok(en.includes('not image files'));
});

test("ships the MitoTrace explorer instead of the starter preview", async () => {
  const [
    component,
    layout,
    css,
    hosting,
    metabolism,
    interpretations,
    foodGuidance,
    cycle,
    csv,
    longitudinalComponent,
    foodPlanner,
    longitudinal,
    datasetPages,
    metaboliteTooltip,
    schema,
    importProfilesRoute,
    datasetsRoute,
    datasetRoute,
    historyRoute,
    userManual,
    publishedManual,
  ] = await Promise.all([
    readFile(
      new URL("../app/components/KrebsExplorer.tsx", import.meta.url),
      "utf8",
    ),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
    readFile(new URL("../.openai/hosting.json", import.meta.url), "utf8"),
    readFile(new URL("../lib/metabolism.ts", import.meta.url), "utf8"),
    readFile(new URL("../lib/interpretations.ts", import.meta.url), "utf8"),
    readFile(new URL("../lib/food-guidance.ts", import.meta.url), "utf8"),
    readFile(new URL("../lib/cycle.ts", import.meta.url), "utf8"),
    readFile(new URL("../lib/csv.ts", import.meta.url), "utf8"),
    readFile(
      new URL("../app/components/LongitudinalDashboard.tsx", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../app/components/FoodDiscussionPlanner.tsx", import.meta.url),
      "utf8",
    ),
    readFile(new URL("../lib/longitudinal.ts", import.meta.url), "utf8"),
    readFile(new URL("../lib/dataset-pages.ts", import.meta.url), "utf8"),
    readFile(
      new URL("../app/components/MetaboliteTooltip.tsx", import.meta.url),
      "utf8",
    ),
    readFile(new URL("../db/schema.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/import-profiles/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/datasets/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/datasets/[id]/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/datasets/[id]/history/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../docs/USER_MANUAL.md", import.meta.url), "utf8"),
    readFile(new URL("../public/user-manual.html", import.meta.url), "utf8"),
  ]);

  assert.match(layout, /MitoTrace · Longitudinal Metabolomics Timeline/);
  assert.match(component, /See how your pattern/);
  assert.match(component, /Three entrances\. One mitochondrial core\./);
  assert.match(component, /Not a diagnostic device/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(hosting, /"d1": "DB"/);
  assert.doesNotMatch(component, /react-loading-skeleton|codex-preview/i);
  assert.match(component, /Doctor target/);
  assert.match(component, /Not detected/);
  assert.match(component, /Decimal points are stored as\s+decimal commas/);
  assert.match(component, /MetaboliteTooltip/);
  assert.match(metabolism, /normalizeMeasurementsForStorage/);
  assert.match(metabolism, /export function measurementValidationIssues/);
  assert.match(metabolism, /laboratory low exceeds laboratory high/);
  assert.match(metabolism, /doctor target low exceeds doctor target high/);
  assert.match(metabolism, /replace\("\.", ","\)/);
  assert.match(interpretations, /Dopamine metabolite · HVA/);
  assert.match(interpretations, /Serotonin metabolite · 5-HIAA/);
  assert.match(
    interpretations,
    /High hippurate does not by itself mean “leaky gut”/,
  );
  assert.match(
    interpretations,
    /does not diagnose either condition/,
  );
  assert.match(foodGuidance, /export function buildFoodDiscussionGuide/);
  assert.match(foodGuidance, /function metaboliteHistory/);
  assert.match(foodGuidance, /Outside the selected range in/);
  assert.match(foodGuidance, /Units are missing or differ across examinations/);
  assert.match(foodGuidance, /No metabolite-specific food change is supported/);
  assert.match(foodGuidance, /export function compatibleFoodOptions/);
  assert.match(foodGuidance, /export function buildFoodDiscussionBrief/);
  assert.match(foodGuidance, /export function buildFoodContextChecks/);
  assert.match(foodGuidance, /Context completeness is not medical confidence/);
  assert.match(foodGuidance, /This downloaded text file is not encrypted/);
  assert.match(foodGuidance, /incompatiblePatterns/);
  assert.match(foodGuidance, /"fish" \| "dairy" \| "egg" \| "tree-nut"/);
  assert.match(foodGuidance, /id === "linoleate"/);
  assert.match(foodGuidance, /supportingEvidence/);
  assert.match(foodGuidance, /MedlinePlus · Polyunsaturated-fat food sources/);
  assert.match(foodGuidance, /vitamin-d-25oh/);
  assert.match(foodGuidance, /5-mthf/);
  assert.match(foodGuidance, /methylmalonate/);
  assert.match(foodGuidance, /alpha-linolenate/);
  assert.match(foodGuidance, /id === "oxalate"/);
  assert.match(foodGuidance, /id === "5-hiaa"/);
  assert.match(cycle, /nutrients:/);
  assert.match(cycle, /B1 → TPP/);
  assert.match(css, /metabolite-tooltip/);
  assert.match(component, /Import CSV/);
  assert.match(component, /accept="\.csv,text\/csv"/);
  assert.match(component, /Examination details and context were also restored/);
  assert.match(component, /Review everything, then choose Save as new examination/);
  assert.match(component, /Correct the measurement fields before saving/);
  assert.match(component, /Reusable laboratory layouts/);
  assert.match(component, /Import one examination per file/);
  assert.match(component, /Complete timeline exports are not merged/);
  assert.match(component, /Save these assignments as a private laboratory profile/);
  assert.match(component, /From latest/);
  assert.match(component, /Use as template/);
  assert.match(component, /function startFromDataset/);
  assert.match(component, /specimenType: source\.sampleContext\?\.specimenType/);
  assert.match(component, /results and visit-specific context are blank/);
  assert.match(component, /function exportTimeline/);
  assert.match(component, /function exportDetectionState/);
  assert.match(component, /state === "measured" && !measurement\.value\?\.trim\(\) \? "not-tested"/);
  assert.match(component, /onExportDataset=\{exportDataset\}/);
  assert.match(component, /Export timeline CSV/);
  assert.match(component, /mitotrace-timeline-\$\{today\}\.csv/);
  assert.match(component, /Resume draft/);
  assert.match(component, /History \(/);
  assert.match(component, /Find an examination/);
  assert.match(component, /Sort saved examinations/);
  assert.match(component, /Newest first/);
  assert.match(component, /No examinations match/);
  assert.match(csv, /export function importDatasetCsv/);
  assert.match(csv, /export function inspectDatasetCsv/);
  assert.match(csv, /CSV_COLUMN_FIELDS/);
  assert.match(csv, /function metadataFromTable/);
  assert.match(csv, /function assertSingleExamination/);
  assert.match(csv, /This CSV contains multiple examinations/);
  assert.match(csv, /skippedAnalytes: string\[\]/);
  assert.match(csv, /skippedAnalytes\.push\(restoreSpreadsheetText\(sourceName\)\)/);
  assert.match(csv, /const duplicateMetabolites = new Set<string>\(\)/);
  assert.match(csv, /Duplicate metabolite rows were found/);
  assert.match(csv, /Keep one row per metabolite and import the file again/);
  assert.match(csv, /row\.some\(\(cell\)/);
  assert.match(csv, /restoredContext: metadata\.size > 0/);
  assert.match(csv, /detectionState === "not-tested"/);
  assert.match(csv, /Doctor target|doctor target/);
  assert.match(csv, /notDetected/);
  assert.match(csv, /replaceAll\("α", "alpha"\)/);
  assert.match(component, /Sample comparability/);
  assert.match(component, /Diet and intervention/);
  assert.match(component, /Patient outcomes/);
  assert.match(component, /Below quantification limit/);
  assert.match(component, /href="#food-guide"/);
  assert.match(component, /FoodDiscussionPlanner dataset=\{dataset\} datasets=\{datasets\}/);
  assert.match(foodPlanner, /Evidence-guided food discussion/);
  assert.match(foodPlanner, /Food options only/);
  assert.match(foodPlanner, /Clinical review required/);
  assert.match(foodPlanner, /Pregnancy, kidney or liver disease/);
  assert.match(foodPlanner, /Across examinations/);
  assert.match(foodPlanner, /item\.history\.map/);
  assert.match(foodPlanner, /classified against its own recorded/);
  assert.match(foodPlanner, /Food fit settings/);
  assert.match(foodPlanner, /mitotrace-food-fit/);
  assert.match(foodPlanner, /No curated food example remains/);
  assert.match(foodPlanner, /They do not check ingredients/);
  assert.match(foodPlanner, /Evidence used/);
  assert.match(foodPlanner, /Curated evidence registry reviewed 1 September 2026/);
  assert.match(foodPlanner, /Download discussion brief/);
  assert.match(foodPlanner, /buildFoodDiscussionBrief/);
  assert.match(foodPlanner, /text\/plain;charset=utf-8/);
  assert.match(foodPlanner, /Find a flagged metabolite/);
  assert.match(foodPlanner, /Longitudinal pattern/);
  assert.match(foodPlanner, /Current status/);
  assert.match(foodPlanner, /Clear card filters/);
  assert.match(foodPlanner, /No flagged results match these filters/);
  assert.match(foodPlanner, /Context readiness/);
  assert.match(foodPlanner, /Documentation completeness only/);
  assert.match(foodPlanner, /item\.contextChecks\.map/);
  assert.match(component, /Review \{skippedAnalytes\.length\} unrecognised analyte/);
  assert.match(component, /These CSV rows were not imported/);
  assert.match(component, /duplicate recognised metabolite rows are stopped for review/);
  assert.match(longitudinalComponent, /Play cycle changes/);
  assert.match(longitudinalComponent, /Your longitudinal review/);
  assert.match(longitudinalComponent, /Swap comparison examinations/);
  assert.match(longitudinalComponent, /Show results only/);
  assert.match(longitudinalComponent, /elapsedLabel/);
  assert.match(longitudinalComponent, /comparisonSpanLabel/);
  assert.match(longitudinalComponent, /mitotrace-trajectory-category/);
  assert.match(longitudinalComponent, /aria-current/);
  assert.match(longitudinalComponent, /Clinician report/);
  assert.match(longitudinalComponent, /Export comparison CSV/);
  assert.match(longitudinalComponent, /function downloadComparisonCsv/);
  assert.match(longitudinalComponent, /recordedMetaboliteComparisons\(earlier, later, rangeBasis\)/);
  assert.match(longitudinalComponent, /Largest recorded shifts/);
  assert.match(longitudinalComponent, /option value="not-comparable">Comparability not verified/);
  assert.match(longitudinalComponent, /Comparability reasons/);
  assert.match(longitudinalComponent, /className="disabled-button-tooltip-content" role="tooltip"/);
  assert.match(css, /\.disabled-button-tooltip\.is-disabled:hover \.disabled-button-tooltip-content/);
  assert.match(longitudinalComponent, /mitotrace-comparison-\$\{earlier\.sampleDate/);
  assert.match(longitudinalComponent, /Load a saved examination to export your private comparison/);
  assert.match(longitudinalComponent, /Show all \$\{filteredChanges\.length\} changes/);
  assert.match(longitudinalComponent, /Show this metabolite in the trajectory/);
  assert.match(longitudinalComponent, /Outcomes across examinations/);
  assert.match(longitudinalComponent, /Build report/);
  assert.match(longitudinalComponent, /Encrypted clinician package/);
  assert.match(longitudinalComponent, /crypto\.subtle\.deriveKey/);
  assert.match(longitudinalComponent, /AES-GCM/);
  assert.match(longitudinalComponent, /PBKDF2/);
  assert.match(longitudinalComponent, /Data-quality centre/);
  assert.match(longitudinalComponent, /Show favourites/);
  assert.match(longitudinalComponent, /Metabolite category/);
  assert.match(longitudinalComponent, /All categories/);
  assert.match(longitudinalComponent, /Find a metabolite/);
  assert.match(longitudinalComponent, /Name or alias, e\.g\. ketone/);
  assert.match(longitudinalComponent, /No metabolites match/);
  assert.match(longitudinalComponent, /CATEGORY_ORDER\.map/);
  assert.match(longitudinalComponent, /trendMetabolites\.map/);
  assert.match(longitudinalComponent, /className=\{`trend-values/);
  assert.match(longitudinalComponent, /units missing or different · bar heights hidden/);
  assert.match(longitudinalComponent, /index === 0 \? "Base" : elapsedLabel/);
  assert.match(longitudinalComponent, /recordedCount/);
  assert.match(longitudinalComponent, /MetaboliteTooltip definition=\{definition\}/);
  assert.match(longitudinalComponent, /Trajectory chart legend/);
  assert.match(longitudinalComponent, /aria-label=\{`\$\{item\.name\}: \$\{valueLabel\}`\}/);
  assert.doesNotMatch(metabolism, /β-Hydroxybutyrate/);
  assert.doesNotMatch(interpretations, /β-[Hh]ydroxybutyrate/);
  assert.match(metabolism, /shortName: "3-Hydroxybutyrate"/);
  assert.match(component, /mitotrace-theme/);
  assert.match(layout, /themeBootScript/);
  assert.match(component, /className="button secondary compact theme-toggle"/);
  assert.match(component, /language === "el" \? "\/user-manual-el\.html" : "\/user-manual\.html"/);
  assert.match(component, />\s*Manual\s*</);
  assert.match(css, /:root\[data-theme="dark"\]/);
  assert.match(metaboliteTooltip, /When high/);
  assert.match(metaboliteTooltip, /When low/);
  assert.match(metaboliteTooltip, /Works with/);
  assert.match(longitudinal, /comparisonQuality/);
  assert.match(longitudinal, /comparableOutcomeChange/);
  assert.match(longitudinal, /completenessScore/);
  assert.match(longitudinal, /matchScore/);
  assert.match(longitudinal, /metaboliteChanges/);
  assert.match(datasetPages, /collectDatasetPages/);
  assert.match(datasetPages, /seenOffsets/);
  assert.match(component, /Saved examinations are temporarily unavailable/);
  assert.match(component, /Try again/);
  assert.match(css, /@media print/);
  assert.match(schema, /labImportProfiles/);
  assert.match(schema, /datasetRevisions/);
  assert.match(importProfilesRoute, /header_signature/);
  assert.match(datasetsRoute, /measurementValidationIssues/);
  assert.match(datasetsRoute, /nextOffset/);
  assert.match(datasetsRoute, /totalCount/);
  assert.match(datasetsRoute, /LIMIT \? OFFSET \?/);
  assert.match(datasetRoute, /Correct invalid measurement fields before saving/);
  assert.match(historyRoute, /dataset_revisions/);
  assert.match(userManual, /MitoTrace Longitudinal User Manual/);
  assert.match(userManual, /Language \/ Γλώσσα/);
  assert.match(userManual, /Greek interface and manual translations are packaged with MitoTrace/);
  assert.match(component, /<LanguageSelector \/>/);
  assert.match(component, /user-manual-el\.html/);
  assert.match(userManual, /Importing a CSV/);
  assert.match(userManual, /Creating an encrypted clinician package/);
  assert.match(userManual, /Safety reminder/);
  assert.match(userManual, /\*\*Manual version:\*\* 1\.60/);
  assert.match(userManual, /same recorded unit in both selected examinations/);
  assert.match(userManual, /blank or whitespace-only recent-illness field counts as missing context/);
  assert.match(publishedManual, /blank or whitespace-only recent-illness field counts as missing context/);
  assert.doesNotMatch(longitudinal, /recentIllness \|\| "None recorded"/);
  assert.match(userManual, /Energy-source keyboard controls/);
  assert.match(userManual, /navigation wraps at either end/);
  assert.match(publishedManual, /Energy-source keyboard controls/);
  assert.match(component, /aria-controls="fuel-route-panel"/);
  assert.match(component, /tabIndex=\{activeRoute === routeId \? 0 : -1\}/);
  assert.match(component, /role="tabpanel"/);
  assert.match(component, /nextTabIndex\(event.key, index, routeIds.length\)/);
  assert.match(component, /Use day\/month\/year \(dd\/mm\/yyyy\)/);
  assert.match(component, /LocalDateInput/);
  assert.doesNotMatch(component, /type="date"/);
  assert.doesNotMatch(component, /Displayed as day\/month\/year/);
  assert.match(userManual, /native date picker follows browser and device locale settings/);
  const foodStyles = css.slice(css.indexOf(".food-planner-section {"), css.indexOf(".data-quality-center"));
  assert.doesNotMatch(foodStyles, /font-size: (8|9|10|11)px/);
  assert.match(userManual, /Keyboard navigation and readable dialogs/);
  assert.match(userManual, /Focus returns to the control that opened it/);
  assert.match(publishedManual, /Keyboard navigation and readable dialogs/);
  for (const title of ["entry-title", "saved-title", "import-title"]) {
    assert.ok(component.includes(`<ModalDrawer labelledBy="${title}"`));
  }
  assert.match(longitudinalComponent, /<ModalDrawer labelledBy="report-title"/);
  const modal = await readFile(new URL("../app/components/ModalDrawer.tsx", import.meta.url), "utf8");
  assert.match(modal, /<dialog/);
  assert.match(modal, /aria-labelledby=\{labelledBy\}/);
  assert.match(modal, /onCancel=/);
  assert.match(css, /select:focus-visible/);
  assert.match(css, /summary:focus-visible/);
  assert.match(userManual, /\*\*Last reviewed:\*\* 22 September 2026/);
  assert.match(userManual, /up to three attempts/);
  assert.match(userManual, /Review comparison details/);
  assert.match(userManual, /Review examination details/);
  assert.match(userManual, /No information is filled or saved automatically/);
  assert.match(userManual, /Save as new examination/);
  assert.match(userManual, /Correct existing examination/);
  assert.match(userManual, /Names are unique within your private account/);
  assert.match(userManual, /recovery copies identical to their saved examination/);
  assert.match(userManual, /Trajectory safeguards: Bar heights require matching/);
  assert.match(userManual, /Missing context alone does not hide bars/);
  assert.match(userManual, /Automatic result context/);
  assert.match(userManual, /Saved supplement selectors show the retained snapshot name/);
  assert.match(userManual, /suppresses range-transition and clinical-direction classifications/);
  assert.match(userManual, /missing or changed selected range endpoints/);
  assert.match(userManual, /name and date come from the retained snapshot/);
  assert.match(userManual, /0 actual capsules\/tablets\/scoops/);
  assert.match(userManual, /Two blank units do not establish comparability/);
  assert.match(userManual, /\*\*Context needs review:\*\*/);
  assert.match(userManual, /Selecting a record on both sides produces no measured-change/);
  assert.match(userManual, /Invalid supplied dates stop the import/);
  assert.match(userManual, /six outcome scores must be numbers from 1 to 10/);
  assert.match(userManual, /both reported values, units, selected range endpoints/);
  assert.match(foodPlanner, /option value="context-review"/);
  assert.match(longitudinalComponent, /handoffMeasurementLines\(earlier, later, rangeBasis, recorded\)/);
  assert.match(userManual, /Cancel keeps the existing draft/);
  assert.match(userManual, /\*\*Not present\*\* explicitly excludes that field/);
  assert.match(userManual, /Unknown non-empty result states also stop import/);
  assert.match(userManual, /Each editor change is recorded immediately/);
  assert.match(userManual, /While an examination is saving/);
  assert.match(css, /\.header-actions \.button\.resume-draft\s*\{\s*display: inline-flex/);
  assert.match(longitudinalComponent, /disabled=\{usingDemo \|\| selfComparison\}/);
  assert.match(datasetRoute, /examinationValidationIssues\(payload\)/);
  assert.match(userManual, /\*\*Not tested\*\* does not count as an entered result/);
  assert.match(userManual, /Future, same-day, and undated saved examinations are excluded/);
  assert.match(userManual, /\*\*Clinician report\*\* is disabled for the fictional timeline/);
  assert.match(userManual, /FICTIONAL DEMONSTRATION/);
  assert.match(longitudinalComponent, /if \(usingDemo\) return;/);
  assert.match(longitudinalComponent, /reportOpen && !usingDemo/);
  assert.match(foodPlanner, /buildFoodDiscussionGuide\(dataset, rangeBasis, datasets, isDemo\)/);
  assert.match(component, /Enter None if confirmed; leave blank if unknown/);
  assert.match(userManual, /\*\*Manual:\*\* Opens the English or fully translated Greek user manual/);
  assert.match(userManual, /Choose \*\*All categories\*\* to browse the complete metabolite catalogue/);
  assert.match(userManual, /Exporting the complete timeline/);
  assert.match(userManual, /not a one-click MitoTrace restore file/);
  assert.match(userManual, /Use \*\*Find an examination\*\* to search by examination name/);
  assert.match(userManual, /Exporting the selected comparison/);
  assert.match(userManual, /The button is unavailable while MitoTrace is showing demonstration data/);
  assert.match(userManual, /Exporting one examination/);
  assert.match(userManual, /labelled \*\*not-tested\*\*, not measured/);
  assert.match(userManual, /Database identity, creation and update timestamps, and revision history are not restored/);
  assert.match(userManual, /MitoTrace rejects multi-examination CSV files before import/);
  assert.match(userManual, /names every distinct unrecognised analyte/);
  assert.match(userManual, /A listed analyte is not evidence that the laboratory result is unimportant/);
  assert.match(userManual, /MitoTrace never chooses which duplicate result to keep/);
  assert.match(userManual, /No duplicate row is selected or overwritten automatically/);
  assert.match(userManual, /same checks run again at private storage/);
  assert.match(userManual, /My examination will not save because of measurement fields/);
  assert.match(userManual, /Start from any saved examination/);
  assert.match(userManual, /The source examination remains unchanged/);
  assert.match(userManual, /Using the food discussion planner/);
  assert.match(userManual, /must not describe its evidence set as/);
  assert.match(userManual, /Values are not sent to an external recommendation or artificial-intelligence service/);
  assert.match(userManual, /How the complete timeline is used/);
  assert.match(userManual, /This ordering prioritises review, not medical severity/);
  assert.match(userManual, /The food guide says units differ/);
  assert.match(userManual, /Manual version:\*\* 1\.60/);
  assert.match(component, /Blood and biochemical examinations/);
  assert.match(component, /BLOOD_TEST_CATEGORIES\.map/);
  assert.match(userManual, /Blood results do not enter Krebs-cycle flags/);
  assert.match(userManual, /previously transcribed `26661 BIO` panel is migrated/);
  assert.match(publishedManual, /Blood and biochemical examinations/);
  assert.match(userManual, /opposite limit alone cannot establish absence/);
  assert.match(userManual, /Individual EPA\/DHA food cards use the same/);
  assert.match(userManual, /Reviewing marker combinations/);
  assert.match(userManual, /always use \*\*laboratory ranges\*\*/);
  assert.match(userManual, /not a diagnosis, validated risk score/);
  assert.match(foodPlanner, /buildMarkerCombinationGuide\(dataset\)/);
  assert.match(userManual, /Context recorded/);
  assert.match(userManual, /Matching/);
  assert.match(userManual, /only domains recorded at both selected examinations/);
  assert.match(userManual, /bounded pages until every saved examination has been retrieved/);
  assert.match(userManual, /Use \*\*Try again\*\*/);
  assert.match(userManual, /Using context readiness/);
  assert.match(userManual, /A context-readiness item says Clarify/);
  assert.match(userManual, /Finding a food-guide card/);
  assert.match(userManual, /Applying Food fit settings/);
  assert.match(userManual, /Downloading a food discussion brief/);
  assert.match(userManual, /Download discussion brief is unavailable/);
  assert.match(userManual, /low linoleic acid/);
  assert.match(userManual, /The food guide says no curated food example remains/);
  assert.match(userManual, /not an allergy or interaction checker/);
  assert.match(publishedManual, /<title>MitoTrace User Manual<\/title>/);
  assert.match(publishedManual, /Back to MitoTrace/);
  assert.match(publishedManual, /Print or save PDF/);
  assert.match(publishedManual, /Creating an encrypted clinician package/);
  assert.match(publishedManual, /MitoTrace organises reported measurements and context/);
  const greekManual = await readFile(new URL("../public/user-manual-el.html", import.meta.url), "utf8");
  assert.match(greekManual, /<html lang="el">/);
  assert.match(greekManual, /Εγχειρίδιο χρήσης MitoTrace/);

  await access(new URL("../dist/server/index.js", import.meta.url));
});
