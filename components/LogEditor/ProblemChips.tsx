'use client';

import { CheckIcon } from '@/components/ui/Icons';

const CHIPS: ReadonlyArray<{ label: string; sentence: string }> = [
  { label: 'Rain', sentence: 'Rain stopped work.' },
  { label: 'Material late', sentence: 'Material delivered late.' },
  { label: 'Workers absent', sentence: 'Workers absent.' },
  { label: 'No fuel', sentence: 'No fuel for the generator.' },
  { label: 'No money', sentence: 'Waiting for payment.' },
  { label: 'Security', sentence: 'Security issue on site.' },
];

/** The text with the sentence added on a new line. Unchanged when it is already there. */
export function addSentence(text: string, sentence: string): string {
  if (text.includes(sentence)) return text;
  const base = text.trimEnd();
  return base === '' ? sentence : `${base}\n${sentence}`;
}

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
          const added = value.includes(chip.sentence);
          return (
            <button
              key={chip.label}
              type="button"
              className="chip"
              aria-pressed={added}
              aria-disabled={added ? true : undefined}
              onClick={() => {
                if (!added) onChange(addSentence(value, chip.sentence));
              }}
            >
              {added ? <CheckIcon /> : null}
              <span>{chip.label}</span>
              {added ? <span className="chip-mark">Added</span> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
