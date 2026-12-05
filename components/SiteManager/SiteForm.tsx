'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import type { OpResult } from '@/components/SiteDiaryProvider';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';

export interface SiteFormProps {
  /** Heading text for the button, for example "Add site" or "Save changes". */
  submitLabel: string;
  initialName?: string;
  initialLocation?: string;
  /** Clear the fields after a good save. Used by the add form. */
  clearOnSuccess?: boolean;
  onSubmit: (input: { name: string; location: string }) => OpResult;
  /** Called after a good save. */
  onDone?: () => void;
  /** When given, a Cancel button is shown. */
  onCancel?: () => void;
}

/** Name and location fields. The name error shows next to the name field. */
export function SiteForm({
  submitLabel,
  initialName = '',
  initialLocation = '',
  clearOnSuccess = false,
  onSubmit,
  onDone,
  onCancel,
}: SiteFormProps) {
  const [name, setName] = useState(initialName);
  const [location, setLocation] = useState(initialLocation);
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [otherError, setOtherError] = useState<string | undefined>(undefined);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = onSubmit({ name, location });
    if (result.ok) {
      setNameError(undefined);
      setOtherError(undefined);
      if (clearOnSuccess) {
        setName('');
        setLocation('');
      }
      onDone?.();
      return;
    }
    if (result.field === 'name' || result.field === undefined) {
      setNameError(result.error);
      setOtherError(undefined);
    } else {
      setNameError(undefined);
      setOtherError(result.error);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <TextField
        label="Site name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={nameError}
        placeholder="Example: Block C, Lekki"
        autoComplete="off"
      />
      <TextField
        label="Location (optional)"
        value={location}
        onChange={(e) => setLocation(e.target.value)}
        placeholder="Town or area"
        autoComplete="off"
      />
      {otherError ? (
        <p className="notice field-error">
          <span className="notice-title">Problem.</span>
          {otherError}
        </p>
      ) : null}
      <Button type="submit" variant="primary" block>
        {submitLabel}
      </Button>
      {onCancel ? (
        <Button block className="mt-3" onClick={onCancel}>
          Cancel
        </Button>
      ) : null}
    </form>
  );
}
