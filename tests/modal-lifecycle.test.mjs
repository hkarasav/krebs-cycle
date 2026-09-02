import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";

const vite = await createServer({ appType: "custom", configFile: false, logLevel: "silent", server: { middlewareMode: true } });
const { activateModal } = await vite.ssrLoadModule("/lib/modal-lifecycle.ts");
after(() => vite.close());

function fixture() {
  const calls = [];
  const opener = { isConnected: true, focus: () => calls.push("restore") };
  const page = { activeElement: opener, body: { style: { overflow: "auto" } } };
  const dialog = {
    ownerDocument: page,
    showModal: () => calls.push("modal"),
    close: () => calls.push("close"),
    querySelector: () => ({ focus: () => calls.push("focus-close") }),
  };
  return { calls, opener, page, dialog };
}

test("opens natively, focuses Close, locks scrolling, and restores the opener", () => {
  const { dialog, calls, page } = fixture();
  const release = activateModal(dialog);
  assert.deepEqual(calls, ["modal", "focus-close"]);
  assert.equal(page.body.style.overflow, "hidden");
  release();
  release();
  assert.deepEqual(calls, ["modal", "focus-close", "close", "restore"]);
  assert.equal(page.body.style.overflow, "auto");
});

test("overlapping dialogs keep scrolling locked until both close", () => {
  const { dialog, page } = fixture();
  const first = activateModal(dialog);
  const second = activateModal({ ...dialog });
  first();
  assert.equal(page.body.style.overflow, "hidden");
  second();
  assert.equal(page.body.style.overflow, "auto");
});

test("does not try to focus an opener removed from the page", () => {
  const { dialog, opener, calls } = fixture();
  const release = activateModal(dialog);
  opener.isConnected = false;
  release();
  assert.ok(!calls.includes("restore"));
});

test("failed native opening leaves scrolling untouched", () => {
  const { dialog, page } = fixture();
  dialog.showModal = () => { throw new Error("not connected"); };
  assert.throws(() => activateModal(dialog), /not connected/);
  assert.equal(page.body.style.overflow, "auto");
});
