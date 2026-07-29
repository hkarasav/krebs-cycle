import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

test("ships the MitoTrace explorer instead of the starter preview", async () => {
  const [component, layout, css, hosting] = await Promise.all([
    readFile(
      new URL("../app/components/KrebsExplorer.tsx", import.meta.url),
      "utf8",
    ),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
    readFile(new URL("../.openai/hosting.json", import.meta.url), "utf8"),
  ]);

  assert.match(layout, /MitoTrace · Krebs Cycle Explorer/);
  assert.match(component, /See where energy/);
  assert.match(component, /Three entrances\. One mitochondrial core\./);
  assert.match(component, /Not a diagnostic device/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(hosting, /"d1": "DB"/);
  assert.doesNotMatch(component, /react-loading-skeleton|codex-preview/i);

  await access(new URL("../dist/server/index.js", import.meta.url));
});
