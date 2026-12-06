'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { PhotoManager } from '@/components/PhotoManager';
import type { EnsureLogResult } from '@/components/PhotoManager';
import { newId } from '@/components/PhotoManager/newId';
import { useSiteDiary } from '@/components/SiteDiaryProvider';
import type { OpField, SaveLogInput } from '@/components/SiteDiaryProvider';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Notice } from '@/components/ui/Notice';
import { TextField } from '@/components/ui/TextField';
import { isValidLogDate, todayLocal } from '@/lib/date';
import type { ReportInput } from '@/lib/report';
import { sortMaterialRequests } from '@/lib/sorting';
import type { DailyLog, Site, Weather } from '@/lib/types';
import { validateWorkersPresent } from '@/lib/validation';
import { DateBlock } from './DateBlock';
import { ProgressStrip } from './ProgressStrip';
import { buildPreviewText } from './previewText';
import { WeatherChoice } from './WeatherChoice';
import { WorkersStepper } from './WorkersStepper';

const BAD_DATE = 'Please enter a valid date, like 2025-03-21.';

export interface LogEditorProps {
  /** Called after a log was saved, with the saved log. The app uses it to open the Report screen. */
  onSaved?: (saved: { id: string; logDate: string }) => void;
  /** Called with the report preview text each time the form changes, and with '' when the editor closes. */
  onPreviewChange?: (text: string) => void;
  /** The Log_Date to open first (YYYY-MM-DD). Today when not given or not a real date. */
  initialDate?: string;
}

/** Form values as text, so a half-typed value is never lost. */
interface FormValues {
  weather: Weather | null;
  workers: string;
  workDone: string;
  problems: string;
}

const BLANK: FormValues = { weather: null, workers: '', workDone: '', problems: '' };

function valuesFromLog(log: DailyLog): FormValues {
  return {
    weather: log.weather,
    workers: log.workersPresent === null ? '' : String(log.workersPresent),
    workDone: log.workDone,
    problems: log.problems,
  };
}

type FieldErrors = Partial<Record<OpField, string>>;

/** A log as saved, without its photo list. */
type PhotoBase = Omit<SaveLogInput, 'photoIds'>;

export function LogEditor(props: LogEditorProps) {
  const { data } = useSiteDiary();
  const site = data.sites.find((s) => s.id === data.currentSiteId) ?? null;
  if (!site) {
    return (
      <section aria-labelledby="log-title">
        <h1 id="log-title">Daily log</h1>
        <Notice variant="info">
          No site is picked. Press &quot;Change site&quot; at the top to pick one.
        </Notice>
      </section>
    );
  }
  // A new key starts a fresh form for each site.
  return <LogEditorForm key={site.id} site={site} {...props} />;
}

