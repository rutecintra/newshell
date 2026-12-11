import assert from "node:assert/strict";
import test from "node:test";
import { MAX_DWELL, MIN_DWELL, dwellMs, remember } from "./reading.js";

test("dwell grows with the text and stays inside its bounds", () => {
  assert.equal(dwellMs("Curto."), MIN_DWELL);
  assert.equal(dwellMs(Array(20).fill("palavra").join(" ")), 4000);
  assert.equal(dwellMs(Array(200).fill("palavra").join(" ")), MAX_DWELL);
});

test("remember keeps the first read time and drops the oldest past the limit", () => {
  let read = remember({}, "a", 1);
  read = remember(read, "a", 5);
  assert.equal(read.a, 1);
  read = remember(remember(read, "b", 2), "c", 3, 2);
  assert.deepEqual(Object.keys(read).sort(), ["b", "c"]);
});
