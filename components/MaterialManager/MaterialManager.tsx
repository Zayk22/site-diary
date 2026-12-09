'use client';

import { useEffect, useRef, useState } from 'react';
import { useSiteDiary } from '@/components/SiteDiaryProvider';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { PlusIcon } from '@/components/ui/Icons';
import { sortMaterialRequests } from '@/lib/sorting';
import type { MaterialRequest } from '@/lib/types';
import { MaterialForm } from './MaterialForm';
import type { MaterialFormValues } from './MaterialForm';
import { MaterialTicket } from './MaterialTicket';
import { nextStatus, previousStatus } from './choices';

function scrollToTop(): void {
  window.scrollTo(0, 0);
}

/** The Materials screen: open requests, delivered requests, add, edit and delete. */
export function MaterialManager() {
  const {
    data,
    addMaterialRequest,
    updateMaterialRequest,
    deleteMaterialRequest,
    showNotice,
  } = useSiteDiary();
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // The pressed button can disappear (a closed form, a delivered or deleted ticket). Focus then
  // goes back to the heading, after any dialog has closed, so it is never lost.
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [focusAsk, setFocusAsk] = useState(0);
  useEffect(() => {
    if (focusAsk > 0) titleRef.current?.focus();
  }, [focusAsk]);
  const focusTitle = () => setFocusAsk((n) => n + 1);

  const site = data.sites.find((s) => s.id === data.currentSiteId) ?? null;

  if (!site) {
    return (
      <section aria-labelledby="materials-title">
        <h1 id="materials-title">Materials</h1>
        <p>No site is picked. Use the Change site button at the top to pick or add one.</p>
      </section>
    );
  }

  const siteId = site.id;
  // Sorted once (open before delivered, then today, this week, later), then split in order.
  const sorted = sortMaterialRequests(data.materialRequests.filter((r) => r.siteId === siteId));
  const open = sorted.filter((r) => r.status !== 'delivered');
  const delivered = sorted.filter((r) => r.status === 'delivered');
  const deleting = sorted.find((r) => r.id === deletingId) ?? null;

  function openAdd() {
    setEditingId(null);
    setAdding(true);
    scrollToTop();
  }

  function markNext(request: MaterialRequest) {
    const status = nextStatus(request.status);
    if (status === null) return;
    const result = updateMaterialRequest(request.id, { status });
    if (result.ok) {
      showNotice({
        variant: 'success',
        text:
          status === 'delivered'
            ? `${request.itemName} is marked as delivered.`
            : `${request.itemName} is marked as ordered.`,
      });
    } else {
      showNotice({ variant: 'error', text: result.error });
    }
    scrollToTop();
    focusTitle();
  }

  // Undo for a status change: the same save call as markNext, one step back. The tapped button
  // disappears (the ticket changes section or loses its back button), so focus goes to the heading.
  function markBack(request: MaterialRequest) {
    const status = previousStatus(request.status);
    if (status === null) return;
    const result = updateMaterialRequest(request.id, { status });
    if (result.ok) {
      showNotice({
        variant: 'success',
        text: status === 'ordered' ? 'Moved back to Ordered.' : 'Moved back to Requested.',
      });
    } else {
      showNotice({ variant: 'error', text: result.error });
    }
    scrollToTop();
    focusTitle();
  }

  function renderList(list: MaterialRequest[]) {
    return (
      <ul className="m-0 list-none p-0">
        {list.map((request) =>
          request.id === editingId ? (
            <li key={request.id} className="ticket">
              <h3>Change this request</h3>
              <MaterialForm
                submitLabel="Save changes"
                showStatus
                initial={{
                  itemName: request.itemName,
                  quantity: String(request.quantity),
                  unit: request.unit,
                  urgency: request.urgency,
                  status: request.status,
                }}
                onSubmit={(values: MaterialFormValues) =>
                  updateMaterialRequest(request.id, values)
                }
                onDone={() => {
                  setEditingId(null);
                  showNotice({ variant: 'success', text: 'Your changes are saved.' });
                  scrollToTop();
                  focusTitle();
                }}
                onCancel={() => {
                  setEditingId(null);
                  focusTitle();
                }}
              />
            </li>
          ) : (
            <MaterialTicket
              key={request.id}
              request={request}
              onNext={markNext}
              onBack={markBack}
              onEdit={(r) => {
                setAdding(false);
                setEditingId(r.id);
              }}
              onDelete={(r) => setDeletingId(r.id)}
            />
          ),
        )}
      </ul>
    );
  }

  return (
    <section aria-labelledby="materials-title" className="material-manager">
      <h1 id="materials-title" ref={titleRef} tabIndex={-1}>
        Materials
      </h1>

      {adding ? (
        <div className="ticket">
          <h2>Add material</h2>
          <MaterialForm
            submitLabel="Add request"
            onSubmit={(values) =>
              addMaterialRequest({
                siteId,
                itemName: values.itemName,
                quantity: values.quantity,
                unit: values.unit,
                urgency: values.urgency,
              })
            }
            onDone={() => {
              setAdding(false);
              showNotice({ variant: 'success', text: 'Your request is added.' });
              scrollToTop();
              focusTitle();
            }}
            onCancel={() => {
              setAdding(false);
              focusTitle();
            }}
          />
        </div>
      ) : null}

      <div className="material-heading">
        <h2>Materials needed</h2>
        <span className="material-count">{open.length} open</span>
      </div>
      {open.length === 0 ? <p>No open requests.</p> : renderList(open)}

      <div className="material-heading">
        <h2>Delivered</h2>
        <span className="material-count">{delivered.length} delivered</span>
      </div>
      {delivered.length === 0 ? <p>Nothing delivered yet.</p> : renderList(delivered)}

      <ConfirmDialog
        open={deleting !== null}
        title={deleting ? `Delete ${deleting.itemName}?` : 'Delete this request?'}
        confirmLabel="Delete"
        danger
        onCancel={() => setDeletingId(null)}
        onConfirm={() => {
          if (deleting) {
            const result = deleteMaterialRequest(deleting.id);
            showNotice(
              result.ok
                ? { variant: 'success', text: `${deleting.itemName} is deleted.` }
                : { variant: 'error', text: result.error },
            );
            scrollToTop();
            focusTitle();
          }
          setDeletingId(null);
        }}
      >
        <p>This request will be removed.</p>
      </ConfirmDialog>

      {!adding ? (
        <div className="action-bar action-bar-wide">
          <div className="action-bar-inner">
            <Button variant="dark" block onClick={openAdd}>
              <span className="photo-add-label">
                <PlusIcon />
                Add material
              </span>
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
