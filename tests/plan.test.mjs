import { test } from "node:test";
import assert from "node:assert/strict";
import { daysLeft } from "../src/lib/plan.ts";

const now = Date.parse("2027-01-02T10:00:00Z");
test("no plan is free", () => assert.equal(daysLeft(null, now), 0));
test("an ended plan is free, not negative", () => assert.equal(daysLeft("2026-12-01T00:00:00Z", now), 0));
test("the last hours still count as a day", () => assert.equal(daysLeft("2027-01-02T12:00:00Z", now), 1));
test("fourteen days", () => assert.equal(daysLeft("2027-01-16T10:00:00Z", now), 14));
