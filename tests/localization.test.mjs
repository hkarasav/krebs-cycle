import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, test } from "node:test";
import { createServer } from "vite";

const vite = await createServer({ appType: "custom", configFile: false, logLevel: "silent", server: { middlewareMode: true } });
const { GREEK_TRANSLATIONS } = await vite.ssrLoadModule("/lib/greek-translations.generated.ts");
const { translateUiText } = await vite.ssrLoadModule("/app/components/LanguageProvider.tsx");
after(() => vite.close());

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
  assert.match(greek, /\*\*Έκδοση εγχειριδίου:\*\* 1\.27/);
  assert.match(greek, /\*\*Τελευταίος έλεγχος:\*\* 8 Σεπτεμβρίου 2026/);
  assert.match(greek, /δεν υπολογίζει τη μεταβολική ροή/);
  assert.match(greek, /δεν στέλνει περιεχόμενο εξέτασης/);
});
