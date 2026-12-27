const LATIN_RUN = /[A-Za-z0-9](?:[A-Za-z0-9+./:_-]*[A-Za-z0-9])?/g;

export type ArabicPart = { text: string; ltr: boolean };

/** Split Arabic draft text so case ids and English names can stay left-to-right. */
export function splitArabicDraft(text: string): ArabicPart[] {
  const parts: ArabicPart[] = [];
  let last = 0;
  for (const match of text.matchAll(LATIN_RUN)) {
    const index = match.index ?? 0;
    if (index > last) parts.push({ text: text.slice(last, index), ltr: false });
    parts.push({ text: match[0], ltr: true });
    last = index + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), ltr: false });
  return parts.length > 0 ? parts : [{ text, ltr: false }];
}

export function isolateLatinRuns(text: string): string {
  return splitArabicDraft(text)
    .map((part) => (part.ltr ? `\u2066${part.text}\u2069` : part.text))
    .join("");
}

export function regeneratedArabicDraft(english: string, caseId: string): string {
  const isolated = isolateLatinRuns(english);
  const withId = isolated.includes(caseId) ? isolated : `${isolated} ${isolateLatinRuns(caseId)}`;
  return `مسودة آلية، راجعها قبل الاستخدام. النص بعد التعديل: ${withId}`;
}
