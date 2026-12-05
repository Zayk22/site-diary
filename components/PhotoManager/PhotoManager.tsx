'use client';

import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { useSiteDiary } from '@/components/SiteDiaryProvider';
import { STARTUP_MESSAGES } from '@/components/startupMessages';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { CameraIcon } from '@/components/ui/Icons';
import { Notice } from '@/components/ui/Notice';
import type { NoticeVariant } from '@/components/ui/Notice';
import { MAX_PHOTOS_PER_LOG, planPhotoAdds, resizeAndCompressImage } from '@/lib/photo';
import { deletePhoto, getPhoto, PHOTO_MESSAGES, putPhoto } from '@/lib/storage/photoStore';
import type { PutPhotoResult } from '@/lib/storage/photoStore';
import { newId } from './newId';
import { PhotoGrid } from './PhotoGrid';
import type { PhotoItem } from './resolvePhotoItems';
import { resolvePhotoItems, revokePhotoItems } from './resolvePhotoItems';

/** The log must exist before a photo can be linked to it. The Log_Editor answers this. */
export type EnsureLogResult = { ok: true; logId: string } | { ok: false; message: string };

export interface PhotoManagerProps {
  /** Photo ids of the open log, newest state. Empty for a log that is not saved yet. */
  photoIds: readonly string[];
  /** Saves the log if it is new and gives back its id. Fails with a message in plain words. */
  ensureLog: () => EnsureLogResult;
  /** Saves the new list of photo ids on the log. Returns an error text, or null when it worked. */
  onLink: (logId: string, photoIds: string[]) => string | null;
}

interface LocalNotice {
  variant: NoticeVariant;
  text: string;
}

function photosWord(count: number): string {
  return count === 1 ? '1 photo' : `${count} photos`;
}

