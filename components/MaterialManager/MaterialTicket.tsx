'use client';

import { Button } from '@/components/ui/Button';
import type { MaterialRequest } from '@/lib/types';
import { unitLabel } from '@/lib/units';
import { STATUS_CHOICES, nextStatus, previousStatus, urgencyLabel } from './choices';

export interface MaterialTicketProps {
  request: MaterialRequest;
  onNext: (request: MaterialRequest) => void;
  /** Moves the request back one step. The button shows only when there is an earlier step. */
  onBack?: (request: MaterialRequest) => void;
  onEdit: (request: MaterialRequest) => void;
  onDelete: (request: MaterialRequest) => void;
}

const NEXT_LABEL = {
  ordered: 'Mark as ordered',
  delivered: 'Mark as delivered',
} as const;

const BACK_LABEL = {
  requested: 'Back to Requested',
  ordered: 'Back to Ordered',
} as const;

/** One request: name and urgency on the left, quantity on the right, a three-step status track. */
export function MaterialTicket({ request, onNext, onBack, onEdit, onDelete }: MaterialTicketProps) {
  const delivered = request.status === 'delivered';
  const next = nextStatus(request.status);
  const previous = previousStatus(request.status);

  return (
    <li className={delivered ? 'ticket ticket-delivered' : 'ticket'}>
      <div className="ticket-top">
        <div className="ticket-main">
          <p className="ticket-name">{request.itemName}</p>
          <span className="tag">Needed: {urgencyLabel(request.urgency)}</span>
        </div>
        <div className="ticket-qty">
          <span className="ticket-qty-number">{request.quantity}</span>
          <span className="ticket-qty-unit">{unitLabel(request.unit, request.quantity)}</span>
        </div>
      </div>

      <ol className="status-track" aria-label="Status">
        {STATUS_CHOICES.map((step) => {
          const current = step.value === request.status;
          return (
            <li
              key={step.value}
              className={current ? 'status-step status-step-current' : 'status-step'}
              aria-current={current ? 'step' : undefined}
            >
              {step.label}
            </li>
          );
        })}
      </ol>

      {next && (next === 'ordered' || next === 'delivered') ? (
        <Button variant="primary" block className="mt-3" onClick={() => onNext(request)}>
          {NEXT_LABEL[next]}
        </Button>
      ) : null}

      {onBack && (previous === 'requested' || previous === 'ordered') ? (
        <Button
          variant="secondary"
          block
          className="mt-3 min-h-[56px]"
          onClick={() => onBack(request)}
        >
          {BACK_LABEL[previous]}
        </Button>
      ) : null}

      <div className="ticket-actions">
        <Button aria-label={`Edit ${request.itemName}`} onClick={() => onEdit(request)}>
          Edit
        </Button>
        <Button aria-label={`Delete ${request.itemName}`} onClick={() => onDelete(request)}>
          Delete
        </Button>
      </div>
    </li>
  );
}
