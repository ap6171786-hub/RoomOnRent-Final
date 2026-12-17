import { test } from "node:test";
import assert from "node:assert/strict";
import { fuzzyMatches } from "../utils/search.js";

test("fuzzy search corrects a short typo without replacing partial matching", () => {
  assert.deepEqual(fuzzyMatches(["Koregaon Park", "Indiranagar"], "koregan park"), ["Koregaon Park"]);
  assert.deepEqual(fuzzyMatches(["Koregaon Park", "Indiranagar"], "kore"), []);
});