function LogEditorForm({
  site,
  onSaved,
  onPreviewChange,
  initialDate,
}: LogEditorProps & { site: Site }) {
  const { data, saveLog, changeLogDate, deleteLog } = useSiteDiary();

  const findLog = (date: string): DailyLog | undefined =>
    data.dailyLogs.find((l) => l.siteId === site.id && l.logDate === date);

  const [date, setDate] = useState<string>(() =>
    initialDate !== undefined && isValidLogDate(initialDate) ? initialDate : todayLocal(),
  );
  const [values, setValues] = useState<FormValues>(() => {
    const first = initialDate !== undefined && isValidLogDate(initialDate) ? initialDate : todayLocal();
    const opened = data.dailyLogs.find((l) => l.siteId === site.id && l.logDate === first);
    return opened ? valuesFromLog(opened) : BLANK;
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // "Delete this log" disappears once the log is gone. Focus then goes back to the heading,
  // after the dialog has closed, so it is never lost.
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [focusAsk, setFocusAsk] = useState(0);
  useEffect(() => {
    if (focusAsk > 0) titleRef.current?.focus();
  }, [focusAsk]);

  const existing = findLog(date);
  const photoIds = existing?.photoIds ?? [];

  function edit<K extends keyof FormValues>(key: K, value: FormValues[K], field?: OpField) {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (field) setErrors((prev) => ({ ...prev, [field]: undefined }));
    setFormError(null);
  }

  /** Returns true when the new date was accepted. */
  function applyDate(newDate: string): boolean {
    setFormError(null);
    if (!isValidLogDate(newDate)) {
      setErrors((prev) => ({ ...prev, date: BAD_DATE }));
      return false;
    }
    if (newDate === date) {
      setErrors((prev) => ({ ...prev, date: undefined }));
      return true;
    }
    if (existing) {
      // A saved log is open: move it. The provider refuses a date that has a log.
      const result = changeLogDate(existing.id, newDate);
      if (!result.ok) {
        setErrors((prev) => ({ ...prev, date: result.error }));
        return false;
      }
      setDate(newDate);
    } else {
      // Nothing saved yet: open the other day. If it has a log, show that log.
      setDate(newDate);
      const other = findLog(newDate);
      if (other) setValues(valuesFromLog(other));
    }
    setErrors((prev) => ({ ...prev, date: undefined }));
    return true;
  }

  /** Shows a failed save next to its field, or at the top of the form. */
  function showSaveError(result: { error: string; field?: OpField }) {
    if (result.field) {
      setErrors({ [result.field]: result.error });
      setFormError(null);
    } else {
      setFormError(result.error);
    }
  }

  function save() {
    // The provider keeps the id of a saved log and uses this one only for a new log.
    const logId = existing?.id ?? newId();
    const result = saveLog({
      id: logId,
      siteId: site.id,
      logDate: date,
      weather: values.weather,
      workersPresent: values.workers,
      workDone: values.workDone,
      problems: values.problems,
      photoIds,
    });
    if (result.ok) {
      setErrors({});
      setFormError(null);
      onSaved?.({ id: logId, logDate: date });
      return;
    }
    showSaveError(result);
  }

  // ---- Photos ----
  // The saved values a photo change writes back. Set by ensureLog, read by linkPhotos.
  const photoBase = useRef<PhotoBase | null>(null);

  /**
   * Gives the Photo_Manager the id of the open log.
   * A saved log is used as it is saved (form edits stay unsaved).
   * A new log is saved first with the form values. If that fails, nothing is added.
   */
  function ensureLog(): EnsureLogResult {
    if (existing) {
      photoBase.current = {
        id: existing.id,
        siteId: site.id,
        logDate: existing.logDate,
        weather: existing.weather,
        workersPresent: existing.workersPresent === null ? '' : String(existing.workersPresent),
        workDone: existing.workDone,
        problems: existing.problems,
      };
      return { ok: true, logId: existing.id };
    }

    const id: string = newId();
    const base: PhotoBase = {
      id,
      siteId: site.id,
      logDate: date,
      weather: values.weather,
      workersPresent: values.workers,
      workDone: values.workDone,
      problems: values.problems,
    };
    const result = saveLog({ ...base, photoIds: [] });
    if (!result.ok) {
      setErrors({});
      showSaveError(result);
      return {
        ok: false,
        message:
          result.field === 'workDone'
            ? 'Write the work done above first. Then you can add photos.'
            : 'Fix the errors above before adding photos.',
      };
    }
    setErrors({});
    setFormError(null);
    photoBase.current = base;
    return { ok: true, logId: id };
  }

  /** Saves the new list of photo ids on the log. Returns an error text, or null. */
  function linkPhotos(logId: string, ids: string[]): string | null {
    const base = photoBase.current;
    if (!base || base.id !== logId) return 'The log could not be found.';
    const result = saveLog({ ...base, photoIds: ids });
    return result.ok ? null : result.error;
  }

  function removeLog() {
    setConfirmDelete(false);
    if (!existing) return;
    const result = deleteLog(existing.id);
    if (result.ok) {
      setValues(BLANK);
      setErrors({});
      setFormError(null);
      setFocusAsk((n) => n + 1);
    } else {
      setFormError(result.error);
    }
  }

  // ---- Live preview (unsaved values) ----
  const workersNumber = useMemo<number | null>(() => {
    if (values.workers.trim() === '') return null;
    const checked = validateWorkersPresent(values.workers);
    return checked.ok ? checked.value : null;
  }, [values.workers]);

  const siteRequests = data.materialRequests;
  const previewText = useMemo(() => {
    const input: ReportInput = {
      siteName: site.name,
      logDate: date,
      weather: values.weather,
      workersPresent: workersNumber,
      workDone: values.workDone.trim(),
      problems: values.problems.trim(),
      photoCount: photoIds.length,
      openRequests: sortMaterialRequests(
        siteRequests.filter((r) => r.siteId === site.id && r.status !== 'delivered'),
      ),
    };
    return buildPreviewText(input);
  }, [site.id, site.name, date, values, workersNumber, photoIds.length, siteRequests]);

  useEffect(() => {
    onPreviewChange?.(previewText);
  }, [previewText, onPreviewChange]);

  useEffect(() => {
    return () => onPreviewChange?.('');
  }, [onPreviewChange]);

  return (
    <section className="log-editor" aria-labelledby="log-title">
      <h1 id="log-title" ref={titleRef} tabIndex={-1}>
        Daily log
      </h1>

      <DateBlock
        date={date}
        error={errors.date}
        onApply={applyDate}
        movesLog={existing !== undefined}
      />

      <ProgressStrip
        weather={values.weather !== null}
        workers={workersNumber !== null}
        workDone={values.workDone.trim() !== ''}
        photos={photoIds.length > 0}
      />

      {existing ? (
        <p className="small">You are editing the saved log for this day.</p>
      ) : null}

      {formError ? <Notice variant="error">{formError}</Notice> : null}

      <WeatherChoice value={values.weather} onChange={(w) => edit('weather', w)} />

      <WorkersStepper
        value={values.workers}
        onChange={(v) => edit('workers', v, 'workers')}
        error={errors.workers}
      />

      <TextField
        multiline
        rows={4}
        label="Work done"
        className="ruled-field"
        value={values.workDone}
        error={errors.workDone}
        onChange={(event) => edit('workDone', event.target.value, 'workDone')}
      />

      <TextField
        multiline
        rows={3}
        label="Problems or delays"
        hint="Optional."
        value={values.problems}
        onChange={(event) => edit('problems', event.target.value)}
      />

      <PhotoManager photoIds={photoIds} ensureLog={ensureLog} onLink={linkPhotos} />

      {existing ? (
        <Button block onClick={() => setConfirmDelete(true)}>
          Delete this log
        </Button>
      ) : null}

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this log?"
        confirmLabel="Delete log"
        danger
        onConfirm={removeLog}
        onCancel={() => setConfirmDelete(false)}
      >
        <p>
          This deletes the log for {date} and its photos. It cannot be undone.
        </p>
      </ConfirmDialog>

      <div className="action-bar">
        <div className="action-bar-inner">
          <Button variant="primary" block onClick={save}>
            Save and see report
          </Button>
        </div>
      </div>
    </section>
  );
}
