# MitoTrace Longitudinal User Manual

**Manual version:** 1.60

**Last reviewed:** 22 September 2026

### Date format

MitoTrace displays and accepts calendar dates consistently as **day/month/year (`dd/mm/yyyy`)** across examinations, treatment plans, supplement periods, label-review dates, regimen dates, reports and CSV exports. Existing saved dates are displayed in this format automatically; the underlying calendar day is not changed. Internally the app retains an unambiguous sortable representation so chronological ordering, interval checks, default supplement dates and treatment calculations continue to work. CSV import accepts `dd/mm/yyyy` and also retains compatibility with older `YYYY-MM-DD` exports. Month-first dates are not accepted because they are ambiguous.

### Plans belong to examinations

Under **Doctor’s plan & response**, the **Doctor’s prescriptions after this examination (count)** button opens the first saved prescription for that examination and clears a search that could hide it. When there are several versions, select another from the list below the button. If the count is zero, use **Diet & supplements after this examination** to start one. Unsaved changes still require confirmation before a different record opens. To remove a saved prescription, open it and select **Delete record**; this permanently removes that plan and its response report, while the examination and supplement catalogue remain.

The app supports eight or more examinations, with no four-record cap. The timeline and multi-visit charts scroll horizontally when needed. Each new free-text diet and supplement prescription belongs to the examination that prompted it; its response is reviewed at a subsequent examination. The laboratory editor’s **Diet and intervention** section describes what happened before that examination, not its new prescription. Previous-plan suggestions include explicitly linked follow-ups and unlinked plans from the immediately preceding dated visit; older unlinked plans are not guessed. Open an older plan from its originating examination to select a later follow-up manually. **New plan version for this examination** preserves earlier versions as separate records. Editing the same version retains concurrent-edit protection, not a full plan revision history. No stored records are deleted by this reorganisation. Plans remain linked records stored separately from laboratory results and require their own save and export.

### When a trajectory cannot be compared

The **Largest recorded shifts** panel shows every metabolite with numerical results and the same recorded unit in both selected examinations, even when optional sample-context fields are incomplete. Its percentage is a mathematical difference between recorded values, not evidence of clinical improvement. Rows lacking sufficient context are labelled **Comparability not verified** and can be selected with the matching status filter. Only context-verified rows may receive “moved into range,” “newly outside,” or other clinical-direction classifications.

**Automatic result context:** For Krebs-cycle, organic-acid and carbohydrate/ketone results reported in `mmol/mol Crea`, `mmol/mol Cr` or `mmol/mol creatinine`, trajectory cards automatically derive missing **Urine** and **Creatinine corrected** context. A small “recognised from the result unit” label distinguishes this inference from laboratory-recorded information. No user entry is needed for these two details in the chart. Recognition applies per result, not to blood measurements elsewhere in the examination. Explicit specimen or normalisation details are never overwritten; conflicting details prevent inference. Original unit spelling, saved records and history remain unchanged; the derived context is recalculated when units change. These three spellings share a chart scale without numerical conversion. The laboratory method cannot be inferred, so its absence can still display **Comparability not verified**. Other clinical and treatment assessments keep their existing recorded-context requirements.

The trajectory shows all examinations in its timeline, not only the currently loaded examination. With matching recorded units and no known sample-context difference, bars show the recorded numerical values even when context is missing, with **Comparability not verified**. Known specimen, method or urine-normalisation differences, or missing/different units, instead show **Values recorded; comparison unavailable.** and separate results labelled with examination name, date and unit, without a shared scale. Open **Review comparison details** to see the affected fields. Only examinations with a numerical result for that metabolite determine these checks.

Select **Review examination details** beside the relevant examination to open that record in the editor. Existing draft protection still applies; cancelling leaves your draft and selection unchanged. Check the original report and use **Correct existing examination** only for verified corrections. No information is filled or saved automatically. Do not guess missing details or alter genuine differences to enable a chart. If differences are real, leave them recorded and review the results with your clinician. Wider cards and wrapping names keep these explanations readable in both languages.

Trajectory safeguards: Bar heights require matching recorded units and no known difference in specimen type, laboratory method or applicable urine normalisation. Missing context alone does not hide bars; the warning means comparability is not verified. No unit conversion is performed. Percentage-change and improvement assessments retain their stricter context checks. Original values and individual range statuses remain visible. Visits without numerical results do not determine chart comparability. These charts do not establish clinical improvement.

Saved supplement selectors show the retained snapshot name, brand and formula, marked **Saved formula**, even if the catalogue product is renamed, edited or deleted. Serving details and exposure calculations use that same snapshot. Selecting a different product uses its current catalogue data; this does not rewrite historical records.

Comparison safety: Missing or different specimen type, laboratory method, or applicable urine normalisation suppresses range-transition and clinical-direction classifications, but no longer hides an available same-unit mathematical shift in **Largest recorded shifts** or the comparison CSV. Such rows are explicitly marked **Comparability not verified**. Matching units alone are insufficient for interpreting improvement. With compatible context, missing or changed selected range endpoints allow numerical changes but require range review instead of improvement or newly-outside claims. This applies independently to Laboratory range and Doctor target; equivalent decimal formatting is accepted. Regenerate previously downloaded reports to apply these corrections.

