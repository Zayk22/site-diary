'use client';

import { useId, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { CheckIcon } from '@/components/ui/Icons';
import { TextField } from '@/components/ui/TextField';
import { shiftLogDate, todayLocal } from '@/lib/date';
import { describeLogDate } from './dateText';

export interface DateBlockProps {
  /** The Log_Date, YYYY-MM-DD. */
  date: string;
  /** Error about the date, shown next to it. */
  error?: string;
  /** Called with the chosen date. Returns true when the date was accepted. */
  onApply: (newDate: string) => boolean;
  /** True when a saved log is open. Then the date moves that log. */
  movesLog: boolean;
}

export function DateBlock({ date, error, onApply, movesLog }: DateBlockProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(date);
  const errorId = useId();
  const shown = describeLogDate(date);

  function openPicker() {
    setDraft(date);
    setOpen(true);
  }

  // Local calendar dates only. Never UTC.
  const today = todayLocal();
  const quick = [
    { label: 'Today', date: today },
    { label: 'Yesterday', date: shiftLogDate(today, -1) },
  ];

  /** Uses the same handler as the date box. Does nothing when the date is already chosen. */
  function pickQuick(newDate: string) {
    if (newDate === date) return;
    onApply(newDate);
    // Keeps the open date box in step with the chosen day.
    if (open) setDraft(newDate);
  }

  function apply() {
    if (onApply(draft)) setOpen(false);
  }

  return (
    <div className="date-block-wrap">
      <div className="date-block">
        <span className="date-day">{shown.day}</span>
        <div className="date-text">
          <span className="date-weekday">{shown.weekday}</span>
          <span className="date-month">{shown.monthYear}</span>
        </div>
      </div>
      <div className="date-actions">
        <Button
          aria-expanded={open}
          aria-describedby={error && !open ? errorId : undefined}
          onClick={() => (open ? setOpen(false) : openPicker())}
        >
          Change date
        </Button>
        {quick.map((q) => {
          const selected = q.date === date;
          return (
            <Button
              key={q.label}
              className={selected ? 'btn-selected' : ''}
              aria-pressed={selected}
              onClick={() => pickQuick(q.date)}
            >
              {selected ? <CheckIcon /> : null}
              <span>{q.label}</span>
              {selected ? <span className="btn-mark">(selected)</span> : null}
            </Button>
          );
        })}
      </div>
      {open ? (
        <div className="date-picker">
          <TextField
            label="Date"
            hint={
              movesLog
                ? 'This moves the log you have open to the new date.'
                : 'Pick the day for this log. If that day already has a log, it opens.'
            }
            type="date"
            value={draft}
            error={error}
            onChange={(event) => setDraft(event.target.value)}
          />
          <Button variant="primary" block onClick={apply}>
            Use this date
          </Button>
        </div>
      ) : error ? (
        <p id={errorId} className="notice field-error">
          <span className="notice-title">Problem.</span>
          {error}
        </p>
      ) : null}
    </div>
  );
}
