const BASE_URL = "https://wa.me/";

/**
 * Builds a WhatsApp link whose message is the report text.
 * The text is percent-encoded, so line breaks become %0A and
 * characters such as &, # and % arrive unchanged.
 * If a phone number is given, only its digits are used.
 */
export function buildWhatsAppLink(reportText: string, phone?: string): string {
  const digits = phone ? phone.replace(/\D/g, "") : "";
  return `${BASE_URL}${digits}?text=${encodeURIComponent(reportText)}`;
}

/**
 * Reads the message back out of a link made by buildWhatsAppLink.
 * Returns an empty string if the link has no text parameter.
 */
export function decodeWhatsAppMessage(link: string): string {
  const queryStart = link.indexOf("?");
  if (queryStart === -1) return "";
  const query = link.slice(queryStart + 1);
  for (const part of query.split("&")) {
    if (part.startsWith("text=")) {
      return decodeURIComponent(part.slice("text=".length));
    }
  }
  return "";
}
