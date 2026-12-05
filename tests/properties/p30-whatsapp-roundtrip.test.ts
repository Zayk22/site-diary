import { describe, it } from "vitest";
import fc from "fast-check";
import { buildWhatsAppLink, decodeWhatsAppMessage } from "@/lib/whatsapp";

// Report text pieces: any well-formed unicode (including emoji), plus the
// characters that are most likely to break a link.
const pieceArb = fc.oneof(
  fc.string({ unit: "grapheme", maxLength: 20 }),
  fc.constantFrom("&", "#", "%", "\n", "\r\n", "=", "?", "+", " ", "%0A", "%26", "😀", "👷‍♂️", "é"),
);
const reportTextArb = fc.array(pieceArb, { maxLength: 30 }).map((parts) => parts.join(""));

describe("WhatsApp link round-trip", () => {
  // Feature: site-diary-core, Property 30: The WhatsApp link round-trips the Report text
  // **Validates: Requirements 6.3, 6.4**
  it("decoding the link gives back the original text", () => {
    fc.assert(
      fc.property(reportTextArb, (text) => decodeWhatsAppMessage(buildWhatsAppLink(text)) === text),
      { numRuns: 200 },
    );
  });

  // **Validates: Requirements 6.3, 6.4**
  it("round-trips with a phone number too", () => {
    fc.assert(
      fc.property(reportTextArb, fc.stringMatching(/^[0-9]{6,15}$/), (text, phone) => {
        return decodeWhatsAppMessage(buildWhatsAppLink(text, phone)) === text;
      }),
      { numRuns: 100 },
    );
  });
});
