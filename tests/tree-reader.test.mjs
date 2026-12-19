// Node 22.22: node --experimental-strip-types --test tests/tree-reader.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { createTreeReader } from "../src/features/tree/treeReader.ts";

const treeId = "00000000-0000-4000-8000-000000000001";
const id = "00000000-0000-4000-8000-000000000002";
const at = "2026-12-25T05:00:00.000Z";
const item = { id: "i", userId: "me", startTime: "14:00", startAt: at, title: "산책",
  place: null, memo: null, status: "done", recordId: id };
const summary = { id, userId: "me", nickname: "콩", itemId: item.id, itemTitle: item.title,
  startTime: item.startTime, ornamentSlot: 3, hasPhoto: true, createdAt: at };

test("preserves KST and record IDs, omits unconfirmed peer schedules and normalizes nulls", async () => {
  const reader = createTreeReader(async (path, init) => {
    assert.equal(path, `/trees/${treeId}/timetables`);
    assert.equal(init.method, "GET");
    assert.equal(init.headers, undefined);
    return [
      { userId: "me", confirmedAt: at, items: [item] },
      { userId: "draft", confirmedAt: null, items: [] },
      { userId: "other", confirmedAt: at, items: [{ ...item, userId: "other", status: "skipped", recordId: null }] },
    ];
  });
  const tables = await reader.timetables(treeId, "me");
  assert.deepEqual(tables.map(t => t.userId), ["me", "other"]);
  assert.deepEqual(tables[0].items[0], { id: "i", time: "14:00", startAt: at, title: "산책",
    place: "", memo: "", status: "done", recordId: id });
  assert.equal(tables[1].items[0].status, "skipped");
  assert.equal(tables[1].items[0].recordId, null);
  await assert.rejects(reader.timetables(treeId, "other"), /내 시간표/);
});

test("preserves one-based slots, fetches details on demand and passes cancellation to the shared client", async () => {
  const paths = [];
  const signal = new AbortController().signal;
  const reader = createTreeReader(async (path, init) => {
    paths.push(path);
    assert.equal(init.signal, signal);
    assert.equal(init.cache, "no-store");
    return path.startsWith("/trees/") ? [summary] : {
      ...summary, body: null, photoUrl: null, photoPath: "sample.jpg", updatedAt: at,
    };
  });
  const [record] = await reader.records(treeId, signal);
  assert.deepEqual(paths, [`/trees/${treeId}/records`]);
  assert.equal(record.ornamentSlot, 3);
  assert.equal((await reader.detail(record, signal)).body, null);
  assert.equal(paths[1], `/records/${id}`);
  await assert.rejects(reader.detail({ ...record, itemId: "another" }, signal), /일치/);
});

test("does not send local sample IDs or replace failed authorization with mock data", async () => {
  const denied = new Error("403");
  let calls = 0;
  const reader = createTreeReader(async () => { calls++; throw denied; });
  await assert.rejects(reader.timetables(treeId, ""), /사용자/);
  await assert.rejects(reader.records("sample-snow"), /ID/);
  assert.equal(calls, 0);
  await assert.rejects(reader.records(treeId), e => e === denied);
  assert.equal(calls, 1);
});
