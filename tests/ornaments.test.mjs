// Node 22.22: node --experimental-strip-types --test tests/ornaments.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import {
  ORNAMENTS, availableOrnament, displayOrnament, fromServerOrnament, toServerOrnament,
} from "../src/features/tree/ornaments.ts";

test("all 32 member ornaments have a unique, reversible ID and a display fallback", () => {
  const ids = new Set();
  for (const color of ["red", "green", "gold", "blue", "purple", "pink", "silver", "white"]) {
    for (const shape of ["ball", "star", "bell", "heart"]) {
      const dto = { color, shape };
      const id = fromServerOrnament(dto);
      assert.ok(Number.isInteger(id));
      assert.deepEqual(toServerOrnament(id), dto);
      assert.equal(displayOrnament(dto), id);
      assert.equal(displayOrnament(null, id), id);
      ids.add(id);
    }
  }
  assert.equal(ids.size, 32);
  assert.equal(ORNAMENTS.length, 32);
});

test("preserve existing sample IDs without inventing a server equivalent", () => {
  for (let id = 0; id < 8; id++) assert.equal(displayOrnament(id), id);
  for (const id of [2, 3, 6, 7]) assert.equal(toServerOrnament(id), null);
  assert.deepEqual(toServerOrnament(0), { color: "red", shape: "ball" });
  assert.deepEqual(toServerOrnament(1), { color: "gold", shape: "bell" });
  assert.deepEqual(toServerOrnament(4), { color: "green", shape: "ball" });
  assert.deepEqual(toServerOrnament(5), { color: "blue", shape: "bell" });
  for (const bad of [null, undefined, 99, "0", { color: "red", shape: "cookie" }, { color: "orange", shape: "star" }]) {
    assert.equal(displayOrnament(bad), null);
    assert.equal(displayOrnament(bad, 0), 0);
  }
});

test("sample assignment prefers unused colors and never offers a legacy or taken pair", () => {
  const taken = [2, 3, 6, 7];
  const colors = new Set();
  for (let i = 0; i < 32; i++) {
    const id = availableOrnament(taken);
    assert.ok(!taken.includes(id));
    const dto = toServerOrnament(id);
    assert.ok(dto);
    colors.add(dto.color);
    if (i === 7) assert.equal(colors.size, 8);
    taken.push(id);
  }
  assert.equal(availableOrnament(taken), null);
});
