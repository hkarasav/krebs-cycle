import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, test } from "node:test";
import { createServer } from "vite";

const vite = await createServer({ appType: "custom", configFile: false, logLevel: "silent", server: { middlewareMode: true } });
const { GREEK_TRANSLATIONS } = await vite.ssrLoadModule("/lib/greek-translations.generated.ts");
const { translateUiText, translateElement, restoreTranslatedElement, readLanguagePreference, saveLanguagePreference, matchesLocalizedSearch, createReportTranslation } = await vite.ssrLoadModule("/app/components/LanguageProvider.tsx");
const { canReplaceDraft, persistExaminationDraft } = await vite.ssrLoadModule("/lib/draft-protection.ts");
after(() => vite.close());

test("language restoration preserves newer labels and removed attributes", () => {
  const attrs = new Map([["title", "Timeline"], ["placeholder", "Laboratory name"]]);
  const element = { closest: () => null, getAttribute: key => attrs.get(key) ?? null, setAttribute: (key, value) => attrs.set(key, value) };
  translateElement(element);
  attrs.delete("placeholder");
  attrs.set("title", "Food guide");
  // A render can arrive before the observer callback on a language switch.
  restoreTranslatedElement(element);
  assert.equal(attrs.get("title"), "Food guide");
  assert.equal(attrs.has("placeholder"), false);
  translateElement(element);
  assert.equal(attrs.get("title"), "Οδηγός διατροφής");
  restoreTranslatedElement(element);
  assert.equal(attrs.get("title"), "Food guide");
  attrs.set("placeholder", "Laboratory name");
  translateElement(element);
  attrs.delete("placeholder");
  translateElement(element);
  restoreTranslatedElement(element);
  assert.equal(attrs.has("placeholder"), false);
});

test("language preferences tolerate blocked access and failed writes", () => {
  const blocked = () => { throw new Error("Storage denied"); };
  assert.equal(readLanguagePreference(blocked), "en");
  assert.doesNotThrow(() => saveLanguagePreference(blocked, "el"));
  assert.doesNotThrow(() => saveLanguagePreference(() => ({ setItem() { throw new Error("Quota exceeded"); } }), "el"));
  assert.equal(readLanguagePreference(() => ({ getItem: () => "el" })), "el");
  assert.equal(readLanguagePreference(() => ({ getItem: () => "invalid" })), "en");
});

test("latest draft edit is persisted before the caller can close the editor", () => {
  let saved;
  const storage = () => ({ setItem: (_key, value) => { saved = value; } });
  assert.equal(persistExaminationDraft(storage, { notes: "First edit" }), true);
  assert.equal(persistExaminationDraft(storage, { notes: "Final edit" }), true);
  assert.deepEqual(JSON.parse(saved).dataset, { notes: "Final edit" });
  assert.ok(JSON.parse(saved).savedAt);
  assert.equal(persistExaminationDraft(() => { throw new Error("Storage denied"); }, {}), false);
});

test("draft replacement requires consent and cancel preserves existing work", () => {
  const saved = JSON.stringify({ name: "Unfinished", measurements: { citrate: "17" } });
  let asked = 0;
  assert.equal(canReplaceDraft(saved, { name: "" }, () => { asked++; return false; }), false);
  assert.equal(asked, 1);
  assert.equal(canReplaceDraft(saved, JSON.parse(saved), () => { throw new Error("Same draft must not prompt"); }), true);
  assert.equal(canReplaceDraft(null, { name: "" }, () => false), true);
  assert.equal(canReplaceDraft(saved, { name: "New" }, () => true), true);
});

test("Greek search matches displayed names, unaccented names and English", () => {
  assert.equal(matchesLocalizedSearch(["Citrate"], "Κιτρικό"), true);
  assert.equal(matchesLocalizedSearch(["Citrate"], "κιτρικο"), true);
  assert.equal(matchesLocalizedSearch(["Citrate"], "citrate"), true);
  assert.equal(matchesLocalizedSearch(["Citrate"], "unrelated"), false);
});

