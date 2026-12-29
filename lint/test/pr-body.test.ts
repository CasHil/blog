import assert from "node:assert/strict";
import { test } from "node:test";
import { problems } from "../pr-body.ts";

const body = (summary: string, extra = "") =>
  `## Summary\n\n${summary}\n\n${extra}## Evidence\n\nok\n\n## Merge Danger\n\n**Door:** two-way\n`;

const criterion = (steps: string, page = "Given /") => `## Criteria\n\n1. **It works**\n   ${page}\n${steps}\n\n`;

const VISIBLE = criterion('   - Then see "Menu"');
const looked = (line: string, criteria = VISIBLE) =>
  problems(body("Phone menu.", criteria).replace("ok", line), { criteria: true });

test("a change visitors see needs a look that calls it ready", () => {
  const refused = ["ok", "**Fresh eyes:** looks good", "**Fresh eyes:** not ready: the menu opens late on a phone.", "**Fresh eyes:** ready.",
    "**Fresh eyes:** ready. <what was looked at, what it found, what changed>"];
  assert.deepEqual(refused.map((line) => looked(line).filter((problem) => problem.includes("called it ready yet")).length), refused.map(() => 1));
});

test("a filled look passes, also with a < in it, and a change nobody sees needs none", () => {
  assert.deepEqual(looked("**Fresh eyes:** ready. Opened the menu on a phone, nothing found."), []);
  assert.deepEqual(looked("**Fresh eyes:** ready. Looked at widths <400px, found nothing to change."), []);
  assert.deepEqual(looked("ok", "## Criteria\n\nNone: only tests.\n\n"), []);
});
