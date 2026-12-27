import assert from "node:assert/strict";
import { test } from "node:test";
import { isolateLatinRuns, regeneratedArabicDraft, splitArabicDraft } from "./arabic";

test("case ids and English names stay left-to-right runs inside Arabic text", () => {
  const parts = splitArabicDraft("يرجى إرسال Referral letter للحالة DX-1042.");
  assert.deepEqual(
    parts.filter((part) => part.ltr).map((part) => part.text),
    ["Referral", "letter", "DX-1042"],
  );
  const isolated = isolateLatinRuns("يرجى تأكيد حالة PL-3001.");
  assert.match(isolated, /\u2066PL-3001\u2069/);
});

test("an edited English draft regenerates an Arabic draft that keeps the case id", () => {
  const arabic = regeneratedArabicDraft("Please send the Referral letter for case DX-1042.", "DX-1042");
  assert.match(arabic, /DX-1042/);
  assert.match(arabic, /مسودة آلية/);
  assert.match(arabic, /\u2066DX-1042\u2069/);
});
