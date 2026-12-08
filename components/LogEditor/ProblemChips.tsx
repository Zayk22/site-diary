'use client';

import { CheckIcon } from '@/components/ui/Icons';
import { addSentence, hasSentence, removeSentence } from '@/lib/problemChips';

const CHIPS: ReadonlyArray<{ label: string; sentence: string }> = [
  { label: 'Rain', sentence: 'Rain stopped work.' },
  { label: 'Material late', sentence: 'Material delivered late.' },
  { label: 'Workers absent', sentence: 'Workers absent.' },
  { label: 'No fuel', sentence: 'No fuel for the generator.' },
  { label: 'No money', sentence: 'Waiting for payment.' },
  { label: 'Security', sentence: 'Security issue on site.' },
];

export interface ProblemChipsProps {
  /** The current problems text. */
  value: string;
  /** Called with the new text. Use the same setter as typing. */
  onChange: (next: string) => void;
}

export function ProblemChips({ value, onChange }: ProblemChipsProps) {
  return (
    <div className="chip-group" role="group" aria-label="Quick add a problem">
      <span className="chip-label" aria-hidden="true">
        Quick add
      </span>
      <div className="chip-row">
        {CHIPS.map((chip) => {
          const added = hasSentence(value, chip.sentence);
          return (
            <button
              key={chip.label}
              type="button"
              className="chip"
              aria-pressed={added}
              onClick={() => {
                onChange(
                  added ? removeSentence(value, chip.sentence) : addSentence(value, chip.sentence),
                );
              }}
            >
              {added ? <CheckIcon /> : null}
              <span>{chip.label}</span>
              {added ? <span className="chip-mark">Added. Tap to remove</span> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
