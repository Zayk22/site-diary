import type { RequestStatus, Unit, Urgency } from '@/lib/types';

// The exact value lists from lib/types.ts, with plain labels for the screen.

export const UNIT_CHOICES: ReadonlyArray<{ value: Unit; label: string }> = [
  { value: 'bags', label: 'Bags' },
  { value: 'pieces', label: 'Pieces' },
  { value: 'tonnes', label: 'Tonnes' },
  { value: 'trips', label: 'Trips' },
  { value: 'litres', label: 'Litres' },
];

export const URGENCY_CHOICES: ReadonlyArray<{ value: Urgency; label: string }> = [
  { value: 'today', label: 'Today' },
  { value: 'this week', label: 'This week' },
  { value: 'later', label: 'Later' },
];

export const STATUS_CHOICES: ReadonlyArray<{ value: RequestStatus; label: string }> = [
  { value: 'requested', label: 'Requested' },
  { value: 'ordered', label: 'Ordered' },
  { value: 'delivered', label: 'Delivered' },
];

export function urgencyLabel(urgency: Urgency): string {
  return URGENCY_CHOICES.find((c) => c.value === urgency)?.label ?? urgency;
}

export function statusLabel(status: RequestStatus): string {
  return STATUS_CHOICES.find((c) => c.value === status)?.label ?? status;
}

/** The next step after this status, or null when the request is delivered. */
export function nextStatus(status: RequestStatus): RequestStatus | null {
  if (status === 'requested') return 'ordered';
  if (status === 'ordered') return 'delivered';
  return null;
}

export function isUnit(value: string): value is Unit {
  return UNIT_CHOICES.some((c) => c.value === value);
}

export function isUrgency(value: string): value is Urgency {
  return URGENCY_CHOICES.some((c) => c.value === value);
}

export function isStatus(value: string): value is RequestStatus {
  return STATUS_CHOICES.some((c) => c.value === value);
}
