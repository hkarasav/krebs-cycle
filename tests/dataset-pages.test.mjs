import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";

const vite = await createServer({
  appType: "custom",
  configFile: false,
  logLevel: "silent",
  server: { middlewareMode: true },
});
const { collectDatasetPages } = await vite.ssrLoadModule("/lib/dataset-pages.ts");

after(async () => {
  await vite.close();
});

test("collects every saved-examination page", async () => {
  const requestedOffsets = [];
  const result = await collectDatasetPages(async (offset) => {
    requestedOffsets.push(offset);
    if (offset === 0) {
      return {
        datasets: [{ id: "a" }, { id: "b" }],
        nextOffset: 2,
        totalCount: 3,
      };
    }
    return {
      datasets: [{ id: "c" }],
      nextOffset: null,
      totalCount: 3,
    };
  });

  assert.deepEqual(requestedOffsets, [0, 2]);
  assert.deepEqual(result.datasets.map((item) => item.id), ["a", "b", "c"]);
  assert.equal(result.totalCount, 3);
});

test("deduplicates an examination repeated across changing pages", async () => {
  const result = await collectDatasetPages(async (offset) => offset === 0
    ? { datasets: [{ id: "a" }, { id: "b" }], nextOffset: 2, totalCount: 3 }
    : { datasets: [{ id: "b" }, { id: "c" }], nextOffset: null, totalCount: 3 });

  assert.deepEqual(result.datasets.map((item) => item.id), ["a", "b", "c"]);
});

test("rejects a non-advancing page cursor", async () => {
  await assert.rejects(
    () => collectDatasetPages(async () => ({
      datasets: [{ id: "a" }],
      nextOffset: 0,
      totalCount: 2,
    })),
    /could not be continued safely/,
  );
});