test("report translation preserves recorded text including whitespace and translation-like phrases", () => {
  for (const language of ["en", "el"]) {
    const report = createReportTranslation(language);
    const name = "Baseline";
    const note = "  No change\nTimeline $&  ";
    const result = report.render(`Comparison: ${report.recorded(name)}\nFoods increased: ${report.recorded(note)}`);
    assert.ok(result.includes(name));
    assert.ok(result.includes(note));
    if (language === "el") assert.ok(result.startsWith("Σύγκριση:"));
    assert.doesNotMatch(result, /[\uE000\uE001]/);
  }
});

test("input hints translate without changing entered values", () => {
  const attrs = new Map([["placeholder", "Laboratory name"], ["aria-label", "Timeline"]]);
  const input = { value: "My lab", closest: () => null, getAttribute: key => attrs.get(key) ?? null, setAttribute: (key, value) => attrs.set(key, value) };
  translateElement(input);
  assert.equal(attrs.get("placeholder"), "Όνομα εργαστηρίου");
  assert.equal(attrs.get("aria-label"), "Χρονολόγιο");
  assert.equal(input.value, "My lab");
});

test("translation attribute notifications settle and still translate later updates", () => {
  const attributes = new Map([["aria-label", "Timeline"], ["title", "MitoTrace"]]);
  let pending = 1;
  let writes = 0;
  const element = {
    closest: () => null,
    getAttribute: (name) => attributes.get(name) ?? null,
    setAttribute: (name, value) => {
      attributes.set(name, value);
      writes += 1;
      // DOM observers report setAttribute even when the value is unchanged.
      pending += 1;
    },
  };
  function drain() {
    let callbacks = 0;
    while (pending && callbacks < 10) {
      pending -= 1;
      callbacks += 1;
      translateElement(element);
    }
    assert.equal(pending, 0, "translator must not perpetually trigger its observer");
  }
  drain();
  assert.equal(attributes.get("aria-label"), "Χρονολόγιο");
  assert.equal(writes, 1, "unchanged labels must not generate mutations");
  element.setAttribute("aria-label", "Food guide");
  drain();
  assert.equal(attributes.get("aria-label"), "Οδηγός διατροφής");
  // Simulate English restoration, followed by selecting Greek again.
  element.setAttribute("aria-label", "Timeline");
  drain();
  assert.equal(attributes.get("aria-label"), "Χρονολόγιο");
});

test("Greek is a complete second interface option with a local preference", async () => {
  const provider = await readFile(new URL("../app/components/LanguageProvider.tsx", import.meta.url), "utf8");
  const explorer = await readFile(new URL("../app/components/KrebsExplorer.tsx", import.meta.url), "utf8");
  assert.match(provider, /mitotrace-language/);
  assert.match(provider, /<option value="en">English<\/option>/);
  assert.match(provider, /<option value="el">Ελληνικά<\/option>/);
  assert.match(provider, /document\.documentElement\.lang = language/);
  assert.match(explorer, /user-manual-el\.html/);
  assert.ok(Object.keys(GREEK_TRANSLATIONS).length > 1_400);
});

test("core interface, safety copy and multiline downloads translate", () => {
  assert.equal(translateUiText("Timeline"), "Χρονολόγιο");
  assert.equal(translateUiText("Food guide"), "Οδηγός διατροφής");
  assert.equal(translateUiText("Not detected"), "Δεν ανιχνεύθηκε");
  assert.match(translateUiText("This timeline compares reported concentrations and patterns. It does not calculate metabolic flux, diagnose an enzyme defect, or prove that a dietary change caused a laboratory change. Unexpected or persistent results belong in a clinician review."), /μεταβολική ροή/);
  assert.equal(translateUiText("Timeline\nFood guide"), "Χρονολόγιο\nΟδηγός διατροφής");
});

test("the Greek manual retains the medical and privacy boundaries", async () => {
  const greek = await readFile(new URL("../docs/USER_MANUAL_EL.md", import.meta.url), "utf8");
  assert.match(greek, /\*\*Έκδοση εγχειριδίου:\*\* 1\.55/);
  assert.match(greek, /\*\*Τελευταίος έλεγχος:\*\* 16 Σεπτεμβρίου 2026/);
  assert.match(greek, /δεν υπολογίζει τη μεταβολική ροή/);
  assert.match(greek, /δεν στέλνει περιεχόμενο εξέτασης/);
});
