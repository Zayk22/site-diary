import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { addSentence, hasSentence, removeSentence } from "@/lib/problemChips";

const R = "Rain stopped work.";
const SENTENCES = [
  "Rain stopped work.",
  "Material delivered late.",
  "Workers absent.",
  "No fuel for the generator.",
  "Waiting for payment.",
  "Security issue on site.",
];

describe("addSentence", () => {
  it("adds to empty text", () => {
    expect(addSentence("", R)).toBe(R);
    expect(addSentence("  \n ", R)).toBe(R);
  });

  it("joins with a newline after trimming trailing whitespace", () => {
    expect(addSentence("Late start", R)).toBe(`Late start\n${R}`);
    expect(addSentence("Late start  \n\n", R)).toBe(`Late start\n${R}`);
  });

  it("does not add twice", () => {
    const once = addSentence("Late start", R);
    expect(addSentence(once, R)).toBe(once);
    expect(hasSentence(once, R)).toBe(true);
  });
});

describe("removeSentence", () => {
  it("removes the first, middle and last sentence", () => {
    expect(removeSentence(`${R}\nB`, R)).toBe("B");
    expect(removeSentence(`A\n${R}\nB`, R)).toBe("A\nB");
    expect(removeSentence(`A\n${R}`, R)).toBe("A");
  });

  it("gives an empty string when it was the only text", () => {
    expect(removeSentence(R, R)).toBe("");
  });

  it("handles a sentence inside a line", () => {
    expect(removeSentence(`${R} and then wind`, R)).toBe("and then wind");
    expect(removeSentence(`A ${R} B`, R)).toBe("A B");
    expect(removeSentence(`wind ${R}`, R)).toBe("wind");
  });

  it("leaves other typed text and other chip sentences alone", () => {
    const text = `Late start\n${SENTENCES[1]}\n${R}\n\nCrane broke`;
    expect(removeSentence(text, R)).toBe(`Late start\n${SENTENCES[1]}\n\nCrane broke`);
  });

  it("is case-sensitive", () => {
    const text = "rain stopped work.";
    expect(hasSentence(text, R)).toBe(false);
    expect(removeSentence(text, R)).toBe(text);
  });

  it("removes every occurrence", () => {
    const text = `${R}\nA\n${R} B ${R}`;
    const out = removeSentence(text, R);
    expect(out).toBe("A\nB");
    expect(hasSentence(out, R)).toBe(false);
  });
});

describe("add then remove", () => {
  it("gives back the original when it had no trailing whitespace", () => {
    for (const t of ["", "Late start", "Late start\nCrane broke"]) {
      expect(removeSentence(addSentence(t, R), R)).toBe(t);
    }
  });

  it("gives back the original trimmed when it had trailing whitespace", () => {
    expect(removeSentence(addSentence("Late start \n\n", R), R)).toBe("Late start");
  });
});

describe("problem chips properties", () => {
  // Feature: site-diary-core, Example: problem chips toggle
  it("add then remove returns the text trimmed at both ends", () => {
    // Oracle: the text has no chip sentence. addSentence trims its end and puts the
    // sentence alone on a new last line. removeSentence drops that line, leaves the
    // other lines as typed, and trims the whole text. So the result is text.trim().
    const alphabet = ["a", "b", "R", " ", " ", "\t", "\n", ".", "-"];
    const textArb = fc.array(fc.constantFrom(...alphabet), { maxLength: 40 }).map((c) => c.join(""));
    fc.assert(
      fc.property(textArb, fc.constantFrom(...SENTENCES), (text, s) => {
        fc.pre(!text.includes(s));
        const added = addSentence(text, s);
        const removed = removeSentence(added, s);
        expect(hasSentence(added, s)).toBe(true);
        expect(hasSentence(removed, s)).toBe(false);
        expect(removed).toBe(text.trim());
      }),
      { numRuns: 200 },
    );
  });
});
