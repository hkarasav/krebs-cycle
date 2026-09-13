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

test("restarts an incomplete 101-examination pass after a concurrent edit", async () => {
  let rows = Array.from({length:101}, (_,i)=>({id:String(i)}));
  const offsets=[]; let moved=false;
  const result=await collectDatasetPages(async offset=>{
    offsets.push(offset);
    if(offset && !moved) { rows=[rows.at(-1),...rows.slice(0,-1)]; moved=true; }
    return {datasets:rows.slice(offset,offset+100),nextOffset:offset+100<rows.length?offset+100:null,totalCount:rows.length};
  });
  assert.deepEqual(offsets,[0,100,0,100]);
  assert.equal(result.datasets.length,101);
  assert.equal(new Set(result.datasets.map(d=>d.id)).size,101);
});

test("changed counts restart fresh without retaining deleted records", async () => {
  let calls=0;
  const result=await collectDatasetPages(async offset=>{
    calls++;
    if(calls===1) return {datasets:[{id:'deleted'},{id:'b'}],nextOffset:2,totalCount:3};
    if(offset===2) return {datasets:[],nextOffset:null,totalCount:2};
    return {datasets:[{id:'b'},{id:'c'}],nextOffset:null,totalCount:2};
  });
  assert.equal(calls,3);assert.deepEqual(result.datasets.map(d=>d.id),['b','c']);
});

test("persistent incomplete pages fail after three attempts, never return partial data", async () => {
  let calls=0;
  await assert.rejects(()=>collectDatasetPages(async()=>{
    calls++;return {datasets:[{id:'a'}],nextOffset:null,totalCount:2};
  }), /could not be continued safely/);
  assert.equal(calls,3);
});
