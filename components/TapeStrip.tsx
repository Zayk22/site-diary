/**
 * The tape-measure strip under the header. Tape yellow with black ticks:
 * short ticks every 10px, long ticks every 50px. The ticks come from one
 * repeating SVG pattern, so there is no colour gradient and no image file.
 * Purely decoration, so it is hidden from screen readers.
 */
export function TapeStrip() {
  return (
    <div className="tape-strip" aria-hidden="true">
      <svg width="100%" height="20" focusable="false">
        <defs>
          <pattern id="tape-ticks" x="0" y="0" width="50" height="20" patternUnits="userSpaceOnUse">
            {/* Long tick at the start of every 50px. */}
            <rect x="0" y="4" width="2" height="16" fill="#141414" />
            {/* Short ticks at 10, 20, 30 and 40. */}
            <rect x="10" y="12" width="2" height="8" fill="#141414" />
            <rect x="20" y="12" width="2" height="8" fill="#141414" />
            <rect x="30" y="12" width="2" height="8" fill="#141414" />
            <rect x="40" y="12" width="2" height="8" fill="#141414" />
          </pattern>
        </defs>
        <rect width="100%" height="20" fill="url(#tape-ticks)" />
      </svg>
    </div>
  );
}
