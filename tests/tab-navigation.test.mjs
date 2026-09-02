import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";

const vite = await createServer({ appType: "custom", configFile: false, logLevel: "silent", server: { middlewareMode: true } });
const { nextTabIndex } = await vite.ssrLoadModule("/lib/tab-navigation.ts");
after(() => vite.close());

test("arrow keys move and wrap through the energy tabs", () => {
  assert.equal(nextTabIndex("ArrowRight", 0, 3), 1);
  assert.equal(nextTabIndex("ArrowRight", 2, 3), 0);
  assert.equal(nextTabIndex("ArrowLeft", 1, 3), 0);
  assert.equal(nextTabIndex("ArrowLeft", 0, 3), 2);
});
test("Home and End select the first and last energy tabs", () => {
  assert.equal(nextTabIndex("Home", 2, 3), 0);
  assert.equal(nextTabIndex("End", 0, 3), 2);
});
test("Tab, vertical arrows and activation keys retain their default behavior", () => {
  for (const key of ["Tab", "ArrowUp", "ArrowDown", "Enter", " ", "Escape"]) {
    assert.equal(nextTabIndex(key, 1, 3), null);
  }
  assert.equal(nextTabIndex("ArrowRight", 0, 0), null);
});
