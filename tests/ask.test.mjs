import { test } from "node:test";
import assert from "node:assert/strict";
import { ask, asks } from "../src/lib/ask.ts";

const SAID = [
  ["Astra, Arijit ke gaane chalao", { kind: "music", text: "Arijit" }],
  ["play old ghazals", { kind: "music", text: "Old ghazals" }],
  ["अरिजीत के गाने चलाओ", { kind: "music", text: "अरिजीत" }],
  ["Note karo, doodh aur bread", { kind: "note", text: "doodh aur bread" }],
  ["save a note, milk and bread", { kind: "note", text: "milk and bread" }],
  ["Awaaz thodi kam karo", { kind: "volume", up: false }],
  ["volume badhao", { kind: "volume", up: true }],
  ["आवाज़ बढ़ाओ", { kind: "volume", up: true }],
  ["Chhe baje yaad dilana, ghar call karna hai", { kind: "remind", at: "6:00", text: "ghar call karna" }],
  ["remind me at 7:30 to call home", { kind: "remind", at: "7:30", text: "call home" }],
  ["10 minute baad yaad dilana chai", { kind: "remind", at: "10 min", text: "chai" }],
  ["Shaam 6 baje yaad dilana, ghar call", { kind: "remind", at: "6:00", text: "ghar call" }],
  ["remind me to call home", { kind: "more" }],
  ["2,450 ka 18 percent?", { kind: "calc", sum: "18% of 2,450", answer: "441" }],
  ["18 percent of 2,450", { kind: "calc", sum: "18% of 2,450", answer: "441" }],
  ["1200 x 12", { kind: "calc", sum: "1,200 × 12", answer: "14,400" }],
  ["5 / 0", { kind: "lost" }],
  ["Rahul ko WhatsApp karo, main late hoon", { kind: "message", who: "Rahul", text: "main late hoon" }],
  ["mummy ko bolo ki khana bana lo", { kind: "message", who: "Mummy", text: "khana bana lo" }],
  ["message Rahul that I am late", { kind: "message", who: "Rahul", text: "I am late" }],
  ["Laptop band kar do", { kind: "off" }],
  ["Screen pe kya hai?", { kind: "look" }],
  ["Astra", { kind: "hello" }],
  ["book me a flight to Goa", { kind: "lost" }],
];
for (const [words, job] of SAID) test(words, () => assert.deepEqual(ask(words), job));
test("only a message and switching off wait for a yes", () => {
  assert.deepEqual(SAID.map(([w]) => ask(w)).filter(asks).map((j) => j.kind), ["message", "message", "message", "off"]);
});
