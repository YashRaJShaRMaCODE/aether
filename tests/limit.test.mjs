import { test } from "node:test";
import assert from "node:assert/strict";
import { isLimited } from "../src/lib/limit.ts";

test("429 is a limit", () => assert.equal(isLimited(429, ""), true));
test("quota wording is a limit", () => assert.equal(isLimited(503, '{"error":"All accounts exhausted: quota exceeded"}'), true));
test("plain failure is not a limit", () => assert.equal(isLimited(500, "Internal error"), false));
test("missing response is not a limit", () => assert.equal(isLimited(undefined, ""), false));
