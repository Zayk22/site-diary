import { describe, it, expect } from "vitest";
import { buildWhatsAppLink, decodeWhatsAppMessage } from "@/lib/whatsapp";

describe("buildWhatsAppLink", () => {
  it("turns line breaks into %0A", () => {
    const link = buildWhatsAppLink("Line one\nLine two");
    expect(link).toBe("https://wa.me/?text=Line%20one%0ALine%20two");
    expect(link).not.toContain("\n");
  });

  it("keeps emoji, &, # and % intact", () => {
    const text = "Pour done 👍 & checked #3 at 50% done";
    const link = buildWhatsAppLink(text);
    const query = link.slice(link.indexOf("?") + 1);
    // The raw & and # must not appear in the text parameter.
    expect(query.slice("text=".length)).not.toMatch(/[&#]/);
    expect(link).toContain("%26");
    expect(link).toContain("%23");
    expect(link).toContain("%25");
    expect(decodeWhatsAppMessage(link)).toBe(text);
  });

  it("puts only the digits of a phone number in the link", () => {
    expect(buildWhatsAppLink("Hi", "+44 7700 900123")).toBe("https://wa.me/447700900123?text=Hi");
  });

  it("returns an empty message for an empty text or a link with no text", () => {
    expect(decodeWhatsAppMessage(buildWhatsAppLink(""))).toBe("");
    expect(decodeWhatsAppMessage("https://wa.me/")).toBe("");
  });

  it("does not decode twice when the text already looks encoded", () => {
    expect(decodeWhatsAppMessage(buildWhatsAppLink("100%25 and %0A"))).toBe("100%25 and %0A");
  });
});