**Application:** [MitoTrace Longitudinal](https://mitotrace-four-month-timeline.charalampos-karasavv.chatgpt.site/)

## 1. What MitoTrace is

MitoTrace is a private educational tool for recording metabolomics laboratory results and following them across repeated examinations. It brings together:

- laboratory values, units, and reference intervals;
- clinician-defined target ranges;
- sample collection conditions;
- diet, supplement, medication, and exercise changes;
- patient-reported outcomes;
- complete blood count, glucose, lipid, iron, mineral, thyroid and parathyroid examinations stored separately from metabolomic markers;
- longitudinal comparisons and metabolite trajectories;
- an evidence-guided food discussion planner for carefully bounded result–food links; and
- clinician-ready reports.

MitoTrace does **not** diagnose a condition, calculate metabolic flux, prove that an intervention caused a change, or replace clinician interpretation.

## 2. Quick start

1. Open MitoTrace and sign in to the private site.
2. Select **New dataset** to enter an examination manually, or **Import CSV** to import laboratory data.
3. Enter the examination name, sample date, laboratory, sample context, and results.
4. Use the exact units and reference intervals printed by the laboratory.
5. Select **Save as new examination**.
6. Save at least two examinations to use your own longitudinal timeline.
7. In the timeline, choose the examinations under **Compare from** and **Compare to**.
8. Review comparison quality, measured changes, outcomes, and metabolite trajectories.

## 3. Main areas of the application

### Header controls

- **Language / Γλώσσα:** Use the compact dropdown beside the MitoTrace logo at the top left. It shows the selected language; open it to choose English or Ελληνικά. Both options follow the light or dark theme. English is the default; Greek is the second option. The choice is remembered only on the current device and does not change saved examinations. On narrow screens, the header controls wrap onto separate rows.
- **Dark theme / Light theme:** Changes the display theme. The preference is remembered on the current device.
- **Import CSV:** Opens the CSV import and column-mapping assistant.
- **Saved:** Opens the private dataset library. Its count shows an ellipsis while the library is loading and the complete examination count after loading succeeds.
- **Resume draft:** Appears when an unfinished examination is available on the current device.
- **From latest:** Starts a new examination using laboratory details, units, and ranges from the most recent saved examination. To use any other saved examination, open **Saved** and select **Use as template** beside it.
- **New dataset:** Starts a completely blank examination.

### Main navigation

- **Timeline:** Compares saved examinations and displays trajectories.
- **Cycle map:** Explores the Krebs/TCA cycle and connected fuel routes.
- **Interpretation:** Reviews carefully bounded pattern flags.
- **Food guide:** Uses the current examination, saved history, and selected range basis to build a value-specific food discussion guide.
- **Evidence:** Opens the scientific sources used for pathway and interpretation context.
- **Manual:** Opens the English or fully translated Greek user manual, matching the language currently selected in MitoTrace. The manual follows the device's light or dark appearance and can be printed or saved as a PDF.

### Language behaviour

Open **Saved** and choose **Doctor’s plan & response** on the relevant examination to access its prescription, response and shared supplement catalogue. The separate Treatment menu has been removed. See the dedicated **Doctor’s plan & response** section below.

If browser storage is unavailable, language switching still works for the current session; the choice may not survive a reload. Returning to English restores current labels without bringing back removed or outdated hints.

Metabolite searches accept English and displayed Greek names, with or without Greek accents. Form hints and accessibility labels follow the selected language; entered field values are preserved. Downloaded reports translate surrounding labels while preserving examination names, laboratory details, intervention text, and recorded result strings exactly.

Language switching applies translations locally and updates newly displayed content automatically. If an older open tab becomes unresponsive after selecting Greek, reload the page to load the corrected version; your saved language preference is retained.

Greek display headings use a smaller, responsive scale and more line spacing. The introduction has wider text space and wraps naturally, keeping longer Greek text readable on narrow screens. Browser zoom remains available.

Selecting **Ελληνικά** translates interface instructions, buttons, labels, validation messages, educational explanations, food guidance, chart descriptions, dialog content, and the manual. The page language is also exposed to assistive technology. Dates and numerical formatting continue to follow the relevant display rules.

MitoTrace does not translate user-entered examination names, notes, laboratory values, units, identifiers, or imported source content. Scientific abbreviations and internationally recognised metabolite names may remain unchanged where translation would reduce clarity. Structured CSV column names remain stable in English so exported files can be re-imported reliably. When Greek is selected, downloaded narrative discussion briefs and encrypted clinician reports use the Greek interface translation while retaining recorded values and units exactly.

### Keyboard navigation and readable dialogs

While an examination is saving, its fields, Close, Review cycle, and Escape dismissal are temporarily unavailable. Wait for saving to finish before editing further. A failed save leaves the editor available for correction and retry.

The examination editor, **Saved** library, **Import CSV** assistant, and **Build report** use modal dialogs. When one opens, keyboard focus moves to its Close button. Use **Tab** and **Shift+Tab** to move through its controls; the page behind the dialog cannot be operated while it is open. Press **Escape**, or activate Close or Cancel, to dismiss it. Focus returns to the control that opened it when that control is still present. Closing a dialog does not save an examination; use **Save as new examination** or **Correct existing examination** to save your work.

Keyboard focus has a visible outline, including on drop-down menus and expandable summaries. Dialog close buttons have larger targets, and dialog instructions and privacy guidance use larger text. Browser zoom remains available; on shorter screens, scroll within the dialog to reach its remaining fields and actions. These improvements are not a claim of a complete accessibility audit.

### Energy-source keyboard controls

Use **Tab** to reach the selected **Carbohydrates**, **Lipids**, or **Proteins** tab. Use **Left Arrow** and **Right Arrow** to select the previous or next route; navigation wraps at either end. **Home** selects Carbohydrates and **End** selects Proteins. The route content updates immediately. Press **Tab** again to enter the route panel and continue to its evidence link.

The food guide uses larger labels and explanation text, and long result summaries wrap instead of being cut off. History strips can still be scrolled horizontally. Metabolite information buttons, favourite stars, and measured-change actions have larger targets.

## 4. Creating an examination

### Start with a blank examination

1. Select **New dataset**.
2. Enter a descriptive name, such as `Baseline organic acids` or `Follow-up August 2026`.
3. Enter the sample date and laboratory name.
4. Complete the applicable context and measurement fields.
5. Select **Save as new examination**.

The **Sample date** field follows your browser's date format, which may be day/month/year or month/day/year. Check the day, month and year before saving. The stored calendar date and CSV date format are unchanged.

Sample and intervention start dates must be real calendar dates. Blank dates remain allowed but do not establish timing. Enter dates as `dd/mm/yyyy`. CSV imports accept day/month/year (also with dots or hyphens) and older `YYYY-MM-DD` exports. Month-first dates are not accepted. Invalid supplied dates stop the import rather than being silently repaired or removed. Existing invalid saved dates are flagged for correction, sorted after dated examinations, and excluded from elapsed-time and food-history calculations.

### Start from the latest examination

Use **From latest** when the next examination comes from the same laboratory and uses the same reporting format.

“Latest” uses only examinations with a valid sample date. If none has a valid date, it starts a blank examination; use **Saved → Use as template** to explicitly choose an undated record instead.

MitoTrace carries forward:

- laboratory name;
- specimen type, laboratory method, collection type, and urine normalisation method;
- units;
- laboratory reference intervals; and
- clinician target ranges.

Result values, dates, collection time, fasting duration, recent exercise or illness, medication and menstrual context, interventions, outcomes, and notes remain blank. Review every carried-forward field against the new report before saving because laboratories can change methods, units, or intervals.

### Start from any saved examination

1. Select **Saved**.
2. Find the examination whose laboratory layout should be reused.
3. Select **Use as template**.
4. Review the new unsaved examination, enter its date and results, and update any laboratory details that changed.
5. Select **Save as new examination**.

The source examination remains unchanged. The new examination receives no database identity or revision history until it is saved.

### Recover an unfinished draft

The replacement warning names the draft and its last local edit time. Older drafts without a timestamp show **Time not recorded**; no date is invented. Hover over **Resume draft** to see those details. After the library loads, recovery copies identical to their saved examination no longer trigger the warning or show Resume draft. Actual content is compared, ignoring server timestamps and revision metadata. Edits, deleted originals, and drafts not yet checked against an available library remain protected. Cancel keeps the existing draft. Drafts remain device-local and are not additional saved examinations.

### Save a new examination or correct an existing one

**Save as new examination** is the default action. It creates a separate record and requires a unique name. If you loaded an existing examination, change the name before saving a copy; this never updates the original by matching its name.

To correct an existing examination, load it from **Saved**, open the editor, make the correction, and choose **Correct existing examination**. Confirm the prompt. This keeps the same record ID and may keep the same name. The previous version is retained in history; existing treatment snapshots remain unchanged. A stale correction from another tab is rejected without losing the editor's input. Recover your edits under a new name or copy them before loading the latest saved record.

Names are unique within your private account. Case, accents, repeated/outer whitespace and Greek final sigma variations do not distinguish names. Another account may use the same name. Duplicate names are rejected on both creation and renaming, including concurrent requests. Previously existing duplicate names are not automatically renamed or deleted; give those records distinct names when next saving. An unsaved draft is not a reservation of a name.

**Resume draft** remains available in the header on small screens. Starting a new examination, using a template, importing, or opening a different examination for editing asks before replacing an existing device draft. Cancel keeps the existing draft; choose **Resume draft** to recover it. Confirming replacement allows the new examination to take its place.

Each editor change is recorded immediately as a temporary draft on the current device, including the last edit before closing the drawer. Accepted CSV imports are also retained as drafts. A blank examination is not offered as an unfinished draft. If editing is interrupted, select **Resume draft**. If browser storage is unavailable, editing still works but draft recovery is unavailable; save the examination before leaving.

Recovered changes are not saved to the private library until you choose **Save as new examination** or confirm **Correct existing examination**. A successful save removes its draft unless another tab has replaced that draft in the meantime.

## 5. Recording examination context

### Sample comparability

Record as much of the following as is available:

- specimen type;
- laboratory method;
- collection type and time;
- fasting duration;
- urine normalisation method;
- exercise before collection;
- recent illness;
- medication context; and
- menstrual context, when relevant.

These details contribute to the comparison-quality review. MitoTrace reports **Context recorded**, which describes how much applicable context is present across both examinations, separately from **Matching**, which describes the proportion of details recorded at both examinations that match. Urine normalisation is assessed when a urine specimen or a normalisation method is recorded. Menstrual-cycle context is assessed when it is recorded at either examination. A blank or whitespace-only recent-illness field counts as missing context, not as a confirmed absence of illness, stress, or poor sleep. It does not contribute to the matching calculation unless both examinations contain an explicit entry. Enter **None** only if you can confirm that none of these applied; leave unknown information blank.

The headline label uses the more conservative of context completeness and recorded-context matching, so a few matching fields cannot hide substantial missing context. These measures describe documentation and recorded comparability; they are not confidence intervals, statistical-significance tests, or medical-certainty scores.

A recorded difference in specimen type, laboratory method, or urine normalisation also caps the comparison-quality score at 54 and prevents a closely-matching headline. The separate percentages still describe the recorded fields; a high matching percentage does not override a critical difference. This is a conservative documentation rule, not a validated clinical score or proof that equal wording makes measurements comparable.

### Diet and intervention

The intervention area can record:

- plan name and start date;
- adherence percentage;
- foods increased or reduced;
- supplements;
- medication changes;
- exercise changes;
- significant events; and
- clinician notes.

These fields place context beside laboratory changes. They do not establish causation.

### Patient outcomes

Scores can be recorded for energy, sleep, digestion, mood, exercise tolerance, and pain. Weight, waist circumference, and the patient’s primary goals can also be recorded.

Use the same scoring approach at each examination. Pain is displayed as reported; a lower value may be preferable.

The six outcome scores must be numbers from 1 to 10; weight and waist must be positive numbers. These checks apply during CSV import and saving, including private storage. Existing invalid values are not rewritten: they are excluded from numerical charts and summaries, identified in the data-quality review, and labelled as invalid in encrypted reports. Correct them against the original examination before saving again.

Adherence must be between 0 and 100 percent, and fasting duration must be zero or a positive number of hours. Blank values remain allowed. Decimal points and commas are accepted. Invalid values stop CSV import and saving; malformed non-text context fields are rejected with a validation message.

### Blood and biochemical examinations

Expand **4 Blood and biochemical examinations** in the examination editor. This panel stores blood results with the visit that produced them and keeps them separate from metabolomic markers. It provides dedicated fields for the complete blood count and differential, HbA1c, total/HDL/LDL cholesterol, triglycerides, ApoB, uric acid, calcium, iron, ferritin, PTH, TSH, anti-thyroglobulin and anti-TPO.

For every examination, record the result, unit, laboratory reference wording, specimen, method and any laboratory note exactly as printed. Reference wording is free text so one-sided limits such as `<4.11` and category-based lipid thresholds can be preserved without inventing a low or high endpoint. The panel also records the collection date/time and source report name. Blood results do not enter Krebs-cycle flags, metabolite trajectories, marker-combination rules or food guidance.

The first saved examination's previously transcribed `26661 BIO` panel is migrated into these structured fields when that examination is loaded. Correcting the existing examination persists that migration on the same record and retains the previous version in history. The same empty fields are available for every later saved examination. Do not copy values between visits: each visit must be transcribed from its own report.

Single-examination and complete-timeline CSV exports include entered blood results. Re-importing a MitoTrace export restores recognised blood-examination rows alongside metabolite rows. Unknown blood-examination names are reported for review rather than silently merged.

## 6. Entering metabolite results

### Measurement fields

For each metabolite, enter only information present on the report or explicitly supplied by the clinician:

- result value;
- detection state;
- reported detection or quantification limit;
- unit;
- laboratory low and high limits; and
- clinician target low and high limits.

MitoTrace accepts decimal points during entry but stores numerical decimals using decimal commas for consistent display.

Before saving, MitoTrace checks every result, range endpoint, clinician target, and reported detection or quantification limit. These fields must contain a number when completed; decimal points and decimal commas are both accepted. Saving also stops when a completed low endpoint exceeds its corresponding high endpoint. The correction message names the affected metabolites and fields. The same checks run again at private storage, so invalid values cannot bypass the editor.

### Detection states

Use the appropriate non-numeric state instead of inventing a numerical value:

- Not tested
- Not detected
- Below detection limit
- Below quantification limit
- Present but not quantifiable
- Above reportable range

These states remain distinct in the editor, cycle map, trajectories, and exports. **Not tested** does not count as an entered result. Other reported non-numeric states count as recorded results, but none is treated as zero or used in numerical changes, bar heights, food flags, or paired cycle patterns. Selecting a non-numeric state clears the numerical result; enter a reported limit separately when supplied. An above-reportable-range result is not the same as a measured value above a reference interval. Old records containing only a legacy “not detected” flag retain that label; verify the original report if its exact state was not saved.

### Laboratory ranges and clinician targets

Use the range selector to switch between:

- **Laboratory range:** The interval printed on the laboratory report.
- **Doctor target:** A separate range supplied by the treating clinician.

Do not copy population intervals or online “optimal” ranges into the clinician target fields unless the clinician has explicitly selected them for the patient.

## 7. Understanding colours and flags

- **Red:** Above the selected range.
- **Green:** Within the selected range.
- **Amber:** Below the selected range or another mixed paired pattern, depending on context.
- **Blue:** More context, a range, or a paired value is needed.
- **Grey:** A non-numeric result state, or no numerical measurement depending on the chart. Read its label to distinguish not tested, not detected, and reporting limits.

A coloured flag is a question for review, not a diagnosis. Select the information button beside a metabolite to view the same interpretation notes available during data entry.

## 8. Importing a CSV

1. Select **Import CSV**.
2. Choose a CSV file of up to 5 MB containing one examination.
3. Review the detected column assignments.
4. For each MitoTrace field, choose the corresponding CSV column or **Not present**.
5. Ensure **Metabolite name** and at least one useful result or range column are mapped.
6. Optionally select **Save these assignments as a private laboratory profile**.
7. Give the profile a recognisable name.
8. Select **Import and review**.
9. Review all imported results, units, ranges, context fields, and skipped rows. MitoTrace indicates when examination context was restored from one of its own exports. If rows were skipped, an expanded review panel names every distinct unrecognised analyte from the file.
10. Select **Save as new examination** when the examination is correct.

**Not present** explicitly excludes that field, even if automatic detection found a matching column. Saved profiles retain this choice. A missing assigned column stops import for review; a metabolite name column must be assigned. Unknown non-empty result states also stop import: confirm the source meaning and use a supported detection state before retrying. They are never silently treated as measured.

MitoTrace stops the import if more than one usable row matches the same recognised metabolite. The error names the duplicated metabolites. Keep one intended row for each metabolite in the source file, then import it again; MitoTrace never chooses which duplicate result to keep.

### Reusing laboratory profiles

When a later CSV has the same header layout, MitoTrace automatically looks for a matching saved profile. You can also select a profile manually.

If the laboratory changes its export format, return to **Automatic detection**, correct the assignments, and save a new profile. Obsolete profiles can be deleted from the import assistant.

## 9. Saved datasets and version history

Select **Saved** to open the dataset library.

If another tab changes the library during loading, a changed record count or incomplete unique-record count triggers a fresh load from the beginning, up to three attempts. Failed attempts are not merged. If the inconsistency persists, loading reports an error instead of accepting a known-incomplete library. Finish edits in other tabs, then reload. This protects both the main library and treatment examination choices; it is not an atomic snapshot of all simultaneous edits.

MitoTrace loads the private library in bounded pages until every saved examination has been retrieved. Search, sorting, the longitudinal timeline, food-history review, and complete-timeline export then use the complete loaded library rather than only the first page.

Use **Find an examination** to search by examination name, sample date, laboratory, or laboratory method. Use **Sort saved examinations** to arrange results newest first, oldest first, or alphabetically by examination name. The count beside these controls shows how many saved examinations match. Select **Clear search** when no examinations match.

- **Load:** Opens an examination for review or editing.
- **Use as template:** Creates a new unsaved follow-up using that examination's laboratory details, units, and ranges while clearing results and visit-specific context.
- **Export CSV:** Downloads that examination directly without first loading it.
- **History:** Appears after a saved examination has been updated. Open it to review earlier versions.
- **Delete:** Permanently deletes the selected examination after confirmation.

Correcting an examination preserves its previous state in the version history. Loading an earlier version lets you inspect it, save it under a unique name as a new examination, or restore it as the current version with **Correct existing examination** and confirmation. Restoring also preserves the version it replaces; a stale library must be reloaded before correction.

### Exporting one examination

Select **Export CSV** beside an examination in **Saved**, or load it and select **Export current CSV** near the bottom of the main page. The structured file contains one row per metabolite together with the examination context, outcomes, units, ranges, targets, and detection states. Metabolites without a reported result are labelled **not-tested**, not measured.

The import assistant can map the metabolite result, unit, range, target, and detection-state columns from this file. When the file was produced by MitoTrace, it also restores the examination name, date, laboratory, notes, sample context, interventions, and outcomes. Review every restored field before saving.

An imported export opens as a new unsaved examination. Database identity, creation and update timestamps, and revision history are not restored. This prevents an imported file from silently replacing an existing saved examination.

### Exporting the complete timeline

1. Select **Saved**.
2. Select **Export timeline CSV** at the bottom of the dataset library.
3. Store the downloaded file in an appropriately protected location.

The timeline export contains every saved examination and one row for each metabolite in each examination. It includes sample context, intervention details, outcomes, values, units, detection states, laboratory intervals, and clinician targets. The export is created entirely in the browser and is not uploaded elsewhere.

If the private library cannot be loaded or refreshed, MitoTrace displays a visible message with **Try again**. When a complete library was loaded earlier in the same session, it remains visible while the refresh is retried. Do not treat a failed or still-loading library as a newly generated complete export.

The combined timeline CSV is intended for review, analysis, or data portability. It is not a one-click MitoTrace restore file. To re-import laboratory data, use an individual examination CSV and review it through the normal import assistant.

## 10. Using the longitudinal timeline

### Examination rail

The timeline is arranged by sample date. Labels such as **Baseline**, **Day 30**, or **Month 4** show elapsed time from the first examination. Select an examination card to load it into the cycle view.

**Play cycle changes** automatically steps through the examinations. Select **Pause timeline** to stop.

### Choosing a comparison

1. Choose the starting examination under **Compare from**.
2. Choose the later examination under **Compare to**.
3. Use the swap button to reverse them when required.

MitoTrace shows the time between examinations and identifies same-examination or reverse-order comparisons.

Choose two different examinations. Selecting a record on both sides produces no measured-change or repeated-pattern classification, no outcome change, and disables comparison CSV and clinician report creation. Two distinct records collected on the same day are labelled **Same date · different examinations**, not “Same examination”; identical dates alone do not establish a follow-up sequence.

### Comparison quality

The comparison-quality panel displays two separate percentages:

- **Context recorded:** How much applicable comparison context is present across the two examinations.
- **Matching:** How much of the context recorded at both examinations matches.

The review checks laboratory, specimen type, laboratory method, collection type and time, fasting duration, urine normalisation when applicable, exercise, recent illness, stress or poor sleep, medication context, and menstrual-cycle context when recorded. Its headline label is deliberately conservative and its reasons identify missing or changed details. Review those reasons before interpreting changes.

### Summary metrics

- **Moved into range:** Outside the selected range at the starting examination and inside it later.
- **Newly outside range:** Inside initially and outside later.
- **Persistent patterns:** Outside the selected range at both examinations.
- **Range review needed for classification:** Both numerical values and matching units are present, but the selected range is missing or differs between examinations. The numerical change remains visible without claiming improvement, persistence, or a newly outside result.
- **Comparable outcome change:** Change in the average patient-reported score using only domains recorded at both selected examinations. The card states how many shared domains were compared. Lower pain or headache scores count as improvement. If no scored domain is shared, MitoTrace displays a dash instead of comparing unrelated outcomes.

### Filtering measured changes

Use **Category** and **Status** to narrow the change list. Select **Show all changes** when more than nine changes match.

Select a metabolite name in the change list to jump directly to that metabolite in the trajectory section.

Percentage changes are shown only when both numerical results have explicitly recorded, matching units (ignoring letter case and surrounding spaces). Two blank units do not establish comparability. No unit conversion is performed. Bar heights are hidden when numerical results have missing or different units.

### Exporting the selected comparison

1. Choose the examinations under **Compare from** and **Compare to**.
2. Select **Export comparison CSV**.
3. Store or share the downloaded file using an appropriately protected location or channel.

The comparison export includes every metabolite with a measured numerical result in both selected examinations and explicitly recorded matching units. Incomplete or different sample context no longer blocks the file: affected rows are marked **not verified** in the **Comparability** column, list the missing or different fields under **Comparability reasons**, and use the classification `not-comparable`. Missing or changed selected ranges with compatible context produce `range-needed`, not an improvement or newly outside claim. The file records the original values, unit, earlier and later range status, change classification, absolute and percentage change, selected range basis, the conservative comparison-quality score, context-recorded percentage, recorded-context match percentage, quality reasons, shared outcome domains, and comparable outcome change. It is created entirely in the browser and is not uploaded elsewhere.

The button is unavailable while MitoTrace is showing demonstration data, when the same examination is selected twice, or when the selected examinations have no same-unit numerical metabolite results in common. Hover over the disabled button, or focus its surrounding help control with the keyboard, to see the exact reason. The CSV describes measurements and comparison context; it does not provide a diagnosis or establish causation.

## 11. Individual outcome trajectories

The outcomes panel charts each recorded outcome separately across examinations:

- energy;
- sleep;
- digestion;
- mood;
- exercise tolerance;
- pain;
- weight; and
- waist circumference.

Each card shows how many examinations contain a value. Score-based outcomes use their 1–10 scale; weight and waist are scaled only within their own metric.

## 12. Metabolite trajectories

### Choose a category

Use **Metabolite category** to select Krebs cycle, carbohydrate and ketones, organic acids, omega-3/omega-6 fatty acids, monounsaturated fatty acids, saturated fatty acids, or micronutrients.

Choose **All categories** to browse the complete metabolite catalogue. Use **Find a metabolite** to filter the current category, all categories, or favourites by metabolite name or recognised alias. Clear the search to restore the complete selected view.

### Show recorded results only

Select **Show results only** to hide metabolites that have no recorded result in any examination. The counter shows how many metabolites are available in the current view.

### Favourite metabolites

Select the star beside a metabolite to add or remove it from favourites. Select **Show favourites** to create a compact cross-category trajectory view.

Favourites and the selected trajectory view are remembered on the current device.

### Reading a trajectory card

Each trajectory card includes:

- the metabolite name and information button;
- one bar per examination;
- the status colour for each examination;
- an elapsed-time label beneath each bar;
- every recorded value; and
- the number of examinations with a result and the recorded unit.

Bar height is relative within that metabolite only. Do not compare the height of one metabolite’s bars with another metabolite’s bars.

## 13. Using the food discussion planner

The **Food guide** individual-marker cards review every numerical result that is above or below the currently selected laboratory range or clinician target. They do not generate guidance for values without a usable selected range. The separate **Marker combinations** review always uses laboratory ranges, as described below.

Each expanded card shows:

- the metabolite, recorded value, selected range, and status;
- **Foods to discuss** when a defensible food link is available, or a **Food decision** explaining why no metabolite-specific change is supported;
- why the result may be relevant;
- what should be verified before changing food;
- a context-readiness checklist;
- a safety boundary; and
- the authoritative evidence source or sources used; and
- the date the curated evidence registry was reviewed.

### Reviewing marker combinations

A low-direction combination requires a recorded lower laboratory limit for each low-direction marker; a high-direction marker requires an upper limit. The opposite limit alone cannot establish absence of the combination: the result is **Cannot assess: incomplete results**. A valid one-sided range is sufficient when it contains the required limit.

Individual EPA/DHA food cards use the same blood-specimen and laboratory-method safeguard as the combination card. With unknown context or a urine specimen, they show **Context first** and withhold food examples, including in downloads and when doctor targets are selected. Record accurate context from the original report; do not change it merely to unlock foods.

The **Marker combinations** section below **Food fit settings** reviews four pairs in the selected examination: low EPA + low DHA; high oxalate + low citrate; high lactate + high pyruvate; and high methylmalonate + low 5-MTHF. Expand a card to see each value, laboratory range and required direction. Status is **Combination observed**, **Combination not observed**, or **Cannot assess: incomplete results**. All required results must be numerical with units and valid laboratory ranges. A missing or non-quantified result is not normal or zero.

These cards always use **laboratory ranges**, even with **Doctor target** selected. They never combine different visits and are independent of the individual-card search and filters. A co-occurrence is not a diagnosis, validated risk score or evidence of impaired Krebs-cycle efficiency. No match does not exclude disease; combinations outside this four-rule registry are not evaluated.

Matched cards explain **Evidence applicability**, **Before applying the evidence**, **Dietary discussion**, and **Research and guidance**:

- EPA/DHA: general adult seafood guidance, not a dose to normalise laboratory values. Tagged food examples require a recorded blood specimen and method and follow Food fit settings. An unspecified/mixed specimen needs source-report review. No Omega-3 Index is calculated.
- Oxalate/citrate: stone-prevention discussion only after a clinician reviews stone history and appropriate 24-hour urine testing. Spot organic-acid values cannot establish stone risk. Do not remove calcium or prescribe fluids/citrate from the panel.
- Lactate/pyruvate: clinical and collection review, not a diet or vitamin prescription. No ratio is calculated and blood evidence is not applied diagnostically to urine.
- Methylmalonate/5-MTHF: a safety prompt to review B12 and folate, not a validated combined deficiency test. Confirm appropriate blood tests and kidney/absorption context; do not self-treat with high-dose folate alone.

Registry v1 was reviewed **11 September 2026**, using selected research and guidance within **2006–2026**, including the 2015 Mitochondrial Medicine Society consensus, 2018 AHA advisory, 2024 NICE B12 guideline, current EAU guidance and NIH fact sheets. It is not a systematic review of all studies or a clinically validated recommendation engine. Sources support the stated discussion and limitations, not the app's pair-matching algorithm. Existing individual-marker cards retain their separate review date.

The downloaded discussion brief includes all four combination statuses and the matched explanations, filtered examples and citations, even if an individual-card filter is active. It can be downloaded when a lab-based combination is present even if the selected doctor targets produce no individual flags. Data stay in the existing browser workflow; no results are sent to a research or AI service. This review does not link a later change causally to a supplement or replace the Doctor’s plan & response report.

If a combination cannot be assessed, verify both original results, units and laboratory limits. If food examples are withheld, verify the examination's specimen and method rather than selecting a different specimen merely to unlock suggestions. A critical laboratory alert or severe acute illness needs immediate medical attention; do not wait four or five months for the next dataset.

### How the complete timeline is used

For each flagged metabolite in the current examination, MitoTrace reviews its scored history through the selected examination date, using the current examination and earlier dated saved examinations. Future, same-day, and undated saved examinations are excluded because they cannot establish an earlier visit. If the current examination has no date, only its own result is used. Loading an older examination therefore cannot use a future result as its predecessor.

In demonstration mode, saved personal examinations are excluded from the food guide. The guide displays a fictional-data notice and downloaded demo briefs are labelled **FICTIONAL DEMONSTRATION**.

- **Recurring:** The metabolite is outside its selected range in at least two scored examinations.
- **Newly outside:** The previous scored examination was within range and the current examination is outside range.
- **Mixed:** The recorded history does not form a simple recurring or newly outside pattern.
- **Units differ:** Historical values are displayed, but the card is not trend-prioritised because the units are not directly comparable.
- **Context needs review:** Specimen type or laboratory method is missing or differs across scored visits, or applicable urine normalisation is missing or differs. Historical values remain visible without a recurring or newly outside classification. Equal units alone do not establish comparable specimens or methods.
- **Single examination:** Only one scored value is available.

Recurring patterns appear before newly outside, mixed, mixed-unit/context-review, and single-examination cards. The **Longitudinal pattern** filter includes **Context needs review**. Within each card, the value strip shows the date, value, unit, and status for every scored examination. Each examination is classified against its own recorded selected range; MitoTrace does not reuse the current range for older results. Matching recorded specimen, method and applicable urine normalisation is a conservative prerequisite, not proof of clinical comparability.

This ordering prioritises review, not medical severity. A newly abnormal or single extreme result can still require urgent clinical attention, while a recurring mild flag may reflect stable collection, method, diet, medicine, or physiology rather than disease.

### Using context readiness

Each expanded card checks whether nine interpretation details are recorded for the current examination:

- measurement unit;
- the selected laboratory range or doctor target;
- sample date;
- specimen type;
- laboratory method;
- collection or fasting context;
- medicine context;
- supplement context; and
- at least one repeated scored measurement.

Recorded items show a check mark. Missing items show **Clarify**. Enter an explicit statement such as `None` or `No change` when that accurately documents medicine or supplement context; a blank field remains unrecorded.

The number is a documentation-completeness count only. It is not a medical-confidence score, evidence grade, severity scale, urgency assessment, or guarantee that a recommendation is appropriate. A complete checklist can still accompany a misleading or clinically important result, and a missing field does not make a result unimportant.

### Finding a food-guide card

Use the controls above the cards when an examination has many flagged results:

- **Find a flagged metabolite** searches the metabolite names in the current food review.
- **Longitudinal pattern** limits cards to recurring, newly outside, mixed, mixed-unit, or single-examination results.
- **Current status** limits cards to high or low results.
- **Food options only** limits the review to cards with curated food options. Context-first cards remain important because they prevent a nonspecific result from being converted into a guessed diet.
- **Clear card filters** restores the complete set of flagged cards.

The count above the controls shows how many cards match out of the complete flagged set. Card filters change only what is displayed; they do not change the examination, ranges, prioritisation, Food fit settings, or downloaded discussion brief.

### Applying Food fit settings

Expand **Food fit settings** above the result cards to make the curated examples better match the person who will eat them:

1. Choose **No food-pattern filter**, **Pescatarian**, **Vegetarian**, or **Vegan**.
2. Under **Hide examples containing**, optionally select fish or shellfish, dairy, egg, tree nuts, or soy.
3. Review the remaining examples in each expanded metabolite card.
4. Select **Reset food fit** to return to the unrestricted default.

The selected settings are remembered only on the current device. They hide tagged examples; they do not create replacement foods, change metabolite interpretation, or alter saved examinations. Context-first safety instructions are never filtered.

If every curated example for a card is hidden, MitoTrace displays **No curated food example remains** instead of proposing an unreviewed substitute. A note on the card shows how many examples were hidden.

Food fit settings are an organisation aid, not an allergy checker. They do not inspect product ingredients or manufacturing cross-contact, assess food–medicine interactions, or establish that a food is clinically suitable. Verify labels and use qualified allergy, medical, or dietetic advice where appropriate.

### Downloading a food discussion brief

Select **Download discussion brief** above the food-guide cards to create a plain-text preparation document for a clinician or registered dietitian. The brief includes:

- the current examination name, sample date, and selected range basis;
- the active dietary-pattern and hidden-example settings;
- every currently flagged metabolite, value, range, and longitudinal history;
- the context-readiness count and every recorded-or-clarify item;
- the compatible curated food examples or context-first decision;
- how many examples were hidden by Food fit settings;
- the **Why**, **Verify first**, and **Safety boundary** text; and
- every evidence link used by the card.

The brief contains all flagged cards even when search, pattern, status, **Food options only**, or **Show first six** limits the cards on screen. It is a discussion aid, not a prescription, and does not calculate nutrient targets or supplement doses.

The downloaded `.txt` file is not encrypted and may contain sensitive health information. It is created on the current device; MitoTrace does not upload the generated brief. Store and share it only through a method appropriate for the intended recipient. Use the separately documented encrypted clinician package when an encrypted MitoTrace file is required.

### Current targeted guidance

The first curated release contains dedicated rules for:

- low 25-hydroxyvitamin D;
- low 5-MTHF;
- high methylmalonate;
- low ALA, EPA, or DHA;
- low linoleic acid;
- high oxalate; and
- high 5-HIAA.

Every other above- or below-range metabolite receives its existing metabolite-specific interpretation and an explicit statement that no isolated food change is supported. MitoTrace deliberately prefers no recommendation over an unsupported recommendation.

### Evidence scope and update policy

The planner uses a curated, versioned evidence registry reviewed on 1 September 2026. Every card now labels the registry review date beside its source links. It currently links to NIH Office of Dietary Supplements fact sheets, NIH MedlinePlus/NIDDK food guidance, Mayo Clinic Laboratories preparation guidance, and the existing metabolite interpretation sources.

The low-linoleic-acid rule reflects authoritative guidance that linoleic acid is an essential omega-6 fatty acid and that common dietary sources include liquid vegetable oils. The rule does not equate a low laboratory value with essential-fatty-acid deficiency, calculate an intake target, or recommend adding energy without considering substitution and the complete clinical context.

It does not perform a live literature search, include every publication, calculate nutrient requirements, or prove that a metabolite abnormality came from food. Scientific literature is incomplete, sometimes conflicting, and changes over time; MitoTrace must not describe its evidence set as “all scientific data.” Future evidence additions require source review, conservative wording, tests, and a manual update.

### Safety limits

- Do not use the planner to start, stop, or dose a supplement.
- Do not stop a prescribed medicine because of a food-guide card or laboratory preparation note.
- Food fit settings do not make the planner an allergy or interaction checker. Food allergies, pregnancy, kidney or liver disease, diabetes, eating disorders, malabsorption, fluid restrictions, and medicine interactions are not fully assessed.
- A clinician or registered dietitian should review unexpected, persistent, severe, or clinically concerning results and any substantial diet change.

## 14. Data-quality centre

The readiness score checks for:

- missing or invalid examination dates;
- duplicate dates;
- different laboratory methods;
- measured results without the selected range; and
- missing units and incompatible units across measured visits; and
- invalid outcome scores, weight, waist, or intervention dates.

Select **Review current examination** to correct the loaded examination. A high readiness score improves organisation and comparability but does not validate the medical meaning of the data.

## 15. Creating a clinician report

**Clinician report** is disabled for the fictional timeline. Save at least two real examinations and load a real examination to leave demonstration mode before printing a report or creating an encrypted clinician package. Demo food briefs remain separately available with explicit fictional-data labels.

1. Set the desired **Compare from** and **Compare to** examinations.
2. Choose the metabolite category or favourite view to include.
3. Select **Clinician report**.
4. Choose whether to include:
   - comparison summary and measured changes;
   - collection, intervention, and clinical context;
   - individual outcome trajectories; and
   - the selected metabolite trajectory.
5. Select **Print or save PDF**.
6. Use the browser’s print dialog to print the report or save it as a PDF.

The interpretation boundary is retained in the report.

## 16. Creating an encrypted clinician package

An encrypted package keeps the site owner-only while allowing a report file to be shared separately.

The handoff always names the selected **Laboratory range** or **Doctor target** basis and includes comparison-quality cautions. When measured changes are included, each comparable metabolite lists both reported values, units, selected range endpoints (including one-sided limits or “Not recorded”), and statuses. The range basis is preserved even when comparison details are deselected. This context enables review; it does not validate the ranges or establish a diagnosis.

1. Open **Clinician report** and select the desired report sections.
2. Enter a strong passphrase of at least 12 characters.
3. Enter the same passphrase again.
4. Select **Download encrypted package**.
5. Send the downloaded HTML file through an approved secure channel.
6. Send the passphrase through a different secure channel.
7. The clinician opens the file locally, enters the passphrase, and selects **Unlock report**.

The package uses AES-256-GCM encryption with a key derived in the browser. The passphrase is never uploaded or stored by MitoTrace.

Important limitations:

- The passphrase cannot be recovered if it is forgotten.
- Anyone who obtains both the file and passphrase can read the report.
- Do not send the file and passphrase together.
- Use communication methods approved by the patient’s clinician or organisation.

## 17. Privacy and storage

- The **Doctor’s plan & response** library stores supplement labels, treatment cycles, reported intake and examination/formula snapshots in the private database, separated by signed-in account. It does not send records to an external AI, translation or supplement service. Its catalogue is account-specific, not shared between patients.
- Treatment JSON exports and downloaded reports are unencrypted. They are generated on the device; protect any files you share. Existing examination CSVs and encrypted clinician packages do not include this separate library; use **Export saved records** for the complete treatment library.
- Treatment editor changes must be saved explicitly; they are not recoverable drafts. The app warns before discarding edits. Deleting a catalogue entry does not remove its snapshots from saved cycles. Deleting a treatment cycle is permanent and does not delete its source examinations.

- Saved examinations, laboratory import profiles, and revision history are stored in the private site database and separated by the signed-in account.
- Language, theme, trajectory preferences, favourites, Food fit settings, and unfinished drafts are stored only on the current device.
- Food discussion briefs are generated as unencrypted text downloads on the current device. MitoTrace does not upload the generated file.
- Current-examination CSV export, complete-timeline CSV export, selected-comparison CSV export, and encrypted-package creation happen in the browser.
- Food-guide rules run in the browser against the currently loaded examination. Values are not sent to an external recommendation or artificial-intelligence service.
- Greek interface and manual translations are packaged with MitoTrace. Switching language does not send examination content to an external translation service.
- Closing the browser does not delete saved examinations.
- Clearing browser storage can remove local preferences and unfinished drafts but does not remove saved private examinations.

## 18. Troubleshooting

### Treatment records will not save or the report is unavailable

Check required label information, valid dates, non-negative amounts and actual days/week between 0 and 7. The baseline must be a saved examination with a valid date; follow-up must be a different, later examination. Supplement periods must start on or after baseline and before follow-up. Split changes for the same product into non-overlapping periods. A diet-only cycle is allowed.

Save the cycle after linking follow-up to generate a report. Unsaved changes hide the previous report. If another tab changed the record, the app prevents overwriting it: copy any edits you need to keep, select **Reload library**, reopen the record and reconcile your changes. Storage errors retain the open editor's input; retry without navigating away.

### A treatment report does not calculate a numerical change

In a saved treatment cycle, the selected examination's name and date come from the retained snapshot, matching the report even if the source examination was later renamed, redated or deleted. Choosing a different examination shows its current library details without the snapshot-retained label until saved. No historical examination data is rewritten by this display correction.

For supplement ingredient totals, an explicitly recorded **0 actual capsules/tablets/scoops/other displayed units** or **0 actual days/week** means zero intake for that period, even if the label quantity is unknown. This period does not mark the ingredient total incomplete or hide a known daily average. Other periods with genuinely unknown intake or ingredient amounts remain incomplete. Missing product formulas cannot produce ingredient-specific rows.

Missing or different specimen type, method or applicable urine normalisation prevents a verified clinical comparison, but same-unit numerical shifts remain visible and are labelled **Comparability not verified**. Missing/different units or non-numerical detection states still prevent calculation of a shift. Missing or changed laboratory limits prevent range-transition conclusions. Review the examination context with the laboratory or clinician; do not fill unknown details with guesses. Saved snapshots are deliberately not rewritten when source records change. Use **New plan version for this examination** when corrected examination snapshots are needed.

### My context percentage changed after the correction

Earlier versions counted blank recent-illness fields as matching “None recorded” entries. Blank fields now count as missing. Existing saved records are not rewritten; comparison badges, newly generated reports, and exports use the corrected calculation. Previously downloaded files are unchanged and can be regenerated if needed. **Matching** can still show 100% when the few details actually recorded at both examinations match, even if **Context recorded** is low. If no fields can be compared, Matching shows a dash rather than a percentage. This is a documentation measure, not a health assessment.

### My date field uses a different order

The native date picker follows browser and device locale settings. Use the picker or the displayed field order, and verify the full calendar date before saving; do not assume the day always appears first.

### I cannot reach the page behind an open dialog

This is intentional: keyboard focus stays in the open dialog. Press **Escape** or select its Close button to return to the page. If controls do not fit on screen, scroll within the dialog or adjust browser zoom. Use an up-to-date browser with native modal-dialog support.

### My saved examinations do not appear

- Confirm that you are signed in with the same account used to save them.
- Use **Try again** in the message above the timeline.
- The **Saved** count shows an ellipsis until all pages have loaded; wait for a number before assuming the library is empty.
- If the private store remains unavailable, wait and try again later.

### My CSV is rejected

- Confirm it is a CSV file smaller than 5 MB.
- Confirm the file contains a metabolite or analyte column.
- Review the delimiter and column assignments.
- Ensure at least one result, range, target, or detection-state column is present.

### Some CSV rows were skipped

Open the **Review unrecognised analytes** panel above the imported examination fields. It lists every distinct laboratory analyte name that MitoTrace did not recognise; repeated rows with the same spelling appear once. Check the laboratory spelling and enter supported analytes manually when appropriate. A listed analyte is not evidence that the laboratory result is unimportant—it only means MitoTrace could not match the name safely.

### CSV selection and examination identity

Distinct examination names, including Greek names, remain distinct even when their sample dates match. Multi-examination files must be separated before import.

Choosing a new CSV clears the previous file and assignments immediately. If the new file is invalid or exceeds 5 MB, importing remains unavailable until a valid file is selected. A slower previous file read cannot replace your latest selection.

### Switching revision histories

When switching between saved examinations' revision histories, only the most recently requested history is shown. Closing the saved library cancels pending history display updates.

### My CSV contains duplicate metabolite rows

MitoTrace stops before creating an imported examination when two or more usable rows resolve to the same recognised metabolite. Review the metabolite names shown in the error, confirm which laboratory row belongs in this examination, remove or separate the duplicates in a copy of the CSV, and import again. No duplicate row is selected or overwritten automatically.

### The complete timeline CSV does not import as one examination

This file combines all saved examinations for external review and portability. To prevent rows from different examinations being silently merged, MitoTrace rejects multi-examination CSV files before import. Import an individual examination CSV through **Import CSV**, then review its column assignments, context, and results before saving.

### Bars are very small or hidden

- A short line can mean no numerical result was recorded.
- Bar heights are hidden when units are missing or differ across examinations.
- Check the values and units in the saved examinations.

### Comparison results look unexpected

- Verify the comparison direction.
- Check the selected range basis.
- Review units, sample type, laboratory method, and reference intervals.
- Use the data-quality centre and comparison-quality reasons.
- Choose two distinct saved examinations; a record compared with itself cannot demonstrate persistence.

If an earlier “improved” result now says **Range review needed for classification**, the selected range is missing or differs between examinations. Enter only a range supported by the laboratory or clinician; the app no longer treats an unclassified result as within range. If the headline warns about specimen, method or normalisation differences despite a high matching percentage, review that difference before interpreting numerical changes. Previously downloaded reports are unchanged; regenerate them to use these corrections.

### Clinician report is unavailable

The timeline is showing fictional data, either because demonstration mode is active or fewer than two real examinations are saved. Save and load real examinations before creating a clinical handoff. No saved examination is changed by this safeguard.

### I cannot reach the bottom of an examination section

In **Review current examination** / **Enter laboratory results**, sections **1**, **2** and **3** share one scrollable examination panel. Expand a section, then scroll inside the panel with the mouse wheel, trackpad or touch to reach its remaining fields, measurements and Save button. You can also focus the panel with Tab and use Page Down/Page Up. The page behind the dialog stays locked while the dialog is open. The same scrolling works with several sections expanded, enlarged text and short windows.

The examination has a dedicated visible blue scroll handle on its right edge, with up/down buttons. Drag the handle down or press the down button to move through the whole form to the Save button, even if your browser hides its native scrollbar. The handle follows mouse-wheel scrolling and adjusts when sections expand or collapse. Keyboard users can Tab to **Examination scroll position** and use the arrow keys, Home or End. These controls only move the view; they do not change or save examination data. Only section 2 can be open, or all three sections can be open together. If you are still seeing an older layout after an update, finish or save any unsaved work before reloading the page.

### My examination will not save because of measurement fields

Read the correction message above the examination form. Replace non-numeric text in result, range, target, or reported-limit fields with the numerical value printed by the laboratory. Both `1.5` and `1,5` are accepted. If the report uses a non-numeric state such as below detection limit, select the matching **Result state** and enter only the numerical reported limit, when one is supplied. Confirm that each completed low endpoint is less than or equal to its high endpoint, then save again.

### The food guide shows no cards

- Confirm that the current examination contains numerical results.
- Confirm that the selected laboratory range or clinician target is recorded.
- Check whether the results are inside that selected range.
- Select **Clear card filters** if the matching count is zero but flagged results exist.
- Switch the range basis only when the alternative ranges were supplied by the laboratory or clinician.

### The food guide says context first

This is intentional. MitoTrace could not support a metabolite-specific food change from that isolated result. Expand the card to review why, what context is missing, and the evidence source. Do not treat the absence of a food suggestion as proof that the result is unimportant.

### The food guide says units differ

The historical values use different units or at least one scored examination has no unit. MitoTrace displays the recorded values but does not use them to prioritise a longitudinal pattern. Check each laboratory report and correct units only when the source report confirms the change; do not convert or guess units inside MitoTrace without an approved clinical method.

### The food guide says Context needs review

Check specimen type, laboratory method and applicable urine normalisation in each scored examination. A serum result and a urine result are not grouped as recurring merely because their units match. Enter missing details only from reliable records; genuine differences should remain visible for clinician review.

### The food guide says no curated food example remains

The current dietary-pattern or example-exclusion settings hid every curated example for that card. Expand **Food fit settings** to review or reset the filters. Do not treat the empty list as evidence that the metabolite is unimportant, and do not substitute a different food automatically. A registered dietitian can help identify a suitable option when restriction or allergy safety is complex.

### A context-readiness item says Clarify

The corresponding detail is blank in the current examination, or there is no second scored result for **Repeated measurement**. Open the examination editor and record only information supported by the laboratory report or known visit context. Use an explicit `None` or `No change` only when it is accurate. Do not invent a unit, method, range, medicine history, supplement history, or collection condition to increase the count.

### Download discussion brief is unavailable

The button remains unavailable until the current examination has at least one above- or below-range numerical result with a usable selected range, or one observed laboratory-based marker combination. Record the results and their ranges, then review the food guide again.

### Export comparison CSV is unavailable

- Save at least two examinations and load either saved examination; the illustrative demonstration timeline cannot be exported as personal data.
- Select two different examinations under **Compare from** and **Compare to**.
- Confirm that both selected examinations contain at least one numerical result for the same metabolite.
- Confirm that the shared metabolite uses the same unit in both examinations.
- Hover over or keyboard-focus the disabled control to read the exact reason. Missing sample context does not block the CSV; affected rows are exported as **not verified**.

### The encrypted package will not unlock

- Confirm the exact passphrase, including spaces and letter case.
- Confirm the file was not modified after download.
- Generate a new package if the passphrase is lost.

## Doctor’s plan & response

Open **Saved**, then **Doctor’s plan & response** on the relevant examination. The timeline also links to the currently loaded examination’s plan. Old /treatment bookmarks return to the timeline. The workflow is **baseline examination → doctor-prescribed supplements and diet → reported actual intake → follow-up examination and report → next cycle**. Both English and Greek are supported. This is treatment documentation and descriptive follow-up, not a diagnostic or automated prescribing system.

### Product photographs

The 11 September 2026 collection includes **72 photos: 51 Natural Doctor and 21 Meetab**. Natural Doctor **Nattokinase 2.000 FU** remains without a photo because its official image link returned an access error; no substitute is used.

In **Catalogue**, each matched shop product has a thumbnail. Select it to see a larger product photo, the official source-page link and the image retrieval date. Photos are stored with MitoTrace rather than loaded from the shops when you view your library. Opening a source link takes you to that external website. The images remain the property of their respective owners.

Photo references are added once to matching existing catalogue records without changing ingredients, quantities, verification status or historical treatment snapshots. Deleted products are not restored. If the product name, brand, formulation or source no longer matches the imported entry, its photo is withheld. New manually entered products and catalogue entries without a matched photo show **Photo unavailable**; a failed image also shows this fallback. No similar-looking package is substituted. Historical snapshots are not retrofitted with current photos.

Photos are identification aids, not proof of a formulation, serving size, ingredient amount or medical suitability. Packaging can change; always check the physical label. A large image up to 320 × 320 pixels appears beside every selected supplement period in the plan editor and saved follow-up report—more than 16 times the area of the former 68 × 80 thumbnail—so package names are easier to read. It scales down on narrow screens. Unavailable catalogue photos show a clear placeholder. **Export saved records** includes photo references, not image files. Photos are not included in the downloaded text report. This is a collected image set, not live synchronisation with the shops.

### Build the persistent supplement catalogue

Opening **Doctor’s plan & response** automatically imports the 10 September 2026 store catalogue once into your private account: **73 listed products—52 Natural Doctor and 21 Meetab**, with 659 structured ingredient entries. Choose **Catalogue** and search by product, brand or ingredient. Sources: [Natural Doctor](https://naturaldoctor.gr/el/catalogue/category/all-products-56/) and [Meetab](https://meetabstore.ch/en/2-home). This covers the products listed when collected, not discontinued products or every historical formulation.

These are web-label transcriptions, not package-verified formulas. Confirm the exact product, serving and formulation before use. Open **Original source / transcription notes** beside an ingredient and read **Other ingredients, allergens and label cautions**. Conflicting quantities, ambiguous units and undisclosed blend-component amounts stay blank, not zero. Published percentage daily values are not used to reconstruct doses. Eleven products have explicit review notes. Ingredient names and source notes retain their source language; controls are bilingual. Excipients and other unquantified ingredients retained in the source paragraph are not automatically included in numerical exposure totals. The catalogue is not an allergy or interaction checker.

The import does not add prescriptions or treatment periods. The form-and-serving clarification updates previously imported, **unedited** products once. Products you edit or delete are not reset or restored. Manually created entries are kept separately even if they describe the same product; review duplicates before selecting a formula. Saved cycle snapshots remain unchanged, including their original serving descriptions. This is a dated catalogue with a one-time correction, not live synchronisation with either store. No examination or treatment data is sent to the stores.

### Understand forms and label servings

The catalogue list displays each product's label serving, and the treatment editor repeats it beside the intake fields. **Serving explanation / source** records the basis and any uncertainty; it is saved with new treatment snapshots and shown in reports. The intake fields now use the familiar physical unit detected from that serving—**capsules, tablets, scoops, sachets, drops or mL**—instead of asking the user to calculate label servings. The editor and report show the exact conversion, such as **2 capsules = 1 label serving**. Ingredient calculations perform that conversion internally. If the serving text cannot be recognised safely, the editor falls back to **label servings** rather than guessing.

**One label serving** remains the denominator for ingredient amounts, not necessarily one pill or the doctor's daily prescription. Powder serving weights include the whole powder, not just the active nutrients. Magnesium amount means labelled magnesium, not an equal mass of magnesium citrate. Existing saved plans retain their original serving-based dose fields and calculations; the new physical-unit fields apply when a product is selected for a new supplement period.

- **My Calmag powder:** magnesium citrate and calcium citrate; half scoop is 1.2 g, with a full scoop calculated as 2.4 g. This weight comes from the [Italian manufacturer page for MY11](https://meetab.it/it/per-lo-stress/11-integratore-magnesio-my-calmag.html), whose nutrient panel matches the Swiss page. Confirm the market formulation and supplied scoop on the package.
- **My Calmag Tablets:** one tablet per label serving; not interchangeable with a scoop. Magnesium and calcium are citrate salts.
- **My Immuno powder:** half scoop is 1.5 g, calculated from the stated full scoop of 3 g. **My Gastro powder:** one scoop is 3 g.
- Other products retain their explicit capsule, tablet, sachet, scoop, drop or mL basis. A missing drop volume is not guessed from bottle size. Intact tablets/capsules are counted without inventing their gram weight.

130 form details were added from the published ingredient lists or explicit chemical names. A blank chemical-form field means the source does not establish it; it does not make forms interchangeable. Conflicting spelling, such as the My Relax magnesium entry, remains unresolved. Do not assume a salt from an ingredient's usual commercial form. If an edited product still has old details, check and correct your private copy against its linked label; automatic correction deliberately preserves your edits. A historical cycle continues to show its saved formula, not the corrected live catalogue.

To add a missing product or correct your private copy:

1. Select **Add supplement**.
2. Record product name, manufacturer, formula version/market/label date and what **one label serving** means, using a clear form such as “2 capsules”, “1 tablet”, “1/2 scoop”, “1 sachet”, “1 drop” or “15 mL”. This lets the plan editor select the correct familiar dose unit without guessing.
3. Record the label source (manufacturer URL or a precise label reference), date checked, and whether you checked the transcription. This checkbox is a user attestation, not medical approval or automatic verification.
4. Add each ingredient with its category (vitamin, mineral, lipid, amino acid, botanical or other), exact name, chemical form/amount basis, quantity per serving and unit. Record the labelled nutrient amount, including elemental amounts where applicable—not an inferred quantity of a chemical compound. Use consistent names; the app does not automatically recognise synonyms.
5. Leave undisclosed ingredient quantities blank, including undisclosed blend components. Record other ingredients, allergens and label cautions. Do not guess a formula or divide a blend's total among its ingredients.
6. Select **Save privately**. A new formulation should be a new catalogue entry. Editing an entry never rewrites formulas already captured in saved cycles.

If the catalogue does not appear, wait for loading to finish and choose **Catalogue**, then **Reload library**. If plan autocomplete does not select a typed value, choose the full product label from its suggestions; partial free text is intentionally not treated as a product. If an error persists, check that you are signed in. A deleted imported product must be re-entered from its package label; reload will not restore it. If a quantity is blank, check its source note and the package rather than estimating it from the product name or a blend total.

### Record the doctor's plan and actual use

1. Save the medical examination, open **Doctor’s plan & response** from its saved record, then select **Diet & supplements after this examination**. The baseline is attached automatically and cannot be reassigned in this editor.
2. Name the cycle and record the clinician/consultation, prescribed diet and goals. Leave follow-up unset until it is available.
3. Use **Add supplement period**, then type a product name, brand or formula in **Find supplement**. Choose an autocomplete suggestion; free text that does not match an available catalogue product cannot be saved as a selection. The chosen supplement's photo or unavailable-photo placeholder appears with its label details. The smaller serving notice spans the top of each supplement card. Below it, the photo sits on the left and the prescribed dose, actual dose, days/week, start date and end date appear in one vertical sequence on its right. Only **Prescribed schedule, actual-use notes and missed doses** spans the full card below that row. On narrow screens the photo and fields stack. The app reads the label serving and displays the matching familiar unit: capsules, tablets, scoops, sachets, drops or mL. The first supplement period starts with the examination date by default. If its start or optional end date is invalid, a pop-up explains the problem when the field loses focus, when another supplement is added, or when the plan is saved. A start date cannot precede the examination or fall on/after a selected follow-up; an end date cannot precede its start. When another supplement period is added, its start and end dates default to the first supplement period's valid dates so a shared prescription interval does not need to be retyped; both copied dates remain editable. If the first period has no end date, later periods also default to no end date. Record the prescribed quantity per day, actual quantity per day taken, actual days/week, start date and optional end date. Check the displayed conversion to one label serving against the package. An empty actual dose means unknown; explicit 0 means none. Actual intake is not automatically assumed to match the prescription.
4. Select **Total micronutrients** to open the supplement-substance totals for the current plan. Choose the **Regimen date** to include only supplement periods active on that date. Vitamins are listed first, followed by minerals and the remaining categories, with amino acids last. Use **Find a substance** to search by substance, recorded form or contributing product; autocomplete suggests the available substance names. The table shows the prescribed amount per day and the reported actual calendar-day average, which also applies actual days/week. Vitamin aliases are displayed with familiar names, such as **Vitamin B3** instead of Nicotinamide, while the recorded chemical form remains visible. Vitamins with compatible forms and units are combined across products; different forms remain in adjacent rows under the same familiar name. For example, My Total Health’s combined nicotinamide-and-nicotinic-acid B3 stays separate from Anoson’s nicotinamide B3. Label component rows explicitly marked as already included in a parent total are excluded to prevent double counting. Contributing products appear one per line; the Vitamin D3 row therefore identifies My Total Health, Pure D3 and Complete D3, K2 & Magnesium when all three are active. Vitamin D mass is converted with `1 mcg = 40 IU`, while other mass units are converted to mg. For example, `0.0125 mg` vitamin D3 becomes `500 IU` and can be added to another vitamin D3 amount recorded in IU. Other incompatible or unspecified units remain separate. **NRV means Nutrient Reference Value.** The **EU adult NRV coverage (prescribed)** column divides the prescribed amount per day by the standardized EU adult food-labelling NRV from Regulation (EU) 1169/2011 Annex XIII and displays the result as a percentage rounded to one decimal place. For example, `4.8 mg ÷ 1.4 mg × 100 = 342.9%` for Vitamin B2. This is not a personalized recommendation, treatment target, adequacy assessment or upper limit. **No EU adult NRV** is shown where Annex XIII provides no compatible value for the recorded substance and unit. Missing doses, label amounts or products make the affected total and its known coverage incomplete rather than zero. This list excludes food, absorption and medicines and does not check interactions, upper limits or safety.
5. For dose changes or interruptions, end the previous period and add a non-overlapping period for that product. Use a new catalogue entry when its formulation changes.
6. Record the diet actually followed, deviations and dates, symptoms, adverse effects, medication/exercise changes and significant events. Diet is documented as text; food nutrient totals are not calculated.
7. Select **Save privately**. The cycle retains copies of its product formulas and selected examinations. Labels and examinations edited or deleted later do not silently rewrite those snapshots.

### Review follow-up and repeat

1. Save the next examination and open its **Doctor’s plan & response**. Under **Response to the previous diet and supplements**, choose **Review previous plan**, update actual supplement use and diet adherence, then save. Linking the follow-up and generating the report happen only after saving.
2. Read the **Treatment follow-up report**. It includes the recorded plan, actual intake, exact saved formulas/sources, ingredient exposure estimates, collection comparability and marker-by-marker findings with laboratory limits. It distinguishes return to the same range, new out-of-range results, persistent out-of-range results and comparisons needing review.
3. Ingredient amounts are estimates from label quantity × (reported capsules/tablets/scoops/sachets/drops/mL ÷ units per label serving) × days/week ÷ 7 × overlapping days. The interval excludes both sample days because dose-versus-sample timing is unknown. Start/end dates are inclusive within that interval; an open end stops at the day before follow-up. Daily averages use all intervening days, not only days taken. These are not measured absorption or exact package-unit counts.
4. Compatible mass units (g, mg, mcg) are converted to mg. IU, CFU and mL are not converted to mass. Only matching ingredient names, categories, specified forms and compatible units are combined across products. Different names/forms, unspecified forms and unspecified units require manual review. Unknown amounts are marked incomplete and their daily average is withheld. Shared ingredients are review prompts, not automatic overdose findings. Parent ingredients and named subcomponents are not assumed additive; no grand total of all ingredients is provided.
5. Review the findings with the clinician. The report cannot establish whether a supplement or diet caused a change, measure Krebs-cycle efficiency/flux, diagnose a deficiency, assess absorption, screen interactions/upper limits, or prescribe dose changes. A result returning within a reference range does not prove clinical benefit. Medication changes, illness, sampling differences and natural variability may contribute.
6. Use **Download report** for an unencrypted text report. **Export saved records** downloads the entire saved treatment library as JSON, including snapshots; automatic re-import is not currently offered.
7. Select **Open this follow-up’s diet and supplements**, then **Diet & supplements after this examination** for the new prescription. Neither the previous diet nor supplements are copied automatically. Plans remain accessible from their originating examination.

Supplement-label and safety context: [NIH Office of Dietary Supplements](https://ods.od.nih.gov/factsheets/WYNTK-Consumer/). Concentration-versus-flux limitation: [Scientific Reports (2019)](https://www.nature.com/articles/s41598-019-50183-3). These sources do not validate this app as a clinical decision tool.

## 19. Glossary

- **Baseline:** The earliest examination in the current timeline; in a treatment cycle, the saved examination explicitly selected as its starting point.
- **Clinician target:** A range recorded separately from the laboratory interval.
- **Comparison quality:** A conservative review that keeps context completeness separate from how closely the details recorded at both examinations match.
- **Detection state:** A non-numeric laboratory result such as not detected or below quantification limit.
- **Food discussion guide:** A bounded educational review of food options, uncertainty, verification steps, and safety prompts; it is not a prescription.
- **Food fit settings:** Device-only filters that hide curated examples by dietary pattern or selected food category; they are not an allergy or interaction checker.
- **Laboratory profile:** Saved CSV column assignments for a recurring laboratory export.
- **Metabolic flux:** The rate of material moving through a biochemical pathway; MitoTrace does not calculate it.
- **Reference interval:** The low and high values supplied by the reporting laboratory.
- **Trajectory:** The sequence of recorded values across examinations.

## 20. Safety reminder

MitoTrace organises reported measurements and context. Its food discussion planner provides carefully bounded educational options where a reviewed link exists, but it does not infer enzyme activity, identify a nutrient deficiency, recommend supplementation, prescribe a diet, diagnose disease, or establish that an intervention caused a laboratory change. Discuss unexpected, persistent, or clinically concerning results with a qualified clinician.