export function PhotoManager({ photoIds, ensureLog, onLink }: PhotoManagerProps) {
  const { indexedDbAvailable } = useSiteDiary();
  const inputRef = useRef<HTMLInputElement>(null);
  const [notices, setNotices] = useState<LocalNotice[]>([]);
  const [busy, setBusy] = useState(false);
  const [storeBroken, setStoreBroken] = useState(false);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [resolved, setResolved] = useState<PhotoItem[]>([]);

  // ---- Thumbnails: read from the Photo_Store, one object URL each ----
  const idsKey = photoIds.join('|');

  useEffect(() => {
    const ids = idsKey === '' ? [] : idsKey.split('|');
    let cancelled = false;
    void resolvePhotoItems(ids, getPhoto).then((items) => {
      if (cancelled) {
        revokePhotoItems(items);
        return;
      }
      setResolved(items);
    });
    return () => {
      cancelled = true;
    };
  }, [idsKey]);

  // Frees the URLs of a list of items once a newer list replaced it, and on unmount.
  useEffect(() => {
    return () => revokePhotoItems(resolved);
  }, [resolved]);

  const items: PhotoItem[] = photoIds.map(
    (id) => resolved.find((item) => item.id === id) ?? { id, status: 'loading' },
  );

  // ---- State that decides what the person can do ----
  const unavailable = !indexedDbAvailable || storeBroken;
  const atLimit = photoIds.length >= MAX_PHOTOS_PER_LOG;
  const addDisabled = unavailable || atLimit || busy;
  const disabledWord = unavailable ? 'Not available' : atLimit ? 'Limit reached' : 'Please wait';

  // ---- Add ----
  async function addFiles(files: File[]): Promise<void> {
    if (files.length === 0 || busy) return;
    const plan = planPhotoAdds(photoIds.length, files.length);
    if (plan.toAdd === 0) {
      setNotices([{ variant: 'info', text: `You can add up to ${MAX_PHOTOS_PER_LOG} photos to one log.` }]);
      return;
    }

    setBusy(true);
    setNotices([]);
    try {
      // A new log is saved first, so the photos have a log to belong to.
      const ensured = ensureLog();
      if (!ensured.ok) {
        setNotices([{ variant: 'error', text: ensured.message }]);
        return;
      }

      const out: LocalNotice[] = [];
      let ids = [...photoIds];
      let added = 0;

      // One file at a time, in the order chosen.
      for (const file of files.slice(0, plan.toAdd)) {
        let blob: Blob;
        try {
          blob = await resizeAndCompressImage(file);
        } catch {
          out.push({
            variant: 'error',
            text: `${file.name || 'This file'} is not a photo that can be read. It was skipped.`,
          });
          continue;
        }

        const photoId = newId();
        let result: PutPhotoResult;
        try {
          result = await putPhoto({
            id: photoId,
            dailyLogId: ensured.logId,
            blob,
            createdAt: new Date().toISOString(),
          });
        } catch {
          result = { ok: false, reason: PHOTO_MESSAGES.failed };
        }
        if (!result.ok) {
          if (result.reason === PHOTO_MESSAGES.unavailable) {
            // The "cannot be saved on this device" Notice above says this. No second line.
            setStoreBroken(true);
          } else {
            out.push({ variant: 'error', text: `A photo was not saved. ${result.reason}` });
          }
          break; // The photos saved so far stay.
        }

        const nextIds = [...ids, photoId];
        const linkError = onLink(ensured.logId, nextIds);
        if (linkError !== null) {
          out.push({ variant: 'error', text: `A photo was not added to the log. ${linkError}` });
          try {
            await deletePhoto(photoId);
          } catch {
            // The stored copy is not linked to any log. Nothing more to do.
          }
          break;
        }
        ids = nextIds;
        added += 1;
      }

      if (added > 0 || plan.notAdded > 0) {
        const parts: string[] = [];
        if (added > 0) parts.push(`${photosWord(added)} added.`);
        if (plan.notAdded > 0) {
          parts.push(
            `${plan.notAdded} ${plan.notAdded === 1 ? 'was' : 'were'} not added because the limit is ${MAX_PHOTOS_PER_LOG}.`,
          );
        }
        out.push({ variant: added > 0 ? 'success' : 'warning', text: parts.join(' ') });
      }
      setNotices(out);
    } finally {
      setBusy(false);
    }
  }

  function onPick(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    // Reset, so the same file can be chosen again.
    input.value = '';
    void addFiles(files);
  }

  // ---- Remove ----
  async function confirmRemove(): Promise<void> {
    const id = removeId;
    setRemoveId(null);
    if (id === null) return;

    const ensured = ensureLog();
    if (!ensured.ok) {
      setNotices([{ variant: 'error', text: ensured.message }]);
      return;
    }
    const linkError = onLink(
      ensured.logId,
      photoIds.filter((existing) => existing !== id),
    );
    if (linkError !== null) {
      setNotices([{ variant: 'error', text: `The photo was not removed. ${linkError}` }]);
      return;
    }
    try {
      await deletePhoto(id);
      setNotices([{ variant: 'success', text: 'The photo was removed.' }]);
    } catch {
      setNotices([
        {
          variant: 'warning',
          text: 'The photo was removed from the log. The file could not be deleted from this device.',
        },
      ]);
    }
  }

  const removeNumber = removeId === null ? 0 : photoIds.indexOf(removeId) + 1;

  return (
    <section className="photo-manager" aria-labelledby="photo-title">
      <h2 id="photo-title" className="photo-heading">
        <span>Photos</span>
        <span className="photo-count">
          {photoIds.length} of {MAX_PHOTOS_PER_LOG}
        </span>
      </h2>

      {/* No photo storage at start-up: the top of the page already says so (the shell
          Notice), so only a short reason sits by the button. The Notice below is only for
          storage that stopped working while the app was open. */}
      {storeBroken && indexedDbAvailable ? (
        <Notice variant="error">
          Photos cannot be saved on this device. You can still write your log.
        </Notice>
      ) : null}
      {atLimit ? (
        <Notice variant="info">You can add up to {MAX_PHOTOS_PER_LOG} photos to one log.</Notice>
      ) : null}
      {notices.map((notice, index) => (
        <Notice key={index} variant={notice.variant}>
          {notice.text}
        </Notice>
      ))}

      <PhotoGrid items={items} onRemove={setRemoveId} />

      {/* One hidden picker. The phone offers camera and gallery. The button below opens it. */}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        tabIndex={-1}
        onChange={onPick}
      />
      {!indexedDbAvailable ? (
        <p className="photo-reason">{STARTUP_MESSAGES.photoButtonReason}</p>
      ) : null}
      <Button
        block
        variant="primary"
        disabled={addDisabled}
        disabledWord={disabledWord}
        onClick={() => inputRef.current?.click()}
      >
        <span className="photo-add-label">
          <CameraIcon />
          Add photos
        </span>
      </Button>

      <ConfirmDialog
        open={removeId !== null}
        title="Remove this photo?"
        confirmLabel="Remove photo"
        danger
        onConfirm={() => void confirmRemove()}
        onCancel={() => setRemoveId(null)}
      >
        <p>
          This removes photo {removeNumber} from the log and deletes it from this device. It
          cannot be undone.
        </p>
      </ConfirmDialog>
    </section>
  );
}
