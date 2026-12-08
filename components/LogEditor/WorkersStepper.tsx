'use client';

import { useId } from 'react';
import { FieldShell, describedBy, makeFieldIds } from '@/components/ui/FieldParts';
import { MinusIcon, PlusIcon } from '@/components/ui/Icons';

const MAX_WORKERS = 9999;

export interface WorkersStepperProps {
  /** Text in the box. Empty means "not recorded". */
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

/** The whole number in the box, or null when it is empty or not a whole number. */
function readWhole(text: string): number | null {
  const trimmed = text.trim();
  return /^\d+$/.test(trimmed) ? Number(trimmed) : null;
}

export function WorkersStepper({ value, onChange, error }: WorkersStepperProps) {
  const ids = makeFieldIds(useId());
  const hint = 'Optional. Tap the number to type it. 0 means nobody came. Leave empty if you do not know.';

  function decrease() {
    const n = readWhole(value);
    onChange(String(n === null ? 0 : Math.max(0, n - 1)));
  }

  function increase() {
    const n = readWhole(value);
    onChange(String(n === null ? 1 : Math.min(MAX_WORKERS, n + 1)));
  }

  return (
    <FieldShell ids={ids} label="Workers on site" hint={hint} error={error}>
      <div className="stepper">
        <button type="button" className="stepper-btn" aria-label="Decrease workers" onClick={decrease}>
          <MinusIcon />
        </button>
        <input
          id={ids.control}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          enterKeyHint="done"
          autoComplete="off"
          className="stepper-input"
          value={value}
          placeholder="--"
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(ids, hint, error)}
        />
        <button type="button" className="stepper-btn" aria-label="Increase workers" onClick={increase}>
          <PlusIcon />
        </button>
      </div>
    </FieldShell>
  );
}
