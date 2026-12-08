// Pure helpers for the "Quick add" problem chips. No React, no browser.

/** True when the exact sentence appears in the text (case-sensitive substring). */
export function hasSentence(text: string, sentence: string): boolean {
  return text.includes(sentence);
}

/** The text with the sentence added on a new line. Unchanged when it is already there. */
export function addSentence(text: string, sentence: string): string {
  if (hasSentence(text, sentence)) return text;
  const base = text.trimEnd();
  return base === "" ? sentence : `${base}\n${sentence}`;
}

/**
 * The text with the sentence taken out.
 *
 * Removes ALL exact occurrences, so hasSentence is false afterwards.
 * Tidy-up, line by line (lines are split on "\n"):
 *  - A line that does not hold the sentence is left exactly as typed.
 *  - On a line that holds it, every occurrence is cut out, each run of 2 or more
 *    spaces or tabs is made one space, and the line is trimmed at both ends.
 *    If nothing is left, the line is dropped.
 *  - At the end, the whole text is trimmed of leading and trailing whitespace.
 */
export function removeSentence(text: string, sentence: string): string {
  if (sentence === "" || !hasSentence(text, sentence)) return text;
  const lines: string[] = [];
  for (const line of text.split("\n")) {
    if (!hasSentence(line, sentence)) {
      lines.push(line);
      continue;
    }
    const cleaned = line.split(sentence).join(" ").replace(/[ \t]{2,}/g, " ").trim();
    if (cleaned !== "") lines.push(cleaned);
  }
  return lines.join("\n").trim();
}
