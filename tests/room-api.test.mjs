import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

// Next resolves these TS imports without suffixes. Mirror just those two in Node 22.
const hooks = registerHooks({
  resolve(specifier, context, next) {
    return next(["./ornaments", "./treeReader"].includes(specifier) ? specifier + ".ts" : specifier, context);
  },
});
const { createRoomApi } = await import("../src/features/tree/roomApi.ts");
hooks.deregister();

const tree = "00000000-0000-4000-8000-000000000001";
const itemId = "00000000-0000-4000-8000-000000000002";
const recordId = "00000000-0000-4000-8000-000000000003";
const me = { userId: "me", nickname: "모카", ornament: { color: "red", shape: "ball" } };
const peer = { userId: "peer", nickname: "토리", ornament: { color: "pink", shape: "heart" } };
const meta = { id: tree, date: "2026-12-24", name: "첫눈", members: [peer, me], me, isOpen: true, starOn: false };
const item = { id: itemId, userId: "me", title: "산책", startTime: "14:00", status: "planned", recordId: null };
const record = { id: recordId, userId: "me", itemId, startTime: "14:00", body: "눈", ornamentSlot: 6 };
const at = "2026-12-24T02:00:00.000Z";

function fixture() {
  const calls = [];
  const routes = {
    [`/trees/${tree}`]: meta,
    [`/trees/${tree}/timetables`]: [{ userId: "me", confirmedAt: at, items: [item] }, { userId: "peer", confirmedAt: null, items: [] }],
    [`/trees/${tree}/records`]: [],
    [`/records/${recordId}`]: record,
  };
  const api = createRoomApi(async (path, init) => {
    assert.equal(init.headers, undefined);
    if (init.method === "GET") return routes[path];
    calls.push([path, init.method, init.json && JSON.parse(JSON.stringify(init.json))]);
    return init.method === "DELETE" ? undefined : record;
  });
  return { api, calls, routes };
}

test("binds the current user, day and exact ornaments, including zero, and hides drafts", async () => {
  const { api, routes } = fixture();
  const room = await api.load(tree, "me");
  assert.equal(room.tree.day, "24");
  assert.deepEqual(room.people.map(p => [p.userId, p.ornament, p.confirmed]), [["me", 0, true], ["peer", 27, false]]);
  routes[`/trees/${tree}`] = { ...meta, me: peer };
  await assert.rejects(api.load(tree, "me"), /참여/);
  await assert.rejects(api.load("tree-local", "me"), /ID/);
});

test("text create, edit, delete and skip only send the contract fields to the right resource", async () => {
  const { api, calls } = fixture();
  const room = await api.load(tree, "me");
  const mine = room.people[0].items[0];
  await api.save(room, "me", mine, "done", " 눈 ");
  await api.save(room, "me", mine, "skipped", "");
  await api.save(room, "me", mine, "planned", "");
  Object.assign(mine, { status: "done", recordId });
  await api.save(room, "me", mine, "done", "산책");
  await api.save(room, "me", mine, "planned", "");
  assert.deepEqual(calls, [
    [`/schedule-items/${itemId}/record`, "POST", { body: "눈" }],
    [`/trees/${tree}/schedule-items/${itemId}`, "PATCH", { status: "skipped" }],
    [`/trees/${tree}/schedule-items/${itemId}`, "PATCH", { status: "planned" }],
    [`/records/${recordId}`, "PATCH", { body: "산책" }],
    [`/records/${recordId}`, "DELETE", undefined],
  ]);
});

test("another viewer reads a confirmed peer's slotted ornament and text without edit access", async () => {
  const { api, routes, calls } = fixture();
  routes[`/trees/${tree}`] = { ...meta, me: peer };
  routes[`/trees/${tree}/timetables`] = [
    { userId: "peer", confirmedAt: null, items: [] },
    { userId: "me", confirmedAt: at, items: [{ ...item, status: "done", recordId }] },
  ];
  routes[`/trees/${tree}/records`] = [record];
  const room = await api.load(tree, "peer");
  const friendItem = room.people[1].items[0];
  assert.equal(friendItem.ornamentSlot, 6);
  assert.equal((await api.detail({ id: friendItem.recordId, userId: "me", itemId })).body, "눈");
  await assert.rejects(api.save(room, "peer", friendItem, "planned", ""), /확정/);
  assert.equal(calls.length, 0);
  routes[`/trees/${tree}/records`] = [{ ...record, userId: "peer" }];
  await assert.rejects(api.load(tree, "peer"), /변경/);
});

test("no writes on invalid input, stale ownership, drafts or closed rooms", async () => {
  const { api, calls } = fixture();
  const room = await api.load(tree, "me");
  const mine = room.people[0].items[0];
  await assert.rejects(api.save(room, "me", mine, "done", "  "), /사진/);
  await assert.rejects(api.save(room, "me", mine, "done", "a".repeat(301)), /300/);
  await assert.rejects(api.save(room, "peer", mine, "done", "x"), /확정/);
  await assert.rejects(api.save({ ...room, closed: true }, "me", mine, "done", "x"), /확정/);
  room.people[0].confirmed = false;
  await assert.rejects(api.save(room, "me", mine, "done", "x"), /확정/);
  assert.equal(calls.length, 0);
});
