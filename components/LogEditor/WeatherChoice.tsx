'use client';

import { useId } from 'react';
import type { ReactNode } from 'react';
import { CloudIcon, RainIcon, SunIcon } from '@/components/ui/Icons';
import type { Weather } from '@/lib/types';

const CHOICES: Array<{ value: Weather; label: string; icon: ReactNode }> = [
  { value: 'sunny', label: 'Sunny', icon: <SunIcon /> },
  { value: 'cloudy', label: 'Cloudy', icon: <CloudIcon /> },
  { value: 'rain', label: 'Rain', icon: <RainIcon /> },
];

export interface WeatherChoiceProps {
  value: Weather | null;
  onChange: (value: Weather | null) => void;
}

/** Three equal cells in one bordered box. The chosen cell is ink with white text. */
export function WeatherChoice({ value, onChange }: WeatherChoiceProps) {
  const base = useId();
  const labelId = `${base}-label`;
  const hintId = `${base}-hint`;
  return (
    <div className="field">
      <span id={labelId} className="field-label">
        Weather
      </span>
      <p id={hintId} className="field-hint">
        Optional. Tap the chosen one again to clear it.
      </p>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        aria-describedby={hintId}
        className="weather-choice"
      >
        {CHOICES.map((choice) => {
          const chosen = value === choice.value;
          return (
            <label
              key={choice.value}
              className={chosen ? 'weather-cell weather-cell-chosen' : 'weather-cell'}
            >
              <input
                type="radio"
                name={`${base}-weather`}
                value={choice.value}
                checked={chosen}
                className="sr-only"
                onChange={() => onChange(choice.value)}
                onClick={() => {
                  if (chosen) onChange(null);
                }}
              />
              {choice.icon}
              <span>{choice.label}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
