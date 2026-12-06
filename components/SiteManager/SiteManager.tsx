'use client';

import { useEffect, useRef, useState } from 'react';
import { useSiteDiary } from '@/components/SiteDiaryProvider';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Notice } from '@/components/ui/Notice';
import type { Site } from '@/lib/types';
import { SiteForm } from './SiteForm';

function byName(a: Site, b: Site): number {
  return a.name.localeCompare(b.name);
}

/** Add, rename, delete and pick a site. */
export function SiteManager({ onDone }: { onDone?: () => void }) {
  const { data, addSite, renameSite, deleteSite, selectSite } = useSiteDiary();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pickError, setPickError] = useState<string | null>(null);

  // The pressed button can disappear (a picked or deleted site, a closed form). Focus then
  // goes back to the heading, after the dialog has closed, so it is never lost.
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [focusAsk, setFocusAsk] = useState(0);
  useEffect(() => {
    if (focusAsk > 0) titleRef.current?.focus();
  }, [focusAsk]);
  const focusTitle = () => setFocusAsk((n) => n + 1);

  const sites = [...data.sites].sort(byName);
  const deleting = data.sites.find((s) => s.id === deletingId) ?? null;

  return (
    <section aria-labelledby="sites-title">
      <h1 id="sites-title" ref={titleRef} tabIndex={-1}>
        Sites
      </h1>

      {sites.length === 0 ? <p>No sites yet. Add one below.</p> : null}

      {pickError ? <Notice variant="error">{pickError}</Notice> : null}

      <ul className="m-0 list-none p-0">
        {sites.map((site) => {
          const isCurrent = site.id === data.currentSiteId;
          if (site.id === editingId) {
            return (
              <li key={site.id} className="card">
                <h2>Change this site</h2>
                <SiteForm
                  submitLabel="Save changes"
                  initialName={site.name}
                  initialLocation={site.location}
                  onSubmit={(input) => renameSite(site.id, input)}
                  onDone={() => {
                    setEditingId(null);
                    focusTitle();
                  }}
                  onCancel={() => {
                    setEditingId(null);
                    focusTitle();
                  }}
                />
              </li>
            );
          }
          return (
            <li key={site.id} className="card">
              <p className="card-title">{site.name}</p>
              {site.location ? <p className="card-sub">{site.location}</p> : null}
              {isCurrent ? <span className="tag">Current site</span> : null}
              <div className="actions">
                {!isCurrent ? (
                  <Button
                    variant="primary"
                    block
                    onClick={() => {
                      const result = selectSite(site.id);
                      setPickError(result.ok ? null : result.error);
                      focusTitle();
                    }}
                  >
                    Use this site
                  </Button>
                ) : null}
                <Button block onClick={() => setEditingId(site.id)}>
                  Rename or change location
                </Button>
                <Button block variant="dark" onClick={() => setDeletingId(site.id)}>
                  Delete site
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      <h2>Add a site</h2>
      <SiteForm submitLabel="Add site" clearOnSuccess onSubmit={addSite} />

      {onDone ? (
        <Button block className="mt-3" onClick={onDone}>
          Done
        </Button>
      ) : null}

      <ConfirmDialog
        open={deleting !== null}
        title="Delete this site?"
        confirmLabel="Delete site"
        danger
        onCancel={() => setDeletingId(null)}
        onConfirm={() => {
          if (deleting) deleteSite(deleting.id);
          setDeletingId(null);
          focusTitle();
        }}
      >
        <p>
          You are about to delete {deleting ? `"${deleting.name}"` : 'this site'}. Its logs,
          photos and material requests will be deleted too. This cannot be undone.
        </p>
      </ConfirmDialog>
    </section>
  );
}
