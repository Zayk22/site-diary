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
  /** Changes when another log is opened (for example another date). Clears the status line. */
  resetKey?: string;
}

interface LocalNotice {
  variant: NoticeVariant;
  text: string;
}

function photosWord(count: number): string {
  return count === 1 ? '1 photo' : `${count} photos`;
}

/** "4 photos added. 1 could not be added." or "No photos were added. 2 could not be added." */
function doneText(added: number, failed: number): string {
  const parts = [added > 0 ? `${photosWord(added)} added.` : 'No photos were added.'];
  if (failed > 0) parts.push(`${failed} could not be added.`);
  return parts.join(' ');
}

const STATUS_SHOWN_MS = 5000;

export function PhotoManager({ photoIds, ensureLog, onLink, resetKey }: PhotoManagerProps) {
  const { indexedDbAvailable } = useSiteDiary();
  const inputRef = useRef<HTMLInputElement>(null);
  const [notices, setNotices] = useState<LocalNotice[]>([]);
  const [busy, setBusy] = useState(false);
  const [storeBroken, setStoreBroken] = useState(false);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [resolved, setResolved] = useState<PhotoItem[]>([]);
  // The line under the Add photos button: progress while adding, then the result.
  const [status, setStatus] = useState('');
  const mountedRef = useRef(true);
  const statusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Goes up on every new action. A batch that started earlier then stops writing the status line.
  const runRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (statusTimer.current !== null) clearTimeout(statusTimer.current);
      statusTimer.current = null;
    };
  }, []);

  /** Empties the status line and stops its timer. Marks the start of a new action. */
  function clearStatus(): number {
    if (statusTimer.current !== null) clearTimeout(statusTimer.current);
    statusTimer.current = null;
    runRef.current += 1;
    setStatus('');
    return runRef.current;
  }

  // A different log (another day) starts with an empty line.
  useEffect(() => {
    clearStatus();
    // clearStatus only uses refs and a state setter, so it is safe to leave out of the list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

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
  const disabledWord = unavailable ? 'Not available' : atLimit ? 'Limit reached' : 'Adding...';

  // ---- Add ----
  async function addFiles(files: File[]): Promise<void> {
    if (files.length === 0 || busy) return;
    const plan = planPhotoAdds(photoIds.length, files.length);
    const run = clearStatus();
    if (plan.toAdd === 0) {
      setNotices([{ variant: 'info', text: `You can add up to ${MAX_PHOTOS_PER_LOG} photos to one log.` }]);
      return;
    }

    // The status line only changes while this batch is still the newest action and the
    // component is still on screen.
    const showStatus = (text: string) => {
      if (mountedRef.current && runRef.current === run) setStatus(text);
    };

    setBusy(true);
    setNotices([]);
    try {
      // A new log is saved first, so the photos have a log to belong to.
      const ensured = ensureLog();
      if (!ensured.ok) {
        if (mountedRef.current) setNotices([{ variant: 'error', text: ensured.message }]);
        return;
      }

      const out: LocalNotice[] = [];
      let ids = [...photoIds];
      let added = 0;
      const batch = files.slice(0, plan.toAdd);

      // One file at a time, in the order chosen.
      for (const [index, file] of batch.entries()) {
        showStatus(`Adding photo ${index + 1} of ${batch.length}...`);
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
            if (mountedRef.current) setStoreBroken(true);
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

      // The status line says how many were added. The Notice only covers the files that
      // were left out because of the limit, so the same fact is not said twice.
      if (plan.notAdded > 0) {
        out.push({
          variant: 'warning',
          text: `${plan.notAdded} ${plan.notAdded === 1 ? 'was' : 'were'} not added because the limit is ${MAX_PHOTOS_PER_LOG}.`,
        });
      }

      if (mountedRef.current) {
        setNotices(out);
        if (runRef.current === run) {
          setStatus(doneText(added, batch.length - added));
          statusTimer.current = setTimeout(() => {
            statusTimer.current = null;
            if (mountedRef.current && runRef.current === run) setStatus('');
          }, STATUS_SHOWN_MS);
        }
      }
    } finally {
      if (mountedRef.current) setBusy(false);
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
    // Not while photos are being added: the two would race on the list of ids.
    if (id === null || busy) return;
    clearStatus();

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

      <PhotoGrid
        items={items}
        onRemove={(id) => {
          // Ignored while photos are being added. The line under the Add photos button says so.
          if (!busy) setRemoveId(id);
        }}
      />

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

      {/* Always in the page, so a screen reader notices when its text changes. */}
      <p className="photo-progress" role="status" aria-live="polite">
        {status}
      </p>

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
