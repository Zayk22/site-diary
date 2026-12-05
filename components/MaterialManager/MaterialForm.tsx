'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import type { OpResult } from '@/components/SiteDiaryProvider';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { TextField } from '@/components/ui/TextField';
import type { RequestStatus, Unit, Urgency } from '@/lib/types';
import {
  STATUS_CHOICES,
  UNIT_CHOICES,
  URGENCY_CHOICES,
  isStatus,
  isUnit,
  isUrgency,
} from './choices';

export interface MaterialFormValues {
  itemName: string;
  /** Typed text. The provider checks it. */
  quantity: string;
  unit: Unit;
  urgency: Urgency;
  status: RequestStatus;
}

export const EMPTY_MATERIAL_VALUES: MaterialFormValues = {
  itemName: '',
  quantity: '',
  unit: 'bags',
  urgency: 'this week',
  status: 'requested',
};

export interface MaterialFormProps {
  submitLabel: string;
  initial?: MaterialFormValues;
  /** The status choice is only shown when editing. New requests always start as requested. */
  showStatus?: boolean;
  onSubmit: (values: MaterialFormValues) => OpResult;
  onDone: () => void;
  onCancel: () => void;
}

/** Item name, quantity, unit, urgency. Errors show next to the field they belong to. */
export function MaterialForm({
  submitLabel,
  initial = EMPTY_MATERIAL_VALUES,
  showStatus = false,
  onSubmit,
  onDone,
  onCancel,
}: MaterialFormProps) {
  const [values, setValues] = useState<MaterialFormValues>(initial);
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [quantityError, setQuantityError] = useState<string | undefined>(undefined);
  const [otherError, setOtherError] = useState<string | undefined>(undefined);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = onSubmit(values);
    if (result.ok) {
      onDone();
      return;
    }
    setNameError(result.field === 'itemName' ? result.error : undefined);
    setQuantityError(result.field === 'quantity' ? result.error : undefined);
    setOtherError(
      result.field === 'itemName' || result.field === 'quantity' ? undefined : result.error,
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <TextField
        label="Item name"
        value={values.itemName}
        onChange={(e) => setValues({ ...values, itemName: e.target.value })}
        error={nameError}
        placeholder="Example: Cement"
        autoComplete="off"
        autoFocus
      />
      <TextField
        label="Quantity"
        value={values.quantity}
        onChange={(e) => setValues({ ...values, quantity: e.target.value })}
        error={quantityError}
        inputMode="decimal"
        placeholder="Example: 40"
        autoComplete="off"
      />
      <Select
        label="Unit"
        value={values.unit}
        options={UNIT_CHOICES}
        onChange={(e) => {
          const next = e.target.value;
          if (isUnit(next)) setValues({ ...values, unit: next });
        }}
      />
      <Select
        label="How soon is it needed?"
        value={values.urgency}
        options={URGENCY_CHOICES}
        onChange={(e) => {
          const next = e.target.value;
          if (isUrgency(next)) setValues({ ...values, urgency: next });
        }}
      />
      {showStatus ? (
        <Select
          label="Status"
          value={values.status}
          options={STATUS_CHOICES}
          onChange={(e) => {
            const next = e.target.value;
            if (isStatus(next)) setValues({ ...values, status: next });
          }}
        />
      ) : null}
      {otherError ? (
        <p className="notice field-error">
          <span className="notice-title">Problem.</span>
          {otherError}
        </p>
      ) : null}
      <Button type="submit" variant="primary" block>
        {submitLabel}
      </Button>
      <Button block className="mt-3" onClick={onCancel}>
        Cancel
      </Button>
    </form>
  );
}
