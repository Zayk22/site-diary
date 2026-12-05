/** A new id. crypto.randomUUID where it exists, a random text otherwise. Same style as the provider. */
export function newId(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c && typeof c.randomUUID === 'function') {
    try {
      return c.randomUUID();
    } catch {
      // Fall through to the simple id.
    }
  }
  const random = Math.random().toString(36).slice(2, 12);
  return `id-${Date.now().toString(36)}-${random}`;
}
